interface Props {
  evaluation: number; // -1..1, positive = P1 (red) winning
  isLoading: boolean;
}

function formatScore(ev: number): string {
  const abs = Math.abs(ev);
  if (abs > 0.97) return ev > 0 ? '+W' : '−W';
  if (abs < 0.04) return '0.0';
  const v = (ev * 10).toFixed(1);
  return ev > 0 ? `+${v}` : v;
}

export function EvalBar({ evaluation, isLoading }: Props) {
  // P2 (yellow) occupies the top portion; P1 (red) occupies the bottom.
  // As red gains advantage, the red section grows from the bottom.
  const p1Pct = Math.round(((evaluation + 1) / 2) * 100);
  const p2Pct = 100 - p1Pct;

  const score = formatScore(evaluation);
  const scoreClass = evaluation > 0.04 ? 'p1' : evaluation < -0.04 ? 'p2' : 'even';

  return (
    <div className="eval-bar-container">
      <span className="eval-disc p2-dot" />
      <div className="eval-track">
        {isLoading ? (
          <div className="eval-loading">
            <span /><span /><span />
          </div>
        ) : (
          <>
            <div className="eval-fill p2-fill" style={{ height: `${p2Pct}%` }} />
            <div className="eval-fill p1-fill" style={{ height: `${p1Pct}%` }} />
          </>
        )}
      </div>
      <span className="eval-disc p1-dot" />
      {!isLoading && (
        <span className={`eval-score eval-score-${scoreClass}`}>{score}</span>
      )}
    </div>
  );
}
