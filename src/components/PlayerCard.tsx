import { useState } from 'react';

interface Props {
  name: string;
  rating: number;
  gamesPlayed: number;
  delta: number | null;
  player: 1 | 2;
  isActive: boolean;
  isBot?: boolean;
  isThinking?: boolean;
  botLabel?: string;
  showRating?: boolean;
  onNameChange: (name: string) => void;
}

export function PlayerCard({ name, rating, gamesPlayed, delta, player, isActive, isBot, isThinking, botLabel, showRating = true, onNameChange }: Props) {
  const [editing, setEditing] = useState(false);
  const [editValue, setEditValue] = useState(name);

  function commit() {
    setEditing(false);
    const trimmed = editValue.trim();
    if (trimmed && trimmed !== name) onNameChange(trimmed);
    else setEditValue(name);
  }

  return (
    <div className={`player-card p${player}-card${isActive ? ' active' : ''}`}>
      <span className={`player-card-dot p${player}-dot`} />

      {isBot ? (
        <span className="player-name bot-name">
          {botLabel ?? 'Bot'}
          {isThinking && (
            <span className="thinking-dots">
              <span /><span /><span />
            </span>
          )}
        </span>
      ) : editing ? (
        <input
          className="player-name-input"
          value={editValue}
          autoFocus
          maxLength={20}
          onChange={e => setEditValue(e.target.value)}
          onBlur={commit}
          onKeyDown={e => {
            if (e.key === 'Enter') commit();
            if (e.key === 'Escape') { setEditing(false); setEditValue(name); }
          }}
        />
      ) : (
        <span className="player-name editable" onClick={() => setEditing(true)} title="Click to rename">
          {name}
        </span>
      )}

      {!isBot && showRating && (
        <span className="player-rating-group">
          <span className="player-rating">{rating}</span>
          {gamesPlayed > 0 && <span className="player-games">{gamesPlayed}g</span>}
          {delta !== null && (
            <span className={`player-delta ${delta >= 0 ? 'pos' : 'neg'}`}>
              {delta >= 0 ? '+' : ''}{delta}
            </span>
          )}
        </span>
      )}
    </div>
  );
}
