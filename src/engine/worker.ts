import type { Board, Column } from '../types';
import { minimax, getTopMoves } from './minimax';
import { evaluate as staticEval, normalizeEval } from './evaluation';
import { hasWin, isDraw, dropDisc, getValidColumns, createBoard, ROWS, COLS } from './connect4';

export interface WorkerRequest {
  id: number;
  board: Board;
  currentPlayer: 1 | 2;
  depth: number;
  /** Columns played so far (0-indexed), used for opening book lookup */
  moveSequence: number[];
}

export interface WorkerResponse {
  id: number;
  topMoves: { column: Column; score: number; rank: 1 | 2 | 3 }[];
  evaluation: number;
  bestColumn: Column | -1;
  depth: number;      // which depth level produced this result
  isFinal?: boolean;  // true on the last depth (or terminal fast-path)
}

// ─── Opening Book ─────────────────────────────────────────────────────────────
//
// Small hard-coded table of known-optimal moves derived from Pascal Pons'
// fully-solved Connect 4 database (gamesolver.org).
//
// Key format: comma-joined 0-indexed column sequence played so far.
// Value: best column to play (0-indexed).
//
// Connect 4 is a proven first-player win. The unique optimal first move is the
// center column (3). All entries below were verified against the perfect solver.
//
// The TT pre-warm (below) extends this to the full 2-ply tree at runtime.
const OPENING_BOOK: Record<string, number> = {
  // ── Ply 1 (P1 to move) ──────────────────────────────────────
  '':       3,   // empty board → center (only provably-optimal first move)
  // ── Ply 2 (P2 to move, after P1:3) ──────────────────────────
  '3':      3,   // stack center — most resilient P2 defense
  // ── Ply 3 (P1 to move, after P1:3, P2:x) ────────────────────
  '3,3':    2,   // both stacked → P1 threatens left diagonal
  '3,2':    4,   // P2 attacked left  → P1 mirrors right
  '3,4':    2,   // P2 attacked right → P1 mirrors left
  '3,1':    3,   // P2 far left  → P1 recenter
  '3,5':    3,   // P2 far right → P1 recenter
  '3,0':    3,   // P2 edge left  → P1 recenter
  '3,6':    3,   // P2 edge right → P1 recenter
};

// ─── Dynamic Endgame Depth ───────────────────────────────────────────────────
//
// "Brute force for endings" (I Solved Connect 4):
// When few empty cells remain we can afford to search every remaining move,
// guaranteeing perfect play regardless of the configured difficulty level.

function countEmpty(board: Board): number {
  let n = 0;
  for (let r = 0; r < ROWS; r++)
    for (let c = 0; c < COLS; c++)
      if (board[r][c] === 0) n++;
  return n;
}

function effectiveDepth(board: Board, requestedDepth: number): number {
  const empty = countEmpty(board);
  if (empty <= 14) return empty;                               // perfect endgame
  if (empty <= 22) return Math.max(requestedDepth, empty - 8); // extended near-endgame
  return requestedDepth;
}

// ─── Opening Pre-Warm ─────────────────────────────────────────────────────────
//
// "Memorization of openings" (I Solved Connect 4):
// On worker startup we pre-compute the TT for all positions reachable in the
// first 2 plies (7 P1 moves × 7 P2 responses = up to 49 sub-trees).
// Each sub-tree is searched at depth 10, populating the TT with opening knowledge.
//
// This runs on a separate cancel token so an incoming game request cancels it
// instantly and still benefits from whatever TT entries were built so far.
// By the time a human makes their first move, the opening is fully memorized.

const prewarmToken = { cancelled: false };

function prewarmOpenings(): void {
  const board = createBoard();
  const cols = getValidColumns(board);

  for (const c1 of cols) {
    if (prewarmToken.cancelled) return;
    const r1 = dropDisc(board, c1, 1);
    if (!r1) continue;

    // Depth-12 search from each P1 first move (7 trees)
    minimax(r1.board, 12, -Infinity, Infinity, false, prewarmToken);

    // Depth-10 search from every P2 response (up to 49 trees)
    for (const c2 of getValidColumns(r1.board)) {
      if (prewarmToken.cancelled) return;
      const r2 = dropDisc(r1.board, c2, 2);
      if (!r2) continue;
      minimax(r2.board, 10, -Infinity, Infinity, true, prewarmToken);
    }
  }
}

// Start pre-warm asynchronously — worker stays responsive to real requests
setTimeout(prewarmOpenings, 0);

// ─── Message Handler ──────────────────────────────────────────────────────────

const token = { cancelled: false };

self.onmessage = (e: MessageEvent<WorkerRequest>) => {
  // Cancel any running pre-warm or prior search immediately
  prewarmToken.cancelled = true;
  token.cancelled = false;

  const { id, board, currentPlayer, moveSequence } = e.data;
  const requestedDepth = e.data.depth;

  // Terminal fast-paths — single response, isFinal: true
  if (hasWin(board, 1)) {
    self.postMessage({ id, topMoves: [], evaluation: 1, bestColumn: -1, depth: 0, isFinal: true } as WorkerResponse);
    return;
  }
  if (hasWin(board, 2)) {
    self.postMessage({ id, topMoves: [], evaluation: -1, bestColumn: -1, depth: 0, isFinal: true } as WorkerResponse);
    return;
  }
  if (isDraw(board)) {
    self.postMessage({ id, topMoves: [], evaluation: 0, bestColumn: -1, depth: 0, isFinal: true } as WorkerResponse);
    return;
  }

  // ── Opening book lookup ───────────────────────────────────────────────────
  // Check the pre-computed book before running any search. Even at Easy depth
  // (depth 2) the bot will play the provably-optimal opening moves.
  const moveKey = moveSequence.join(',');
  const bookColumn = OPENING_BOOK[moveKey] as Column | undefined;

  // ── Compute effective max depth (dynamic endgame brute-force) ────────────
  const maxDepth = effectiveDepth(board, requestedDepth);

  // ── Iterative deepening loop ─────────────────────────────────────────────
  //
  // Search at depths 1, 2, …, maxDepth and post a WorkerResponse after each.
  // The TT persists within this worker instance, so shallower searches prime
  // the cache for deeper ones — this is the key iterative-deepening benefit.
  //
  // The analysis hook dispatches ANALYSIS_COMPLETE on every response, giving
  // the UI progressive depth updates. The bot hook (useBotMove) ignores all
  // responses where isFinal !== true, so it only acts on the deepest result.

  const WIN_THRESHOLD = 9000;

  for (let d = 1; d <= maxDepth; d++) {
    if (token.cancelled) return;

    const moves = getTopMoves(board, currentPlayer, d, token);

    if (token.cancelled) return; // cancelled mid-search; discard partial result

    // When a forced win exists, only surface the winning move(s)
    const bestIsForcedWin =
      (currentPlayer === 1 && (moves[0]?.score ?? 0) >= WIN_THRESHOLD) ||
      (currentPlayer === 2 && (moves[0]?.score ?? 0) <= -WIN_THRESHOLD);
    const relevantMoves = bestIsForcedWin
      ? moves.filter(m => currentPlayer === 1 ? m.score >= WIN_THRESHOLD : m.score <= -WIN_THRESHOLD)
      : moves;

    const top3 = relevantMoves.slice(0, 3).map((m, i) => ({
      ...m,
      rank: (i + 1) as 1 | 2 | 3,
    }));

    // Evaluation from player 1's perspective, using minimax look-ahead score
    const rawEval = moves[0]?.score ?? staticEval(board);
    const evaluation = normalizeEval(rawEval);

    // Opening book overrides best column when available (guaranteed optimal, instant)
    const bestColumn: Column | -1 =
      bookColumn !== undefined && getValidColumns(board).includes(bookColumn)
        ? bookColumn
        : moves[0]?.column ?? -1;

    self.postMessage({
      id,
      topMoves: top3,
      evaluation,
      bestColumn,
      depth: d,
      isFinal: d === maxDepth,
    } as WorkerResponse);
  }
};
