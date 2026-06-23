import { useEffect } from 'react';
import type { Player, GameMode } from '../types';

interface PlayerInfo {
  name: string;
  rating: number;
  delta: number | null;
}

interface Props {
  winner: Player | 'draw';
  p1: PlayerInfo;
  p2: PlayerInfo;
  mode: GameMode;
  onNewGame: () => void;
  onReview: () => void;
}

export function GameOverScreen({ winner, p1, p2, mode, onNewGame, onReview }: Props) {
  const isDraw = winner === 'draw';
  const winnerName = winner === 1 ? p1.name : winner === 2 ? p2.name : null;
  const showRatings = mode === 'hvh';

  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if (e.key === 'Enter') onNewGame();
      else if (e.key === 'r' || e.key === 'R') onReview();
    };
    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  }, [onNewGame, onReview]);

  return (
    <div className="game-over-overlay" onClick={e => e.target === e.currentTarget && onNewGame()}>
      <div className="game-over-card">
        <div className="game-over-discs">
          {isDraw ? (
            <>
              <span className="go-disc p1-disc" />
              <span className="go-disc p2-disc" />
            </>
          ) : (
            <span className={`go-disc p${winner}-disc go-disc-large`} />
          )}
        </div>

        <div className="game-over-title">
          {isDraw ? 'Draw!' : `${winnerName} wins!`}
        </div>

        {showRatings && (
          <div className="game-over-ratings">
            {([1, 2] as Player[]).map(p => {
              const info = p === 1 ? p1 : p2;
              return (
                <div key={p} className="go-rating-row">
                  <span className={`go-rating-dot p${p}-dot`} />
                  <span className="go-player-name">{info.name}</span>
                  <span className="go-rating-val">{info.rating}</span>
                  {info.delta !== null && (
                    <span className={`go-delta ${info.delta >= 0 ? 'pos' : 'neg'}`}>
                      {info.delta >= 0 ? '+' : ''}{info.delta}
                    </span>
                  )}
                </div>
              );
            })}
          </div>
        )}

        <div className="game-over-actions">
          <button className="btn btn-primary" onClick={onNewGame}>
            New Game <span className="kbd">↵</span>
          </button>
          <button className="btn btn-secondary" onClick={onReview}>
            Review <span className="kbd">R</span>
          </button>
        </div>
      </div>
    </div>
  );
}
