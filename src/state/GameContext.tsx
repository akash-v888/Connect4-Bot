import React, { createContext, useContext, useReducer, useEffect } from 'react';
import type { GameState } from '../types';
import type { GameAction } from './gameReducer';
import { gameReducer, initialState } from './gameReducer';

interface GameContextValue {
  state: GameState;
  dispatch: React.Dispatch<GameAction>;
}

const GameContext = createContext<GameContextValue | null>(null);

export function GameProvider({ children }: { children: React.ReactNode }) {
  const [state, dispatch] = useReducer(gameReducer, initialState, (init) => {
    try {
      const saved = localStorage.getItem('c4_saved_game');
      if (saved) return { ...init, savedGame: JSON.parse(saved) };
    } catch { /* ignore */ }
    return init;
  });

  useEffect(() => {
    if (state.savedGame) {
      localStorage.setItem('c4_saved_game', JSON.stringify(state.savedGame));
    }
  }, [state.savedGame]);

  return (
    <GameContext.Provider value={{ state, dispatch }}>
      {children}
    </GameContext.Provider>
  );
}

export function useGameContext() {
  const ctx = useContext(GameContext);
  if (!ctx) throw new Error('Must be inside GameProvider');
  return ctx;
}
