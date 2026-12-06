import React from 'react';

/**
 * Editorial Welcome Screen:
 *   - 3-line Playfair headline ("Swipe." / italic accent "Discover." / "Listen.")
 *   - Mono subline ("15 records. 30 seconds each. Your taste, decoded.")
 *   - Outlined pill "Start" button
 *   - Faint 340px spinning vinyl partly off the right edge
 */
export function Welcome({ onStart }) {
  return (
    <section className="welcome-editorial screen-enter" aria-label="Welcome to Moodify">
      <h1 className="welcome-headline">
        <span className="welcome-headline__line">Swipe.</span>
        <span className="welcome-headline__line welcome-headline__italic">Discover.</span>
        <span className="welcome-headline__line">Listen.</span>
      </h1>

      <p className="welcome-subline">
        15 records. 30 seconds each. Your taste, decoded.
      </p>

      <button
        type="button"
        className="welcome-start-btn"
        onClick={onStart}
        aria-label="Start the 15-song music discovery test"
      >
        Start
      </button>

      <div className="welcome-vinyl" aria-hidden="true">
        <div className="welcome-vinyl__disc">
          <div className="welcome-vinyl__label">
            <span className="welcome-vinyl__hole" />
          </div>
        </div>
      </div>
    </section>
  );
}
