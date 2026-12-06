import React, { useEffect, useState } from 'react';

export const REASON_OPTIONS = ['Vocals', 'Beat', 'Mood', 'Lyrics', 'Artist', 'Melody'];

/**
 * Slim row of six outlined text chips appearing under controls for 3 seconds after KEEP.
 * Sits inside a reserved-height container so there is zero layout shift.
 */
export function ReasonSheet({ likedSong, onUpdateReasons, onDismiss }) {
  const [selected, setSelected] = useState([]);

  useEffect(() => {
    setSelected([]);
  }, [likedSong?.id]);

  useEffect(() => {
    if (!likedSong) return undefined;
    const timer = setTimeout(() => {
      onDismiss();
    }, 3000);
    return () => clearTimeout(timer);
  }, [likedSong, selected, onDismiss]);

  if (!likedSong) return null;

  const toggleChip = (reason) => {
    const next = selected.includes(reason)
      ? selected.filter((item) => item !== reason)
      : [...selected, reason];
    setSelected(next);
    onUpdateReasons(likedSong.id, next);
  };

  return (
    <div
      className="reason-row reason-row-enter"
      role="region"
      aria-label={`Why did you keep ${likedSong.title}?`}
    >
      {REASON_OPTIONS.map((reason) => {
        const isSelected = selected.includes(reason);
        return (
          <button
            key={reason}
            type="button"
            className={`reason-chip ${isSelected ? 'reason-chip--selected' : ''}`}
            aria-pressed={isSelected}
            onClick={() => toggleChip(reason)}
          >
            {reason}
          </button>
        );
      })}
    </div>
  );
}
