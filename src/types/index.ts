export type Player = 1 | 2;
export type Cell = 0 | 1 | 2;
export type Board = Cell[][];
export type Column = 0 | 1 | 2 | 3 | 4 | 5 | 6;
export type Difficulty = 2 | 4 | 6 | 8;
export type GameMode = 'hvh' | 'hvb';
export type GamePhase = 'playing' | 'bot_thinking' | 'game_over';

export interface TopMove {
  column: Column;
  score: number;
  rank: 1 | 2 | 3;
}

export interface AnalysisResult {
  topMoves: TopMove[];
  evaluation: number; // -1..1, positive = player 1 winning
  depth: number;      // search depth that produced this result
  isFinal?: boolean;  // true when this is the deepest depth (search complete)
}

export interface MoveRecord {
  column: Column;
  row: number;
  player: Player;
  moveNumber: number;
}

export interface SavedGame {
  id: string;
  date: string;
  moves: MoveRecord[];
  winner: Player | 'draw' | null;
  mode: GameMode;
  difficulty: Difficulty | null;
}

export interface GameState {
  board: Board;
  currentPlayer: Player;
  phase: GamePhase;
  moves: MoveRecord[];
  winner: Player | 'draw' | null;
  winPositions: [number, number][];
  mode: GameMode;
  difficulty: Difficulty;
  botPlayer: Player;
  botPlayerRandom: boolean;
  analysisEnabled: boolean;
  analysis: AnalysisResult | null;
  savedGame: SavedGame | null;
  reviewIndex: number | null;
}
