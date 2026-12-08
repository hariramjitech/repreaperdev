import { useState, useEffect, useRef, useCallback } from 'react';

export function useRestTimer() {
  const [restRemaining, setRestRemaining] = useState(0);
  const [totalRest, setTotalRest] = useState(0);
  const [isRestActive, setIsRestActive] = useState(false);
  const [isPaused, setIsPaused] = useState(false);

  const audioContextRef = useRef(null);
  const restRemainingRef = useRef(0);

  // Initialize AudioContext lazily after user interaction
  const getAudioContext = useCallback(() => {
    if (typeof window === 'undefined') return null;
    try {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return null;
      if (!audioContextRef.current) {
        audioContextRef.current = new AudioCtx();
      }
      if (audioContextRef.current.state === 'suspended') {
        audioContextRef.current.resume().catch(() => {});
      }
      return audioContextRef.current;
    } catch {
      return null;
    }
  }, []);

  // Play discrete surgical completion chime (880Hz -> 1174Hz sine tones)
  const playRestCompleteTone = useCallback(() => {
    try {
      const ctx = getAudioContext();
      if (!ctx) return;

      const now = ctx.currentTime;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();

      osc.type = 'sine';
      osc.frequency.setValueAtTime(880, now); // A5
      osc.frequency.setValueAtTime(1174.66, now + 0.12); // D6

      gain.gain.setValueAtTime(0, now);
      gain.gain.linearRampToValueAtTime(0.18, now + 0.03);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.5);

      osc.connect(gain);
      gain.connect(ctx.destination);

      osc.start(now);
      osc.stop(now + 0.5);
    } catch (err) {
      console.warn('Audio chime playback warning:', err);
    }
  }, [getAudioContext]);

  // Trigger haptic vibration pulse if supported
  const triggerHaptic = useCallback(() => {
    if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
      try {
        navigator.vibrate([100, 50, 100]);
      } catch {
        // Ignore haptic failures
      }
    }
  }, []);

  const startRest = useCallback((seconds = 90) => {
    const sec = Math.max(5, Number(seconds) || 90);
    // Warm up audio context on user action
    getAudioContext();
    restRemainingRef.current = sec;
    setTotalRest(sec);
    setRestRemaining(sec);
    setIsRestActive(true);
    setIsPaused(false);
  }, [getAudioContext]);

  const pauseRest = useCallback(() => {
    setIsPaused(true);
  }, []);

  const resumeRest = useCallback(() => {
    setIsPaused(false);
  }, []);

  const skipRest = useCallback(() => {
    restRemainingRef.current = 0;
    setIsRestActive(false);
    setRestRemaining(0);
    setIsPaused(false);
  }, []);

  const addRest = useCallback((seconds = 30) => {
    restRemainingRef.current += seconds;
    setRestRemaining((prev) => prev + seconds);
    setTotalRest((prev) => prev + seconds);
    if (!isRestActive) {
      setIsRestActive(true);
      setIsPaused(false);
    }
  }, [isRestActive]);

  // Countdown timer effect (only depends on active/paused state, not restRemaining)
  useEffect(() => {
    if (!isRestActive || isPaused) return;

    const timer = setInterval(() => {
      const next = Math.max(0, restRemainingRef.current - 1);
      restRemainingRef.current = next;
      setRestRemaining(next);
      if (next <= 0) {
        clearInterval(timer);
        setIsRestActive(false);
        playRestCompleteTone();
        triggerHaptic();
      }
    }, 1000);

    return () => clearInterval(timer);
  }, [isRestActive, isPaused, playRestCompleteTone, triggerHaptic]);

  useEffect(() => {
    return () => {
      if (audioContextRef.current && typeof audioContextRef.current.close === 'function') {
        audioContextRef.current.close().catch(() => {});
        audioContextRef.current = null;
      }
    };
  }, []);

  return {
    restRemaining,
    totalRest,
    isRestActive,
    isPaused,
    startRest,
    pauseRest,
    resumeRest,
    skipRest,
    addRest,
  };
}
