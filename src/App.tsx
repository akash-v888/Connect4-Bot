import { useEffect, useRef } from 'react';
import { GameProvider } from './state/GameContext';
import { Board } from './components/Board';
import { EvalBar } from './components/EvalBar';
import { BestMovesPanel } from './components/BestMovesPanel';
import { MoveHistory } from './components/MoveHistory';
import { GameControls } from './components/GameControls';
import { PlayerCard } from './components/PlayerCard';
import { GameOverScreen } from './components/GameOverScreen';
import { useAnalysis } from './hooks/useAnalysis';
import { useBotMove } from './hooks/useBotMove';
import { useGame } from './hooks/useGame';
import { useRatings } from './hooks/useRatings';

const DIFFICULTY_LABELS: Record<number, string> = { 2: 'Easy', 4: 'Medium', 6: 'Hard', 8: 'Expert' };

function GameApp() {
  useAnalysis();
  useBotMove();
  const { state, dispatch, isReviewing } = useGame();
  const { ratings, setName, applyResult, delta } = useRatings();

  const applyResultRef = useRef(applyResult);
  useEffect(() => { applyResultRef.current = applyResult; });
  const lastRatedRef = useRef('');

  useEffect(() => {
    if (state.phase !== 'game_over' || state.winner === null) return;
    if (state.mode !== 'hvh') return;
    const gameId = state.moves.map(m => m.column).join(',');
    if (!gameId || gameId === lastRatedRef.current) return;
    lastRatedRef.current = gameId;
    applyResultRef.current(state.winner);
  }, [state.phase, state.winner, state.mode, state.moves]);

  // Keyboard shortcuts for review navigation
  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;
      if (!isReviewing) return;
      if (e.key === 'ArrowLeft') dispatch({ type: 'REVIEW_PREV' });
      else if (e.key === 'ArrowRight') dispatch({ type: 'REVIEW_NEXT' });
      else if (e.key === 'Home') { e.preventDefault(); dispatch({ type: 'REVIEW_FIRST' }); }
      else if (e.key === 'End') { e.preventDefault(); dispatch({ type: 'REVIEW_LAST' }); }
    };
    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  }, [isReviewing, dispatch]);

  const pName = (p: 1 | 2) => ratings[`p${p}` as 'p1' | 'p2'].name;
  const diffLabel = DIFFICULTY_LABELS[state.difficulty] ?? 'Medium';

  const statusText = (): string => {
    if (isReviewing) return `Review — Move ${state.reviewIndex ?? 0} / ${state.savedGame?.moves.length ?? 0}`;
    if (state.phase === 'game_over') {
      if (state.winner === 'draw') return 'Draw!';
      return `${state.winner === 1 ? pName(1) : pName(2)} wins!`;
    }
    if (state.phase === 'bot_thinking') return 'Bot is thinking…';
    if (state.mode === 'hvb' && state.currentPlayer === state.botPlayer) return 'Bot is thinking…';
    return `${pName(state.currentPlayer)}'s turn`;
  };

  const showEval = state.analysisEnabled;
  const evalLoading = !state.analysis && state.phase !== 'game_over' && showEval;
  const statusPlayer = state.phase === 'game_over' && typeof state.winner === 'number' ? state.winner : state.currentPlayer;
  const showGameOver = state.phase === 'game_over' && state.winner !== null && !isReviewing;

  const botIsThinking = state.mode === 'hvb' && (
    state.phase === 'bot_thinking' ||
    (state.phase === 'playing' && state.currentPlayer === state.botPlayer)
  );

  return (
    <div className="app">
      <header className="app-header">
        <div className="header-title">Connect 4 <span className="header-accent">Analysis</span></div>
        <div className={`status-pill phase-${state.phase}${isReviewing ? ' reviewing' : ''}`}>
          <span className={`status-dot p${statusPlayer}`} />
          {statusText()}
        </div>
      </header>

      <main className="app-main">
        <section className="board-section">
          {showGameOver && (
            <GameOverScreen
              winner={state.winner as 1 | 2 | 'draw'}
              p1={{ name: ratings.p1.name, rating: ratings.p1.rating, delta: delta?.p1 ?? null }}
              p2={{ name: ratings.p2.name, rating: ratings.p2.rating, delta: delta?.p2 ?? null }}
              mode={state.mode}
              onNewGame={() => dispatch({ type: 'NEW_GAME' })}
              onReview={() => dispatch({ type: 'SAVE_AND_REVIEW' })}
            />
          )}
          <PlayerCard
            player={2}
            name={ratings.p2.name}
            rating={ratings.p2.rating}
            gamesPlayed={ratings.p2.gamesPlayed}
            delta={delta?.p2 ?? null}
            isActive={!isReviewing && state.currentPlayer === 2 && state.phase === 'playing'}
            isBot={state.mode === 'hvb' && state.botPlayer === 2}
            isThinking={state.botPlayer === 2 && botIsThinking}
            botLabel={`Bot (${diffLabel})`}
            showRating={state.mode === 'hvh'}
            onNameChange={name => setName(2, name)}
          />

          <div className="board-area">
            {showEval && (
              <EvalBar evaluation={state.analysis?.evaluation ?? 0} isLoading={evalLoading} />
            )}
            <Board />
          </div>

          <PlayerCard
            player={1}
            name={ratings.p1.name}
            rating={ratings.p1.rating}
            gamesPlayed={ratings.p1.gamesPlayed}
            delta={delta?.p1 ?? null}
            isActive={!isReviewing && state.currentPlayer === 1 && state.phase === 'playing'}
            isBot={state.mode === 'hvb' && state.botPlayer === 1}
            isThinking={state.botPlayer === 1 && botIsThinking}
            botLabel={`Bot (${diffLabel})`}
            showRating={state.mode === 'hvh'}
            onNameChange={name => setName(1, name)}
          />
        </section>

        <aside className="right-sidebar">
          <BestMovesPanel />
          <MoveHistory />
          <GameControls />
        </aside>
      </main>
    </div>
  );
}

export default function App() {
  return (
    <GameProvider>
      <GameApp />
    </GameProvider>
  );
}
