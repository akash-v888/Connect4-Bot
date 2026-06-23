import { useEffect, useRef } from 'react';
import type { WorkerRequest, WorkerResponse } from '../engine/worker';
import { useGameContext } from '../state/GameContext';

export function useBotMove() {
  const { state, dispatch } = useGameContext();
  const workerRef = useRef<Worker | null>(null);
  const reqIdRef = useRef(0);

  useEffect(() => {
    const w = new Worker(new URL('../engine/worker.ts', import.meta.url), { type: 'module' });
    w.onmessage = (e: MessageEvent<WorkerResponse>) => {
      if (e.data.id !== reqIdRef.current) return;
      if (!e.data.isFinal) return; // wait for the deepest-depth result
      if (e.data.bestColumn === -1) return;
      setTimeout(() => {
        dispatch({ type: 'BOT_MOVE', column: e.data.bestColumn as import('../types').Column });
      }, 350);
    };
    workerRef.current = w;
    return () => w.terminate();
  }, [dispatch]);

  useEffect(() => {
    if (state.mode !== 'hvb' || state.phase !== 'bot_thinking') return;
    if (!workerRef.current) return;
    const id = ++reqIdRef.current;
    const req: WorkerRequest = {
      id,
      board: state.board,
      currentPlayer: state.botPlayer,
      depth: state.difficulty,
      moveSequence: state.moves.map(m => m.column),
    };
    workerRef.current.postMessage(req);
  }, [state.phase, state.mode, state.botPlayer, state.board, state.difficulty]);
}
