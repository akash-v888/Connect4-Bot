import type { Board } from '../types';
import { ROWS, COLS } from './connect4';

function scoreWindow(w0: number, w1: number, w2: number, w3: number): number {
  let p1 = 0, p2 = 0, empty = 0;
  for (const v of [w0, w1, w2, w3]) {
    if (v === 1) p1++;
    else if (v === 2) p2++;
    else empty++;
  }
  if (p1 > 0 && p2 > 0) return 0;
  if (p1 === 4) return 100;
  if (p1 === 3 && empty === 1) return 5;
  if (p1 === 2 && empty === 2) return 2;
  if (p2 === 4) return -100;
  if (p2 === 3 && empty === 1) return -4;
  if (p2 === 2 && empty === 2) return -2;
  return 0;
}

export function evaluate(board: Board): number {
  let score = 0;
  const center = Math.floor(COLS / 2);
  for (let r = 0; r < ROWS; r++) {
    if (board[r][center] === 1) score += 3;
    else if (board[r][center] === 2) score -= 3;
    if (center - 1 >= 0) {
      if (board[r][center - 1] === 1) score += 1;
      else if (board[r][center - 1] === 2) score -= 1;
    }
    if (center + 1 < COLS) {
      if (board[r][center + 1] === 1) score += 1;
      else if (board[r][center + 1] === 2) score -= 1;
    }
  }
  for (let r = 0; r < ROWS; r++)
    for (let c = 0; c <= COLS - 4; c++)
      score += scoreWindow(board[r][c], board[r][c+1], board[r][c+2], board[r][c+3]);
  for (let r = 0; r <= ROWS - 4; r++)
    for (let c = 0; c < COLS; c++)
      score += scoreWindow(board[r][c], board[r+1][c], board[r+2][c], board[r+3][c]);
  for (let r = 3; r < ROWS; r++)
    for (let c = 0; c <= COLS - 4; c++)
      score += scoreWindow(board[r][c], board[r-1][c+1], board[r-2][c+2], board[r-3][c+3]);
  for (let r = 0; r <= ROWS - 4; r++)
    for (let c = 0; c <= COLS - 4; c++)
      score += scoreWindow(board[r][c], board[r+1][c+1], board[r+2][c+2], board[r+3][c+3]);
  return score;
}

export function normalizeEval(score: number): number {
  return Math.tanh(score / 100);
}
