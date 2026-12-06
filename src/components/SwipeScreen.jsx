import React, { useCallback, useEffect, useRef } from 'react';
import { CardStack } from './CardStack.jsx';
import { ActionBar } from './ActionBar.jsx';
import { ReasonSheet } from './ReasonSheet.jsx';
import { useKeyboardShortcuts } from '../hooks/useKeyboardShortcuts.js';
import { SESSION_LENGTH } from '../logic/queue.js';

/**
 * Editorial two-column Swipe Screen:
 *   Left:  420px square artwork drag target + sliding/spinning vinyl disc
 *   Right: Genre, Playfair title, uppercase artist, 1px progress line,
 *          controls (Undo / PASS / KEEP / Play-Pause), non-shifting reason chips,
 *          and KEPT 44px square thumbnails.
 */
export function SwipeScreen({
  currentCard,
  ratings,
  canUndo,
  undoDirection,
  recentLikeSong,
  announcement,
  audio,
  onCommitSwipe,
  onUndo,
  onUpdateReasons,
  onDismissReasonSheet,
}) {
  const stackRef = useRef(null);

  const isCurrentTrack = audio.activeTrackId === currentCard?.id;
  const isPlaying = isCurrentTrack && audio.isPlaying;
  const autoplayBlocked = isCurrentTrack && audio.autoplayBlocked;
  const keptSongs = ratings.filter((entry) => entry.liked && entry.song);
  const progressPercent = Math.round((ratings.length / SESSION_LENGTH) * 100);

  // Stop previous clip and attempt autoplay whenever a new active card appears
  useEffect(() => {
    if (!currentCard) return;
    audio.play(currentCard.previewUrl, currentCard.id, { isAutoplay: true });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [currentCard?.id]);

  const handleLikeAction = useCallback(() => {
    audio.markUserInteracted();
    audio.stop();
    stackRef.current?.swipeRight();
  }, [audio]);

  const handleDislikeAction = useCallback(() => {
    audio.markUserInteracted();
    audio.stop();
    stackRef.current?.swipeLeft();
  }, [audio]);

  const handleSwipeComplete = useCallback(
    (song, liked) => {
      audio.stop();
      onCommitSwipe(song, liked);
    },
    [audio, onCommitSwipe]
  );

  const handleUndoAction = useCallback(() => {
    if (!canUndo) return;
    audio.stop();
    onUndo();
  }, [audio, canUndo, onUndo]);

  const handleTogglePlay = useCallback(() => {
    if (!currentCard) return;
    audio.toggle(currentCard.previewUrl, currentCard.id);
  }, [audio, currentCard]);

  useKeyboardShortcuts({
    enabled: Boolean(currentCard),
    onLike: handleLikeAction,
    onDislike: handleDislikeAction,
    onTogglePlay: handleTogglePlay,
    onUndo: handleUndoAction,
  });

  if (!currentCard) return null;

  return (
    <section className="swipe-editorial screen-enter" aria-label="Music discovery swipe test">
      <div className="swipe-left">
        <CardStack
          ref={stackRef}
          currentCard={currentCard}
          isPlaying={isPlaying}
          undoDirection={undoDirection}
          onSwipeComplete={handleSwipeComplete}
        />
      </div>

      <div className="swipe-right">
        <p className="song-genre-label">{currentCard.genre}</p>
        <h1 className="song-display-title">{currentCard.title}</h1>
        <p className="song-artist-label">{currentCard.artist}</p>

        <div
          className="editorial-progress"
          role="progressbar"
          aria-label="Session progress"
          aria-valuenow={ratings.length}
          aria-valuemin={0}
          aria-valuemax={SESSION_LENGTH}
        >
          <div className="editorial-progress__fill" style={{ width: `${progressPercent}%` }} />
        </div>

        <ActionBar
          canUndo={canUndo}
          disabled={!currentCard}
          isPlaying={isPlaying}
          autoplayBlocked={autoplayBlocked}
          onUndo={handleUndoAction}
          onDislike={handleDislikeAction}
          onLike={handleLikeAction}
          onTogglePlay={handleTogglePlay}
        />

        <div className="reason-slot">
          {recentLikeSong && (
            <ReasonSheet
              likedSong={recentLikeSong}
              onUpdateReasons={onUpdateReasons}
              onDismiss={onDismissReasonSheet}
            />
          )}
        </div>

        <div className="kept-section">
          <span className="kept-label">Kept ({keptSongs.length})</span>
          <div className="kept-strip" aria-label="Kept songs">
            {keptSongs.length > 0 ? (
              keptSongs.map((entry) => (
                <div key={entry.song.id} className="kept-thumb" title={entry.song.title}>
                  <img
                    src={entry.song.artworkUrl}
                    alt={`${entry.song.title} thumbnail`}
                    width="44"
                    height="44"
                  />
                </div>
              ))
            ) : (
              <span className="kept-empty">None kept yet</span>
            )}
          </div>
        </div>
      </div>

      <div className="sr-only" aria-live="polite" aria-atomic="true">
        {announcement}
      </div>
    </section>
  );
}
