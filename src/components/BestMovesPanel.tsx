import { useGame } from '../hooks/useGame';

export function BestMovesPanel() {
  const { state, dispatch, canDrop } = useGame();

  if (!state.analysisEnabled) {
    return (
      <div className="panel best-moves-panel">
        <div className="panel-title">Analysis</div>
        <div className="panel-hint">Enable analysis to see best moves</div>
      </div>
    );
  }

  const loading = !state.analysis && state.phase === 'playing';

  return (
    <div className="panel best-moves-panel">
      <div className="panel-title">Best Moves</div>
      {loading && <div className="panel-hint">Analyzing…</div>}
      {state.analysis?.topMoves.map(move => {
        const raw = state.currentPlayer === 1 ? move.score : -move.score;
        const display = (raw / 100).toFixed(1);
        const positive = raw >= 0;
        const barW = Math.min(100, Math.abs(raw / 5));
        const playable = canDrop(move.column);
        return (
          <div
            key={move.column}
            className={`move-row rank${move.rank}${playable ? ' playable' : ''}`}
            onClick={playable ? () => dispatch({ type: 'COLUMN_CLICKED', column: move.column }) : undefined}
            title={playable ? `Play column ${move.column + 1}` : undefined}
          >
            <span className={`rank-badge rank${move.rank}`}>#{move.rank}</span>
            <span className="move-col">Col {move.column + 1}</span>
            <div className="move-score-bar">
              <div className="move-bar-fill" style={{ width: `${barW}%`, background: positive ? 'var(--green)' : 'var(--p2-color)' }} />
            </div>
            <span className={`move-score ${positive ? 'positive' : 'negative'}`}>
              {positive ? '+' : ''}{display}
            </span>
          </div>
        );
      })}
    </div>
  );
}
