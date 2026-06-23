import { useGame } from '../hooks/useGame';
import type { Difficulty } from '../types';

const DIFFICULTIES: { label: string; value: Difficulty }[] = [
  { label: 'Easy', value: 2 },
  { label: 'Medium', value: 4 },
  { label: 'Hard', value: 6 },
  { label: 'Expert', value: 8 },
];

export function GameControls() {
  const { state, dispatch, isReviewing } = useGame();
  const gameActive = state.phase === 'playing' || state.phase === 'bot_thinking';
  // Lock color selection only once a move has been played — phase alone isn't enough
  // because bot-goes-first means phase='bot_thinking' with 0 moves (still pre-game).
  const colorLocked = state.moves.length > 0;

  return (
    <div className="panel controls-panel">
      <div className="panel-title">Controls</div>

      <button className="btn btn-primary full-width" onClick={() => dispatch({ type: 'NEW_GAME' })}>
        New Game
      </button>

      <div className="control-section">
        <div className="control-label">Mode</div>
        <div className="btn-group">
          <button
            className={`btn btn-sm${state.mode === 'hvh' ? ' active' : ''}`}
            onClick={() => dispatch({ type: 'SET_MODE', mode: 'hvh' })}
          >2 Players</button>
          <button
            className={`btn btn-sm${state.mode === 'hvb' ? ' active' : ''}`}
            onClick={() => dispatch({ type: 'SET_MODE', mode: 'hvb' })}
          >vs Bot</button>
        </div>
      </div>

      {state.mode === 'hvb' && (
        <>
          <div className="control-section">
            <div className="control-label">Difficulty</div>
            <div className="btn-group">
              {DIFFICULTIES.map(d => (
                <button
                  key={d.value}
                  className={`btn btn-sm${state.difficulty === d.value ? ' active' : ''}`}
                  onClick={() => dispatch({ type: 'SET_DIFFICULTY', difficulty: d.value })}
                >
                  {d.label}
                </button>
              ))}
            </div>
          </div>

          <div className="control-section">
            <div className="control-label">You play as</div>
            <div className="btn-group">
              <button
                className={`btn btn-sm${!state.botPlayerRandom && state.botPlayer === 2 ? ' active' : ''}`}
                onClick={() => dispatch({ type: 'SET_BOT_PLAYER', player: 2 })}
                disabled={colorLocked}
              ><span className="dot p1-dot" /> Red</button>
              <button
                className={`btn btn-sm${!state.botPlayerRandom && state.botPlayer === 1 ? ' active' : ''}`}
                onClick={() => dispatch({ type: 'SET_BOT_PLAYER', player: 1 })}
                disabled={colorLocked}
              ><span className="dot p2-dot" /> Yellow</button>
              <button
                className={`btn btn-sm${state.botPlayerRandom ? ' active' : ''}`}
                onClick={() => dispatch({ type: 'SET_BOT_PLAYER_RANDOM' })}
                disabled={colorLocked}
              >Random</button>
            </div>
          </div>
        </>
      )}

      <div className="control-section">
        <div
          className="toggle-row"
          onClick={() => dispatch({ type: 'TOGGLE_ANALYSIS' })}
        >
          <span>Show Analysis</span>
          <div className={`toggle-track${state.analysisEnabled ? ' on' : ''}`}>
            <div className="toggle-thumb" />
          </div>
        </div>
      </div>

      {state.phase === 'game_over' && !isReviewing && (
        <button className="btn btn-secondary full-width" onClick={() => dispatch({ type: 'SAVE_GAME' })}>
          Save Game
        </button>
      )}

      {state.savedGame && !isReviewing && (
        <button className="btn btn-secondary full-width" onClick={() =>
          dispatch({ type: 'REVIEW_GOTO', index: state.savedGame!.moves.length })
        }>
          Review Saved Game
        </button>
      )}

      {isReviewing && (
        <button className="btn btn-secondary full-width" onClick={() => dispatch({ type: 'EXIT_REVIEW' })}>
          Exit Review
        </button>
      )}
    </div>
  );
}
