import { useRef, useEffect } from 'react';
import { useGame } from '../hooks/useGame';

export function MoveHistory() {
  const { state, dispatch, isReviewing } = useGame();
  const listRef = useRef<HTMLDivElement>(null);
  const moves = isReviewing && state.savedGame ? state.savedGame.moves : state.moves;
  const activeIdx = isReviewing ? (state.reviewIndex ?? moves.length) : moves.length;

  useEffect(() => {
    if (listRef.current) {
      const active = listRef.current.querySelector('.move-item.active');
      active?.scrollIntoView({ block: 'nearest' });
    }
  }, [activeIdx]);

  return (
    <div className="panel move-history-panel">
      <div className="panel-title">Moves</div>
      <div className="move-list" ref={listRef}>
        {moves.length === 0 && <div className="panel-hint">No moves yet</div>}
        {moves.map((move, i) => (
          <div
            key={i}
            className={`move-item p${move.player}${activeIdx === i + 1 ? ' active' : ''}`}
            onClick={() => isReviewing && dispatch({ type: 'REVIEW_GOTO', index: i + 1 })}
          >
            <span className="move-num">{move.moveNumber}.</span>
            <span className={`move-disc-dot p${move.player}-dot`} />
            <span className="move-col-label">Col {move.column + 1}</span>
          </div>
        ))}
      </div>

      {isReviewing && (
        <div className="review-nav">
          <button onClick={() => dispatch({ type: 'REVIEW_FIRST' })} title="First (Home)">⏮</button>
          <button onClick={() => dispatch({ type: 'REVIEW_PREV' })} title="Previous (←)">◀</button>
          <span className="review-step">{state.reviewIndex ?? 0} / {state.savedGame?.moves.length ?? 0}</span>
          <button onClick={() => dispatch({ type: 'REVIEW_NEXT' })} title="Next (→)">▶</button>
          <button onClick={() => dispatch({ type: 'REVIEW_LAST' })} title="Last (End)">⏭</button>
          <span className="review-hint">← →</span>
        </div>
      )}
    </div>
  );
}
