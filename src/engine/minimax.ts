import type { Board, Column } from '../types';
import { getValidColumns, dropDisc, hasWin, isDraw } from './connect4';
import { evaluate } from './evaluation';

export interface CancelToken { cancelled: boolean }
export interface MoveScored { column: Column; score: number }

// ─── Transposition Table ─────────────────────────────────────────────────────
//
// Fixed-size array (~12 MB) avoids Map overhead and GC pressure.
// Each slot stores one entry; collisions use simple "always replace" strategy.
//
// Key insight from "I Solved Connect 4":
//   The same board position can be reached via many different move orders.
//   Caching by position (not move sequence) exploits this massively.
//
// Mirror symmetry optimisation:
//   Board[r][c] and its horizontal mirror share the same canonical key.
//   This halves TT entries needed for symmetric positions.

type TTFlag = 0 | 1 | 2;  // 0 = exact  1 = lower-bound (β-cutoff)  2 = upper-bound (α-cutoff)
interface TTSlot { cs: number; score: number; depth: number; flag: TTFlag }

const TT_BITS = 20;                              // 2^20 = ~1M slots
const TT_MASK = (1 << TT_BITS) - 1;
const ttTable: Array<TTSlot | null> = new Array(1 << TT_BITS).fill(null);

export function clearTT(): void { ttTable.fill(null); }

/** FNV-1a hash — fast and well-distributed for short strings */
function fnv(key: string): [number /*slot*/, number /*checksum*/] {
  let h1 = 0x811c9dc5;
  let h2 = 0xdeadbeef;
  for (let i = 0; i < key.length; i++) {
    const c = key.charCodeAt(i);
    h1 ^= c;  h1 = Math.imul(h1, 0x01000193);
    h2 ^= c;  h2 = Math.imul(h2, 0x4b9ace85);
  }
  return [(h1 >>> 0) & TT_MASK, h2 >>> 0];
}

/**
 * Canonical board key — always returns the lexicographically smaller of the
 * board string and its horizontal mirror. Symmetric positions share one slot.
 */
function boardKey(board: Board): string {
  let fwd = '', rev = '';
  for (let r = 0; r < 6; r++) {
    for (let c = 0; c < 7; c++) fwd += board[r][c];
    for (let c = 6; c >= 0; c--) rev += board[r][c];
  }
  return fwd <= rev ? fwd : rev;
}

// ─── Minimax with Alpha-Beta + TT ────────────────────────────────────────────

/**
 * Score terminal wins as ±(10000 + depth) so the engine prefers:
 *   • faster wins  (higher depth-remaining = fewer moves to win)
 *   • slower losses (higher depth-remaining = more moves before losing)
 *
 * TT stores depth-relative scores only for non-terminal nodes (|score| < 9000).
 * Terminal nodes (|score| ≥ 9000) bypass the TT to avoid depth-taint errors.
 */
export function minimax(
  board: Board,
  depth: number,
  alpha: number,
  beta: number,
  isMaximizing: boolean,
  token: CancelToken
): number {
  if (token.cancelled) return 0;

  // Terminal checks — score includes remaining depth to reward faster wins
  if (hasWin(board, 1)) return  10000 + depth;
  if (hasWin(board, 2)) return -(10000 + depth);
  if (isDraw(board) || depth === 0) return evaluate(board);

  // TT lookup — only trust entries at equal or deeper depth
  const key = boardKey(board);
  const [slot, cs] = fnv(key);
  const entry = ttTable[slot];
  const origAlpha = alpha;

  if (entry && entry.cs === cs && entry.depth >= depth) {
    const s = entry.score;
    if (entry.flag === 0) return s;                          // exact value
    if (entry.flag === 1) alpha = Math.max(alpha, s);        // lower bound
    if (entry.flag === 2) beta  = Math.min(beta,  s);        // upper bound
    if (alpha >= beta) return s;
  }

  const cols = getValidColumns(board);
  let best: number;

  if (isMaximizing) {
    best = -Infinity;
    for (const col of cols) {
      const r = dropDisc(board, col, 1);
      if (!r) continue;
      const s = minimax(r.board, depth - 1, alpha, beta, false, token);
      if (s > best) best = s;
      if (s > alpha) alpha = s;
      if (beta <= alpha) break;
    }
  } else {
    best = Infinity;
    for (const col of cols) {
      const r = dropDisc(board, col, 2);
      if (!r) continue;
      const s = minimax(r.board, depth - 1, alpha, beta, true, token);
      if (s < best) best = s;
      if (s < beta) beta = s;
      if (beta <= alpha) break;
    }
  }

  // Store in TT — skip terminal scores (depth-dependent; would corrupt future lookups)
  if (Math.abs(best) < 9000) {
    const flag: TTFlag = best <= origAlpha ? 2 : best >= beta ? 1 : 0;
    ttTable[slot] = { cs, score: best, depth, flag };
  }

  return best;
}

// ─── Top Moves (for analysis + bot) ──────────────────────────────────────────

export function getTopMoves(
  board: Board,
  currentPlayer: 1 | 2,
  depth: number,
  token: CancelToken = { cancelled: false }
): MoveScored[] {
  const cols = getValidColumns(board);
  const results: MoveScored[] = [];
  const isMax = currentPlayer === 1;

  for (const col of cols) {
    const r = dropDisc(board, col, currentPlayer);
    if (!r) continue;
    const score = minimax(r.board, depth - 1, -Infinity, Infinity, !isMax, token);
    results.push({ column: col, score });
  }

  // Best for current player first
  results.sort((a, b) => isMax ? b.score - a.score : a.score - b.score);
  return results;
}
