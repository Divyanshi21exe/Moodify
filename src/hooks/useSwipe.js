import { useCallback, useEffect, useRef, useState } from 'react';

const DISTANCE_THRESHOLD = 110; // px needed for a deliberate swipe
const VELOCITY_THRESHOLD = 0.45; // px/ms flick velocity threshold
const MIN_FLICK_DISTANCE = 45; // minimum px even on a fast flick
const FLY_OUT_DURATION_MS = 260;

/**
 * Custom Pointer-Events swipe gesture hook (no external swipe library).
 * Computes real-time drag offset, tilt rotation, LIKE/NOPE stamp opacity,
 * spring-back on short drags, and spring-like fly-off on commit.
 */
export function useSwipe({ cardKey, onSwipeComplete, disabled = false }) {
  const [offset, setOffset] = useState({ x: 0, y: 0 });
  const [isDragging, setIsDragging] = useState(false);
  const [leavingDirection, setLeavingDirection] = useState(null); // 'left' | 'right' | null

  const startRef = useRef({ x: 0, y: 0, time: 0, pointerId: null });
  const isLockedRef = useRef(false);
  const timerRef = useRef(null);

  const prefersReducedMotion =
    typeof window !== 'undefined' &&
    window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

  // Reset gesture state whenever the active card changes
  useEffect(() => {
    clearTimeout(timerRef.current);
    isLockedRef.current = false;
    setIsDragging(false);
    setLeavingDirection(null);
    setOffset({ x: 0, y: 0 });
  }, [cardKey]);

  useEffect(() => {
    return () => clearTimeout(timerRef.current);
  }, []);

  const commitSwipe = useCallback(
    (direction) => {
      if (isLockedRef.current || disabled) return;
      isLockedRef.current = true;
      setIsDragging(false);
      setLeavingDirection(direction);

      const flyX = direction === 'right' ? 520 : -520;
      setOffset({ x: flyX, y: 28 });

      const delay = prefersReducedMotion ? 40 : FLY_OUT_DURATION_MS;
      timerRef.current = setTimeout(() => {
        onSwipeComplete(direction);
      }, delay);
    },
    [disabled, onSwipeComplete, prefersReducedMotion]
  );

  const onPointerDown = useCallback(
    (e) => {
      if (disabled || isLockedRef.current) return;
      // Do not hijack clicks on buttons inside the card (e.g. Play/Pause)
      if (e.target.closest('button')) return;
      if (e.button !== undefined && e.button !== 0 && e.pointerType === 'mouse') return;

      e.currentTarget.setPointerCapture?.(e.pointerId);
      startRef.current = {
        x: e.clientX,
        y: e.clientY,
        time: performance.now(),
        pointerId: e.pointerId,
      };
      setIsDragging(true);
    },
    [disabled]
  );

  const onPointerMove = useCallback(
    (e) => {
      if (!isDragging || isLockedRef.current) return;
      const dx = e.clientX - startRef.current.x;
      const dy = (e.clientY - startRef.current.y) * 0.35;
      setOffset({ x: dx, y: dy });
    },
    [isDragging]
  );

  const finishDrag = useCallback(
    (e) => {
      if (!isDragging || isLockedRef.current) return;
      setIsDragging(false);

      const dx = e.clientX - startRef.current.x;
      const elapsed = Math.max(16, performance.now() - startRef.current.time);
      const velocity = dx / elapsed;

      const passedDistance = Math.abs(dx) >= DISTANCE_THRESHOLD;
      const passedVelocity =
        Math.abs(velocity) >= VELOCITY_THRESHOLD && Math.abs(dx) >= MIN_FLICK_DISTANCE;

      if (passedDistance || passedVelocity) {
        commitSwipe(dx >= 0 ? 'right' : 'left');
      } else {
        // Spring back to center
        setOffset({ x: 0, y: 0 });
      }
    },
    [commitSwipe, isDragging]
  );

  // Compute rotation & stamp opacities proportionally to drag distance
  const rotation = prefersReducedMotion ? 0 : Math.max(-16, Math.min(16, offset.x * 0.055));
  const dragProgress = Math.min(1, Math.abs(offset.x) / DISTANCE_THRESHOLD);
  const likeOpacity = offset.x > 12 ? dragProgress : 0;
  const nopeOpacity = offset.x < -12 ? dragProgress : 0;

  const cardStyle = {
    transform: `translate3d(${offset.x}px, ${offset.y}px, 0) rotate(${rotation}deg)`,
    opacity: leavingDirection ? 0 : 1,
    transition: isDragging
      ? 'none'
      : leavingDirection
      ? `transform ${FLY_OUT_DURATION_MS}ms cubic-bezier(0.22, 1, 0.36, 1), opacity ${FLY_OUT_DURATION_MS}ms ease`
      : 'transform 0.32s cubic-bezier(0.34, 1.56, 0.64, 1)',
  };

  return {
    cardStyle,
    likeOpacity,
    nopeOpacity,
    isDragging,
    leavingDirection,
    triggerSwipe: commitSwipe,
    bindPointerEvents: {
      onPointerDown,
      onPointerMove,
      onPointerUp: finishDrag,
      onPointerCancel: finishDrag,
    },
  };
}
