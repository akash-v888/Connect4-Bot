import { useMemo } from 'react';
import type { Board, Column } from '../types';
import { useGameContext } from '../state/GameContext';
import { createBoard, dropDisc } from '../engine/connect4';

export function useGame() {
  const { state, dispatch } = useGameContext();

  const displayBoard: Board = useMemo(() => {
    if (state.reviewIndex === null || !state.savedGame) return state.board;
    let board = createBoard();
    for (const move of state.savedGame.moves.slice(0, state.reviewIndex)) {
      const r = dropDisc(board, move.column, move.player);
      if (r) board = r.board;
    }
    return board;
  }, [state.reviewIndex, state.savedGame, state.board]);

  const canDrop = (col: Column): boolean => {
    if (state.reviewIndex !== null) return false;
    if (state.phase !== 'playing') return false;
    if (state.mode === 'hvb' && state.currentPlayer === state.botPlayer) return false;
    return state.board[0][col] === 0;
  };

  return { state, dispatch, displayBoard, canDrop, isReviewing: state.reviewIndex !== null };
}
