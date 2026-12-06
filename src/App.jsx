import React, { useCallback, useEffect, useMemo, useReducer, useRef, useState } from 'react';
import { CATALOGUE } from './data/catalogue.js';
import { loadCatalogueProgressively } from './services/itunes.js';
import { getActiveAndNextCards, SESSION_LENGTH } from './logic/queue.js';
import { buildTasteProfile } from './logic/tasteProfile.js';
import { getGenreAccent } from './logic/displayHelpers.js';
import { useAudioPreview } from './hooks/useAudioPreview.js';
import { Welcome } from './components/Welcome.jsx';
import { SwipeScreen } from './components/SwipeScreen.jsx';
import { Results } from './components/Results.jsx';
import { Loader } from './components/Loader.jsx';
import { ErrorState } from './components/ErrorState.jsx';

const initialSessionState = {
  phase: 'welcome', // 'welcome' | 'swiping' | 'results'
  ratings: [],
  history: [], // Stack of { cardId, direction } for multi-step undo
  pinnedCurrentId: null,
  undoDirection: null,
  recentLikeSong: null,
  announcement: '',
};

function sessionReducer(state, action) {
  switch (action.type) {
    case 'START_TEST':
      return {
        ...initialSessionState,
        phase: 'swiping',
        announcement: 'Discovery test started. Song 1 of 15.',
      };

    case 'COMMIT_SWIPE': {
      const { song, liked, totalAvailable, isBackgroundLoading } = action;
      const nextRatings = [...state.ratings, { song, liked, reasons: [] }];
      const nextHistory = [
        ...state.history,
        { cardId: song.id, direction: liked ? 'right' : 'left' },
      ];
      // Never end early while background loading is still resolving remaining songs
      const reachedEnd =
        nextRatings.length >= SESSION_LENGTH ||
        (!isBackgroundLoading && nextRatings.length >= totalAvailable);

      return {
        ...state,
        phase: reachedEnd ? 'results' : 'swiping',
        ratings: nextRatings,
        history: nextHistory,
        pinnedCurrentId: null,
        undoDirection: null,
        recentLikeSong: !reachedEnd && liked ? song : null,
        announcement: reachedEnd
          ? 'Taste test complete. Showing your music profile and recommendations.'
          : `${liked ? 'Liked' : 'Disliked'} ${song.title}. Song ${
              nextRatings.length + 1
            } of ${SESSION_LENGTH}.`,
      };
    }

    case 'UNDO_SWIPE': {
      if (state.history.length === 0) return state;
      const lastAction = state.history[state.history.length - 1];
      const nextHistory = state.history.slice(0, -1);
      const nextRatings = state.ratings.slice(0, -1);

      return {
        ...state,
        phase: 'swiping',
        ratings: nextRatings,
        history: nextHistory,
        pinnedCurrentId: lastAction.cardId,
        undoDirection: lastAction.direction,
        recentLikeSong: null,
        announcement: `Undid swipe. Back to Song ${nextRatings.length + 1} of ${SESSION_LENGTH}.`,
      };
    }

    case 'UPDATE_REASONS': {
      const { songId, reasons } = action;
      const nextRatings = state.ratings.map((entry) =>
        entry.song.id === songId ? { ...entry, reasons } : entry
      );
      return { ...state, ratings: nextRatings };
    }

    case 'DISMISS_REASON_SHEET':
      return { ...state, recentLikeSong: null };

    case 'RESTART':
      return {
        ...initialSessionState,
        phase: 'swiping',
        announcement: 'Restarted discovery test. Song 1 of 15.',
      };

    default:
      return state;
  }
}

export function App() {
  const [session, dispatch] = useReducer(sessionReducer, initialSessionState);
  const [playableSongs, setPlayableSongs] = useState([]);
  const [isInitialLoading, setIsInitialLoading] = useState(true);
  const [isBackgroundLoading, setIsBackgroundLoading] = useState(true);
  const [loadError, setLoadError] = useState(false);
  const [retryToken, setRetryToken] = useState(0);
  const [theme, setTheme] = useState('burgundy'); // 'burgundy' | 'midnight'

  const audio = useAudioPreview();
  const abortRef = useRef(null);

  // Sync theme attribute on <html>
  useEffect(() => {
    if (theme === 'midnight') {
      document.documentElement.setAttribute('data-theme', 'midnight');
    } else {
      document.documentElement.removeAttribute('data-theme');
    }
  }, [theme]);

  // Fetch initial 5 songs immediately and prefetch remaining tracks in the background
  useEffect(() => {
    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;

    setIsInitialLoading(true);
    setIsBackgroundLoading(true);
    setLoadError(false);
    setPlayableSongs([]);

    loadCatalogueProgressively(CATALOGUE, {
      signal: controller.signal,
      onBatchResolved: (batch) => {
        const validBatch = batch.filter((s) => Boolean(s?.artworkUrl && s?.previewUrl));
        if (validBatch.length === 0) return;

        setPlayableSongs((prev) => {
          const existingIds = new Set(prev.map((s) => s.id));
          const uniqueNew = validBatch.filter((s) => !existingIds.has(s.id));
          return uniqueNew.length > 0 ? [...prev, ...uniqueNew] : prev;
        });
        setIsInitialLoading(false);
      },
      onPrefetchComplete: () => {
        setIsBackgroundLoading(false);
      },
    })
      .then(({ initialCount, hadNetworkError }) => {
        if (controller.signal.aborted) return;
        setIsInitialLoading(false);
        if (initialCount === 0 && hadNetworkError) {
          setIsBackgroundLoading(false);
          setLoadError(true);
        }
      })
      .catch((err) => {
        if (err?.name === 'AbortError') return;
        setIsInitialLoading(false);
        setIsBackgroundLoading(false);
        setLoadError(true);
      });

    return () => controller.abort();
  }, [retryToken]);

  // Compute active card using the adaptive queue
  const { currentCard } = useMemo(
    () => getActiveAndNextCards(playableSongs, session.ratings, session.pinnedCurrentId),
    [playableSongs, session.ratings, session.pinnedCurrentId]
  );

  // Derive per-genre accent colour for current song or top results genre
  const activeAccent = useMemo(() => {
    if (session.phase === 'swiping' && currentCard) {
      return getGenreAccent(currentCard.genre);
    }
    if (session.phase === 'results') {
      const profile = buildTasteProfile(session.ratings);
      return getGenreAccent(profile.topGenres?.[0]?.genre || 'Pop');
    }
    return getGenreAccent('Pop');
  }, [currentCard, session.phase, session.ratings]);

  useEffect(() => {
    document.documentElement.style.setProperty('--accent', activeAccent);
  }, [activeAccent]);

  // Stop audio whenever the screen phase changes
  useEffect(() => {
    audio.stop();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [session.phase]);

  const handleStartTest = useCallback(() => {
    audio.markUserInteracted();
    dispatch({ type: 'START_TEST' });
  }, [audio]);

  const handleCommitSwipe = useCallback(
    (song, liked) => {
      dispatch({
        type: 'COMMIT_SWIPE',
        song,
        liked,
        totalAvailable: playableSongs.length,
        isBackgroundLoading,
      });
    },
    [isBackgroundLoading, playableSongs.length]
  );

  const handleUndo = useCallback(() => {
    dispatch({ type: 'UNDO_SWIPE' });
  }, []);

  const handleUpdateReasons = useCallback((songId, reasons) => {
    dispatch({ type: 'UPDATE_REASONS', songId, reasons });
  }, []);

  const handleDismissReasonSheet = useCallback(() => {
    dispatch({ type: 'DISMISS_REASON_SHEET' });
  }, []);

  const handleRestart = useCallback(() => {
    audio.stop();
    audio.markUserInteracted();
    dispatch({ type: 'RESTART' });
  }, [audio]);

  const toggleTheme = useCallback(() => {
    setTheme((prev) => (prev === 'burgundy' ? 'midnight' : 'burgundy'));
  }, []);

  const isShowingLoader =
    session.phase === 'swiping' &&
    ((isInitialLoading && playableSongs.length === 0) ||
      (!currentCard && isBackgroundLoading && !loadError));

  const currentStep = Math.min(session.ratings.length + 1, SESSION_LENGTH);
  const keptCount = session.ratings.filter((r) => r.liked).length;

  return (
    <div className="app-shell">
      <header className="top-bar">
        <span className="wordmark">Moodify</span>

        <div className="top-bar__right">
          {session.phase === 'swiping' && (
            <span className="mono-label">
              {String(currentStep).padStart(2, '0')} / {SESSION_LENGTH}
            </span>
          )}
          {session.phase === 'results' && (
            <span className="mono-label">
              YOUR TASTE - {session.ratings.length} SPUN - {keptCount} KEPT
            </span>
          )}
          <button
            type="button"
            className="theme-switch"
            onClick={toggleTheme}
            aria-label={`Switch colour theme (current: ${theme})`}
          >
            {theme === 'burgundy' ? 'Burgundy' : 'Midnight'}
          </button>
        </div>
      </header>

      {isShowingLoader && (
        <div className="loader-line" aria-hidden="true">
          <div className="loader-line__sweep" />
        </div>
      )}

      <main className="main-stage">
        {session.phase === 'welcome' && <Welcome onStart={handleStartTest} />}

        {isShowingLoader && <Loader message="Loading the crate" />}

        {session.phase === 'swiping' && loadError && playableSongs.length === 0 && (
          <ErrorState onRetry={() => setRetryToken((t) => t + 1)} />
        )}

        {session.phase === 'swiping' &&
          !isInitialLoading &&
          !isBackgroundLoading &&
          !loadError &&
          !currentCard && (
            <ErrorState
              message="No playable previews resolved from Apple iTunes."
              onRetry={() => setRetryToken((t) => t + 1)}
            />
          )}

        {session.phase === 'swiping' && currentCard && (
          <SwipeScreen
            currentCard={currentCard}
            ratings={session.ratings}
            canUndo={session.history.length > 0}
            undoDirection={session.undoDirection}
            recentLikeSong={session.recentLikeSong}
            announcement={session.announcement}
            audio={audio}
            onCommitSwipe={handleCommitSwipe}
            onUndo={handleUndo}
            onUpdateReasons={handleUpdateReasons}
            onDismissReasonSheet={handleDismissReasonSheet}
          />
        )}

        {session.phase === 'results' && (
          <Results
            playableSongs={playableSongs}
            ratings={session.ratings}
            audio={audio}
            onRestart={handleRestart}
          />
        )}
      </main>

      <footer className="editorial-footer">
        Previews and artwork courtesy of Apple iTunes. For educational use.
      </footer>
    </div>
  );
}

export default App;
