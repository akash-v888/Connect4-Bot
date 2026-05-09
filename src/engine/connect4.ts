import type { Board, Cell, Player, Column } from '../types';

export const ROWS = 6;
export const COLS = 7;
export const WIN_LENGTH = 4;
export const MOVE_ORDER: Column[] = [3, 2, 4, 1, 5, 0, 6];

export function createBoard(): Board {
  return Array.from({ length: ROWS }, () => Array(COLS).fill(0) as Cell[]);
}

export function cloneBoard(board: Board): Board {
  return board.map(row => [...row] as Cell[]);
}

export function dropDisc(
  board: Board,
  col: Column,
  player: Player
): { board: Board; row: number } | null {
  for (let row = ROWS - 1; row >= 0; row--) {
    if (board[row][col] === 0) {
      const nb = cloneBoard(board);
      nb[row][col] = player;
      return { board: nb, row };
    }
  }
  return null;
}

export function getValidColumns(board: Board): Column[] {
  return MOVE_ORDER.filter(col => board[0][col] === 0);
}

export function hasWin(board: Board, player: Player): boolean {
  const dirs: [number, number][] = [[0, 1], [1, 0], [1, 1], [1, -1]];
  for (let r = 0; r < ROWS; r++) {
    for (let c = 0; c < COLS; c++) {
      if (board[r][c] !== player) continue;
      for (const [dr, dc] of dirs) {
        let count = 1;
        for (let i = 1; i < WIN_LENGTH; i++) {
          const nr = r + dr * i, nc = c + dc * i;
          if (nr < 0 || nr >= ROWS || nc < 0 || nc >= COLS || board[nr][nc] !== player) break;
          count++;
        }
        if (count >= WIN_LENGTH) return true;
      }
    }
  }
  return false;
}

export function findWin(board: Board, player: Player): [number, number][] | null {
  const dirs: [number, number][] = [[0, 1], [1, 0], [1, 1], [1, -1]];
  for (let r = 0; r < ROWS; r++) {
    for (let c = 0; c < COLS; c++) {
      if (board[r][c] !== player) continue;
      for (const [dr, dc] of dirs) {
        const positions: [number, number][] = [[r, c]];
        for (let i = 1; i < WIN_LENGTH; i++) {
          const nr = r + dr * i, nc = c + dc * i;
          if (nr < 0 || nr >= ROWS || nc < 0 || nc >= COLS || board[nr][nc] !== player) break;
          positions.push([nr, nc]);
        }
        if (positions.length === WIN_LENGTH) return positions;
      }
    }
  }
  return null;
}

export function isDraw(board: Board): boolean {
  return board[0].every(cell => cell !== 0);
}
