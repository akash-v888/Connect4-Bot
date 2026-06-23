import { useGame } from '../hooks/useGame';

const WIN_THRESHOLD = 9000;

function formatScore(raw: number, depth: number): { label: string; type: 'win' | 'loss' | 'eval' } {
  if (raw > WIN_THRESHOLD) {
    const moves = depth - (raw - 10000);
    return { label: `W${moves}`, type: 'win' };
  }
  if (raw < -WIN_THRESHOLD) {
    const moves = depth - (-raw - 10000);
    return { label: `L${moves}`, type: 'loss' };
  }
  const sign = raw >= 0 ? '+' : '';
  return { label: `${sign}${(raw / 100).toFixed(1)}`, type: 'eval' };
}

export function BestMovesPanel() {
  const { state, dispatch, canDrop, isReviewing } = useGame();

  if (!state.analysisEnabled) {
    return (
      <div className="panel best-moves-panel">
        <div className="panel-title">Analysis</div>
        <div className="panel-hint">Enable analysis to see best moves</div>
      </div>
    );
  }

  const isActive = state.phase === 'playing' || state.phase === 'bot_thinking' || isReviewing;
  const loading = !state.analysis && isActive;
  const isDeepening = !!(state.analysis && !state.analysis.isFinal && isActive);
  const depth = state.analysis?.depth ?? 0;

  return (
    <div className="panel best-moves-panel">
      <div className="panel-title-row">
        <span className="panel-title">Best Moves</span>
        {state.analysis && (
          <span className={`depth-badge${isDeepening ? ' deepening' : ''}`}>
            d{depth}{isDeepening ? '…' : ''}
          </span>
        )}
      </div>
      {loading && <div className="panel-hint">Analyzing…</div>}
      {state.analysis?.topMoves.map(move => {
        const raw = state.currentPlayer === 1 ? move.score : -move.score;
        const { label, type } = formatScore(raw, depth);
        const isForced = type !== 'eval';
        const barW = isForced ? 100 : Math.min(100, Math.abs(raw / 5));
        const barColor = type === 'win' ? 'var(--green)' : type === 'loss' ? 'var(--p2-color)' : raw >= 0 ? 'var(--green)' : 'var(--p2-color)';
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
              <div className="move-bar-fill" style={{ width: `${barW}%`, background: barColor }} />
            </div>
            <span className={`move-score ${type === 'win' ? 'positive' : type === 'loss' ? 'negative' : raw >= 0 ? 'positive' : 'negative'}`}>
              {label}
            </span>
          </div>
        );
      })}
    </div>
  );
}
