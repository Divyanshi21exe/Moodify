import { useCallback, useEffect, useRef, useState } from 'react';

/**
 * Custom hook wrapping ONE shared HTMLAudioElement for 30-second song previews.
 * Handles autoplay blocks, rapid track switching, window blur / tab hide, and cleanup.
 */
export function useAudioPreview() {
  const audioRef = useRef(null);
  const activeUrlRef = useRef('');
  const activeIdRef = useRef(null);
  const hasUserInteractedRef = useRef(false);

  const [state, setState] = useState({
    activeTrackId: null,
    isPlaying: false,
    progress: 0,
    currentTime: 0,
    duration: 30,
    autoplayBlocked: false,
    error: false,
  });

  // Lazily create a single shared Audio element
  const getAudio = useCallback(() => {
    if (!audioRef.current) {
      const audio = new Audio();
      audio.preload = 'auto';
      audioRef.current = audio;
    }
    return audioRef.current;
  }, []);

  const stop = useCallback(() => {
    const audio = audioRef.current;
    if (audio) {
      audio.pause();
      audio.currentTime = 0;
    }
    activeUrlRef.current = '';
    activeIdRef.current = null;
    setState({
      activeTrackId: null,
      isPlaying: false,
      progress: 0,
      currentTime: 0,
      duration: 30,
      autoplayBlocked: false,
      error: false,
    });
  }, []);

  const pause = useCallback(() => {
    const audio = audioRef.current;
    if (audio) {
      audio.pause();
    }
    setState((prev) => ({ ...prev, isPlaying: false }));
  }, []);

  const play = useCallback(
    async (previewUrl, trackId, { isAutoplay = false } = {}) => {
      if (!previewUrl) return;
      if (!isAutoplay) {
        hasUserInteractedRef.current = true;
      }

      const audio = getAudio();
      const isSameTrack =
        activeIdRef.current === trackId && activeUrlRef.current === previewUrl;

      if (!isSameTrack) {
        audio.pause();
        audio.src = previewUrl;
        audio.currentTime = 0;
        activeUrlRef.current = previewUrl;
        activeIdRef.current = trackId;
        setState({
          activeTrackId: trackId,
          isPlaying: false,
          progress: 0,
          currentTime: 0,
          duration: 30,
          autoplayBlocked: false,
          error: false,
        });
      }

      try {
        await audio.play();
        if (activeIdRef.current === trackId) {
          setState((prev) => ({
            ...prev,
            activeTrackId: trackId,
            isPlaying: true,
            autoplayBlocked: false,
            error: false,
          }));
        }
      } catch (err) {
        // Browser blocked autoplay before user gesture, or play was interrupted by a rapid swipe
        if (err?.name === 'AbortError') return;
        if (activeIdRef.current === trackId) {
          setState((prev) => ({
            ...prev,
            activeTrackId: trackId,
            isPlaying: false,
            autoplayBlocked: err?.name === 'NotAllowedError',
            error: err?.name !== 'NotAllowedError',
          }));
        }
      }
    },
    [getAudio]
  );

  const toggle = useCallback(
    (previewUrl, trackId) => {
      hasUserInteractedRef.current = true;
      if (state.activeTrackId === trackId && state.isPlaying) {
        pause();
      } else {
        play(previewUrl, trackId, { isAutoplay: false });
      }
    },
    [pause, play, state.activeTrackId, state.isPlaying]
  );

  const markUserInteracted = useCallback(() => {
    hasUserInteractedRef.current = true;
  }, []);

  // Wire HTMLAudioElement events + pause on tab hidden / window blur
  useEffect(() => {
    const audio = getAudio();

    const handleTimeUpdate = () => {
      const duration = Number.isFinite(audio.duration) && audio.duration > 0 ? audio.duration : 30;
      const currentTime = audio.currentTime || 0;
      setState((prev) => ({
        ...prev,
        currentTime,
        duration,
        progress: Math.min(1, currentTime / duration),
      }));
    };

    const handleEnded = () => {
      setState((prev) => ({
        ...prev,
        isPlaying: false,
        progress: 1,
      }));
    };

    const handleError = () => {
      if (!activeUrlRef.current) return;
      setState((prev) => ({
        ...prev,
        isPlaying: false,
        error: true,
      }));
    };

    const handleVisibilityOrBlur = () => {
      if (document.hidden || !document.hasFocus()) {
        if (!audio.paused) {
          audio.pause();
          setState((prev) => ({ ...prev, isPlaying: false }));
        }
      }
    };

    audio.addEventListener('timeupdate', handleTimeUpdate);
    audio.addEventListener('ended', handleEnded);
    audio.addEventListener('error', handleError);
    document.addEventListener('visibilitychange', handleVisibilityOrBlur);
    window.addEventListener('blur', handleVisibilityOrBlur);

    return () => {
      audio.removeEventListener('timeupdate', handleTimeUpdate);
      audio.removeEventListener('ended', handleEnded);
      audio.removeEventListener('error', handleError);
      document.removeEventListener('visibilitychange', handleVisibilityOrBlur);
      window.removeEventListener('blur', handleVisibilityOrBlur);
      audio.pause();
      audio.src = '';
    };
  }, [getAudio]);

  return {
    ...state,
    hasUserInteractedRef,
    markUserInteracted,
    play,
    pause,
    stop,
    toggle,
  };
}
