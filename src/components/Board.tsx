import { useState, useCallback } from 'react';
import { useGame } from '../hooks/useGame';
import { ROWS, COLS } from '../engine/connect4';
import type { Column } from '../types';

export function Board() {
  const { state, displayBoard, dispatch, canDrop, isReviewing } = useGame();
  const [hoverCol, setHoverCol] = useState<number | null>(null);

  const winSet = new Set(state.winPositions.map(([r, c]) => `${r},${c}`));

  const getDropRow = (col: number): number => {
    for (let row = ROWS - 1; row >= 0; row--)
      if (displayBoard[row][col] === 0) return row;
    return -1;
  };

  const getBestRank = (col: number): number | null => {
    if (!state.analysisEnabled || !state.analysis) return null;
    return state.analysis.topMoves.find(m => m.column === col)?.rank ?? null;
  };

  const onEnter = useCallback((col: number) => {
    if (canDrop(col as Column)) setHoverCol(col);
  }, [canDrop]);

  const onLeave = useCallback(() => setHoverCol(null), []);

  const onClick = useCallback((col: Column) => {
    if (isReviewing) return;
    if (!canDrop(col)) return;
    dispatch({ type: 'COLUMN_CLICKED', column: col });
    setHoverCol(null);
  }, [canDrop, dispatch, isReviewing]);

  const ghostRow = hoverCol !== null ? getDropRow(hoverCol) : -1;

  return (
    <div className="board-wrapper">
      {/* Top indicator row: best-move badges + hover arrow */}
      <div className="board-top-row">
        {Array.from({ length: COLS }, (_, col) => {
          const rank = getBestRank(col);
          const hoverable = canDrop(col as Column);
          return (
            <div
              key={col}
              className="col-target"
              onMouseEnter={() => onEnter(col)}
              onMouseLeave={onLeave}
              onClick={() => onClick(col as Column)}
            >
              {rank !== null && (
                <div className={`move-badge rank${rank}`}>{rank}</div>
              )}
              {hoverCol === col && hoverable && (
                <div className={`drop-arrow p${state.currentPlayer}`}>▾</div>
              )}
            </div>
          );
        })}
      </div>

      {/* Board grid */}
      <div className={`board${isReviewing ? ' review-mode' : ''}`}>
        {Array.from({ length: ROWS }, (_, row) =>
          Array.from({ length: COLS }, (_, col) => {
            const cell = displayBoard[row][col];
            const isWin = winSet.has(`${row},${col}`);
            const isGhost = hoverCol === col && row === ghostRow && cell === 0 && canDrop(col as Column);
            const isHoveredCol = hoverCol === col && !isReviewing && canDrop(col as Column);
            let discClass = 'disc';
            if (cell === 1) discClass += isWin ? ' p1 win' : ' p1';
            else if (cell === 2) discClass += isWin ? ' p2 win' : ' p2';
            else if (isGhost) discClass += ` ghost p${state.currentPlayer}`;
            else discClass += ' empty';

            return (
              <div
                key={`${row}-${col}`}
                className={`cell${isHoveredCol ? ' col-hover' : ''}`}
                onMouseEnter={() => onEnter(col)}
                onMouseLeave={onLeave}
                onClick={() => onClick(col as Column)}
              >
                <div className={discClass} />
              </div>
            );
          })
        )}
      </div>

      {/* Column numbers */}
      <div className="col-numbers">
        {Array.from({ length: COLS }, (_, col) => (
          <div key={col} className="col-num">{col + 1}</div>
        ))}
      </div>
    </div>
  );
}
