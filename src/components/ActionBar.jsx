import React from 'react';

/**
 * Editorial swipe controls: Undo text, 68px PASS circle, 84px KEEP circle, Pause/Play text.
 */
export function ActionBar({
  canUndo,
  disabled,
  isPlaying,
  autoplayBlocked,
  onUndo,
  onDislike,
  onLike,
  onTogglePlay,
}) {
  const playLabel = isPlaying ? 'Pause' : autoplayBlocked ? 'Tap to play' : 'Play';

  return (
    <div className="editorial-controls" role="group" aria-label="Swipe controls">
      <button
        type="button"
        className="control-text-btn control-text-btn--muted-disabled"
        onClick={onUndo}
        disabled={!canUndo || disabled}
        aria-label="Undo last swipe (Backspace or Z)"
      >
        Undo
      </button>

      <button
        type="button"
        className="control-circle control-circle--pass"
        onClick={onDislike}
        disabled={disabled}
        aria-label="Pass song (Left Arrow)"
      >
        <svg
          width="22"
          height="22"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.6"
          strokeLinecap="round"
          aria-hidden="true"
        >
          <path d="M18 6 6 18" />
          <path d="m6 6 12 12" />
        </svg>
      </button>

      <button
        type="button"
        className="control-circle control-circle--keep"
        onClick={onLike}
        disabled={disabled}
        aria-label="Keep song (Right Arrow)"
      >
        <svg width="26" height="26" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
          <path d="M12 21.35l-1.45-1.32C5.4 15.36 2 12.28 2 8.5 2 5.42 4.42 3 7.5 3c1.74 0 3.41.81 4.5 2.09C13.09 3.81 14.76 3 16.5 3 19.58 3 22 5.42 22 8.5c0 3.78-3.4 6.86-8.55 11.54L12 21.35z" />
        </svg>
      </button>

      <button
        type="button"
        className="control-text-btn"
        onClick={onTogglePlay}
        disabled={disabled}
        aria-label={isPlaying ? 'Pause preview (Space)' : 'Play preview (Space)'}
      >
        {playLabel}
      </button>
    </div>
  );
}
