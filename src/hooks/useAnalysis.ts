import { useEffect, useRef } from 'react';
import type { WorkerRequest, WorkerResponse } from '../engine/worker';
import type { Player } from '../types';
import { useGameContext } from '../state/GameContext';
import { createBoard, dropDisc } from '../engine/connect4';

const ANALYSIS_MAX_DEPTH = 21;

export function useAnalysis() {
  const { state, dispatch } = useGameContext();
  const workerRef = useRef<Worker | null>(null);
  const reqIdRef = useRef(0);

  useEffect(() => {
    const w = new Worker(new URL('../engine/worker.ts', import.meta.url), { type: 'module' });
    w.onmessage = (e: MessageEvent<WorkerResponse>) => {
      if (e.data.id !== reqIdRef.current) return;
      // Dispatch on every depth — progressive updates; stale requests filtered by reqIdRef
      dispatch({
        type: 'ANALYSIS_COMPLETE',
        result: {
          topMoves: e.data.topMoves,
          evaluation: e.data.evaluation,
          depth: e.data.depth,
          isFinal: e.data.isFinal,
        },
      });
    };
    workerRef.current = w;
    return () => w.terminate();
  }, [dispatch]);

  useEffect(() => {
    if (!state.analysisEnabled || !workerRef.current) return;

    // Review mode: rebuild board at reviewIndex and analyse that position
    if (state.reviewIndex !== null && state.savedGame) {
      const movesSlice = state.savedGame.moves.slice(0, state.reviewIndex);
      let board = createBoard();
      for (const m of movesSlice) {
        const r = dropDisc(board, m.column, m.player);
        if (r) board = r.board;
      }
      const currentPlayer: Player = state.reviewIndex % 2 === 0 ? 1 : 2;
      const id = ++reqIdRef.current;
      const req: WorkerRequest = {
        id, board, currentPlayer, depth: ANALYSIS_MAX_DEPTH,
        moveSequence: movesSlice.map(m => m.column),
      };
      workerRef.current.postMessage(req);
      return;
    }

    // Live game: skip during bot thinking or after game ends
    if (state.phase === 'bot_thinking' || state.phase === 'game_over') return;

    const id = ++reqIdRef.current;
    const req: WorkerRequest = {
      id,
      board: state.board,
      currentPlayer: state.currentPlayer,
      depth: ANALYSIS_MAX_DEPTH,
      moveSequence: state.moves.map(m => m.column),
    };
    workerRef.current.postMessage(req);
  }, [state.board, state.currentPlayer, state.analysisEnabled, state.phase, state.reviewIndex, state.savedGame]);
}
