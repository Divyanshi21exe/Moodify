import React, { forwardRef, useImperativeHandle } from 'react';
import { useSwipe } from '../hooks/useSwipe.js';

/**
 * Left-column vinyl artwork stage:
 * - Square artwork (420px desktop) is the Pointer Events drag target.
 * - Behind it sits a 340px vinyl disc that slides out & spins when playing,
 *   and slides back behind the artwork & stops when paused.
 * - Shows subtle mono KEEP / PASS drag feedback tied to drag distance.
 */
export const CardStack = forwardRef(function CardStack(
  { currentCard, isPlaying, undoDirection, onSwipeComplete },
  ref
) {
  const {
    cardStyle,
    likeOpacity,
    nopeOpacity,
    leavingDirection,
    triggerSwipe,
    bindPointerEvents,
  } = useSwipe({
    cardKey: currentCard?.id,
    onSwipeComplete: (direction) => {
      onSwipeComplete(currentCard, direction === 'right');
    },
    disabled: !currentCard,
  });

  useImperativeHandle(
    ref,
    () => ({
      swipeLeft: () => triggerSwipe('left'),
      swipeRight: () => triggerSwipe('right'),
    }),
    [triggerSwipe]
  );

  if (!currentCard) return null;

  const undoClass =
    undoDirection === 'left'
      ? 'card-undo-left'
      : undoDirection === 'right'
      ? 'card-undo-right'
      : '';

  const showVinylOut = isPlaying && !leavingDirection;

  return (
    <div className="sleeve-stage">
      {likeOpacity > 0.05 && (
        <span
          className="drag-cue drag-cue--keep"
          style={{ opacity: likeOpacity }}
          aria-hidden="true"
        >
          KEEP
        </span>
      )}
      {nopeOpacity > 0.05 && (
        <span
          className="drag-cue drag-cue--pass"
          style={{ opacity: nopeOpacity }}
          aria-hidden="true"
        >
          PASS
        </span>
      )}

      {/* Vinyl record behind the artwork */}
      <div
        className={`vinyl-disc ${showVinylOut ? 'vinyl-disc--playing' : ''}`}
        aria-hidden="true"
      >
        <div className="vinyl-disc__spin">
          <div className="vinyl-disc__label">
            <img src={currentCard.artworkUrl} alt="" draggable="false" />
            <span className="vinyl-disc__hole" />
          </div>
        </div>
      </div>

      {/* Square artwork drag target */}
      <div
        key={currentCard.id}
        className={`swipe-artwork ${undoClass}`.trim()}
        style={cardStyle}
        {...bindPointerEvents}
      >
        <img
          src={currentCard.artworkUrl}
          alt={`${currentCard.title} cover art by ${currentCard.artist}`}
          width="420"
          height="420"
          draggable="false"
        />
      </div>
    </div>
  );
});
