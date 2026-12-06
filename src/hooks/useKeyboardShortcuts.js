import { useEffect } from 'react';

/**
 * Keyboard shortcuts for the swipe screen:
 *   ArrowLeft      -> Dislike
 *   ArrowRight     -> Like
 *   Space          -> Toggle play/pause
 *   Backspace / Z  -> Undo last swipe
 */
export function useKeyboardShortcuts({
  enabled,
  onLike,
  onDislike,
  onTogglePlay,
  onUndo,
}) {
  useEffect(() => {
    if (!enabled) return undefined;

    const handleKeyDown = (e) => {
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      const tag = e.target?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA') return;

      if (e.key === 'ArrowRight') {
        e.preventDefault();
        onLike();
      } else if (e.key === 'ArrowLeft') {
        e.preventDefault();
        onDislike();
      } else if (e.code === 'Space' || e.key === ' ') {
        // If focus is currently on a button, let native button activation run instead of double-triggering
        if (tag === 'BUTTON') return;
        e.preventDefault();
        onTogglePlay();
      } else if (e.key === 'Backspace' || e.key.toLowerCase() === 'z') {
        e.preventDefault();
        onUndo();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [enabled, onDislike, onLike, onTogglePlay, onUndo]);
}
