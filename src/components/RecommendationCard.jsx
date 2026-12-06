import React from 'react';

/**
 * Editorial recommendation row separated by 1px lines:
 *   76px artwork (with spinning-record overlay when playing),
 *   Playfair 26px title, uppercase Inter 12px artist,
 *   and 230px mono 12px "Because..." reason on the far right.
 */
export function RecommendationCard({ recommendation, isPlaying, onTogglePlay }) {
  const { song, reason } = recommendation;

  return (
    <button
      type="button"
      className="rec-row"
      onClick={onTogglePlay}
      aria-label={
        isPlaying
          ? `Pause preview of ${song.title} by ${song.artist}`
          : `Play preview of ${song.title} by ${song.artist}`
      }
      aria-pressed={isPlaying}
    >
      <div className="rec-row__art">
        <img
          src={song.artworkUrl}
          alt={`${song.title} cover art by ${song.artist}`}
          width="76"
          height="76"
          loading="lazy"
        />
        {isPlaying && (
          <div className="rec-vinyl-overlay" aria-hidden="true">
            <div className="rec-vinyl-overlay__disc">
              <span className="rec-vinyl-overlay__hole" />
            </div>
          </div>
        )}
      </div>

      <div className="rec-row__main">
        <span className="rec-row__title">{song.title}</span>
        <span className="rec-row__artist">{song.artist}</span>
      </div>

      <span className="rec-row__reason">{reason}</span>
    </button>
  );
}
