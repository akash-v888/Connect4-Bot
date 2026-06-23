import type { GameState, GameMode, Difficulty, Player, Column, MoveRecord, AnalysisResult, SavedGame } from '../types';
import { createBoard, dropDisc, findWin, isDraw } from '../engine/connect4';

export type GameAction =
  | { type: 'NEW_GAME' }
  | { type: 'COLUMN_CLICKED'; column: Column }
  | { type: 'BOT_MOVE'; column: Column }
  | { type: 'ANALYSIS_COMPLETE'; result: AnalysisResult }
  | { type: 'SET_MODE'; mode: GameMode }
  | { type: 'SET_DIFFICULTY'; difficulty: Difficulty }
  | { type: 'SET_BOT_PLAYER'; player: Player }
  | { type: 'SET_BOT_PLAYER_RANDOM' }
  | { type: 'TOGGLE_ANALYSIS' }
  | { type: 'SAVE_GAME' }
  | { type: 'SAVE_AND_REVIEW' }
  | { type: 'REVIEW_GOTO'; index: number }
  | { type: 'REVIEW_PREV' }
  | { type: 'REVIEW_NEXT' }
  | { type: 'REVIEW_FIRST' }
  | { type: 'REVIEW_LAST' }
  | { type: 'EXIT_REVIEW' };

export const initialState: GameState = {
  board: createBoard(),
  currentPlayer: 1,
  phase: 'playing',
  moves: [],
  winner: null,
  winPositions: [],
  mode: 'hvh',
  difficulty: 4,
  botPlayer: 2,
  botPlayerRandom: false,
  analysisEnabled: false,
  analysis: null,
  savedGame: null,
  reviewIndex: null,
};

function processMove(state: GameState, column: Column): GameState {
  const result = dropDisc(state.board, column, state.currentPlayer);
  if (!result) return state;
  const { board: newBoard, row } = result;

  const moveRecord: MoveRecord = {
    column, row,
    player: state.currentPlayer,
    moveNumber: state.moves.length + 1,
  };
  const newMoves = [...state.moves, moveRecord];

  const winPos = findWin(newBoard, state.currentPlayer);
  if (winPos) {
    return { ...state, board: newBoard, moves: newMoves, phase: 'game_over', winner: state.currentPlayer, winPositions: winPos, analysis: null };
  }
  if (isDraw(newBoard)) {
    return { ...state, board: newBoard, moves: newMoves, phase: 'game_over', winner: 'draw', winPositions: [], analysis: null };
  }

  const nextPlayer: Player = state.currentPlayer === 1 ? 2 : 1;
  const nextPhase = state.mode === 'hvb' && nextPlayer === state.botPlayer ? 'bot_thinking' : 'playing';
  return { ...state, board: newBoard, currentPlayer: nextPlayer, moves: newMoves, phase: nextPhase, winPositions: [], analysis: null };
}

export function gameReducer(state: GameState, action: GameAction): GameState {
  switch (action.type) {
    case 'NEW_GAME': {
      const newBotPlayer: Player = state.botPlayerRandom
        ? (Math.random() < 0.5 ? 1 : 2)
        : state.botPlayer;
      const botFirst = state.mode === 'hvb' && newBotPlayer === 1;
      return {
        ...initialState,
        mode: state.mode,
        difficulty: state.difficulty,
        botPlayer: newBotPlayer,
        botPlayerRandom: state.botPlayerRandom,
        analysisEnabled: state.analysisEnabled,
        savedGame: state.savedGame,
        phase: botFirst ? 'bot_thinking' : 'playing',
      };
    }
    case 'COLUMN_CLICKED': {
      if (state.phase !== 'playing') return state;
      if (state.mode === 'hvb' && state.currentPlayer === state.botPlayer) return state;
      return processMove(state, action.column);
    }
    case 'BOT_MOVE': {
      if (state.phase !== 'bot_thinking') return state;
      return processMove({ ...state, phase: 'playing' }, action.column);
    }
    case 'ANALYSIS_COMPLETE':
      return { ...state, analysis: action.result };
    case 'SET_MODE': {
      const botFirst = action.mode === 'hvb' && state.botPlayer === 1;
      return {
        ...initialState,
        mode: action.mode,
        difficulty: state.difficulty,
        botPlayer: state.botPlayer,
        botPlayerRandom: state.botPlayerRandom,
        savedGame: state.savedGame,
        phase: botFirst ? 'bot_thinking' : 'playing',
      };
    }
    case 'SET_DIFFICULTY':
      return { ...state, difficulty: action.difficulty };
    case 'SET_BOT_PLAYER': {
      // On a fresh game (no moves yet), also update phase to reflect new assignment
      if (state.mode === 'hvb' && state.moves.length === 0) {
        return {
          ...state,
          botPlayer: action.player,
          botPlayerRandom: false,
          phase: action.player === 1 ? 'bot_thinking' : 'playing',
        };
      }
      return { ...state, botPlayer: action.player, botPlayerRandom: false };
    }
    case 'SET_BOT_PLAYER_RANDOM': {
      const rnd: Player = Math.random() < 0.5 ? 1 : 2;
      if (state.mode === 'hvb' && state.moves.length === 0) {
        return {
          ...state,
          botPlayer: rnd,
          botPlayerRandom: true,
          phase: rnd === 1 ? 'bot_thinking' : 'playing',
        };
      }
      return { ...state, botPlayer: rnd, botPlayerRandom: true };
    }
    case 'TOGGLE_ANALYSIS':
      return { ...state, analysisEnabled: !state.analysisEnabled, analysis: null };
    case 'SAVE_GAME': {
      if (!state.winner) return state;
      const savedGame: SavedGame = {
        id: Date.now().toString(),
        date: new Date().toISOString(),
        moves: state.moves,
        winner: state.winner,
        mode: state.mode,
        difficulty: state.mode === 'hvb' ? state.difficulty : null,
      };
      return { ...state, savedGame };
    }
    case 'SAVE_AND_REVIEW': {
      if (!state.winner) return state;
      const savedGame: SavedGame = {
        id: Date.now().toString(),
        date: new Date().toISOString(),
        moves: state.moves,
        winner: state.winner,
        mode: state.mode,
        difficulty: state.mode === 'hvb' ? state.difficulty : null,
      };
      return { ...state, savedGame, reviewIndex: state.moves.length };
    }
    case 'REVIEW_GOTO': {
      if (!state.savedGame) return state;
      const idx = Math.max(0, Math.min(action.index, state.savedGame.moves.length));
      return { ...state, reviewIndex: idx };
    }
    case 'REVIEW_PREV':
      return state.reviewIndex === null ? state : { ...state, reviewIndex: Math.max(0, state.reviewIndex - 1) };
    case 'REVIEW_NEXT':
      if (state.reviewIndex === null || !state.savedGame) return state;
      return { ...state, reviewIndex: Math.min(state.savedGame.moves.length, state.reviewIndex + 1) };
    case 'REVIEW_FIRST':
      return state.reviewIndex === null ? state : { ...state, reviewIndex: 0 };
    case 'REVIEW_LAST':
      return !state.savedGame ? state : { ...state, reviewIndex: state.savedGame.moves.length };
    case 'EXIT_REVIEW':
      return { ...state, reviewIndex: null };
    default:
      return state;
  }
}
