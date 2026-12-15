import { useState, useEffect, useRef, useCallback } from 'react';

const REST_TIMER_STORAGE_KEY = 'repreaper_rest_timer_v1';
const REST_DEFAULT_STORAGE_KEY = 'repreaper_rest_default_s';

function readPreferredRestSeconds() {
  if (typeof window === 'undefined' || !window.localStorage) return 90;
  try {
    const raw = Number(window.localStorage.getItem(REST_DEFAULT_STORAGE_KEY));
    return Number.isFinite(raw) && raw >= 15 && raw <= 600 ? raw : 90;
  } catch {
    return 90;
  }
}

function writePreferredRestSeconds(sec) {
  if (typeof window === 'undefined' || !window.localStorage) return;
  try {
    window.localStorage.setItem(REST_DEFAULT_STORAGE_KEY, String(sec));
  } catch {
    // Ignore storage quota/privacy errors
  }
}

function readPersistedTimer() {
  if (typeof window === 'undefined' || !window.localStorage) return null;
  try {
    const raw = window.localStorage.getItem(REST_TIMER_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object') return null;

    const totalRest = Math.max(0, Number(parsed.totalRest) || 0);
    if (parsed.isPaused) {
      const remaining = Math.max(0, Math.ceil(Number(parsed.pausedRemaining) || 0));
      if (remaining <= 0) return null;
      return {
        restRemaining: remaining,
        totalRest: totalRest || remaining,
        isRestActive: true,
        isPaused: true,
        endTimeMs: null,
      };
    }

    const endTimeMs = Number(parsed.endTimeMs) || 0;
    const remaining = Math.ceil((endTimeMs - Date.now()) / 1000);
    if (remaining <= 0) {
      window.localStorage.removeItem(REST_TIMER_STORAGE_KEY);
      return null;
    }

    return {
      restRemaining: remaining,
      totalRest: totalRest || remaining,
      isRestActive: true,
      isPaused: false,
      endTimeMs,
    };
  } catch {
    return null;
  }
}

function writePersistedTimer(payload) {
  if (typeof window === 'undefined' || !window.localStorage) return;
  try {
    if (!payload) {
      window.localStorage.removeItem(REST_TIMER_STORAGE_KEY);
    } else {
      window.localStorage.setItem(REST_TIMER_STORAGE_KEY, JSON.stringify(payload));
    }
  } catch {
    // Ignore storage quota/privacy errors
  }
}

export function useRestTimer() {
  const [initial] = useState(() => readPersistedTimer());

  const [restRemaining, setRestRemaining] = useState(() => initial?.restRemaining ?? 0);
  const [totalRest, setTotalRest] = useState(() => initial?.totalRest ?? 0);
  const [isRestActive, setIsRestActive] = useState(() => initial?.isRestActive ?? false);
  const [isPaused, setIsPaused] = useState(() => initial?.isPaused ?? false);

  const audioContextRef = useRef(null);
  const restRemainingRef = useRef(initial?.restRemaining ?? 0);
  const totalRestRef = useRef(initial?.totalRest ?? 0);
  const endTimeMsRef = useRef(initial?.endTimeMs ?? null);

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

  const playRestCompleteTone = useCallback(() => {
    try {
      const ctx = getAudioContext();
      if (!ctx) return;

      const now = ctx.currentTime;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();

      osc.type = 'sine';
      osc.frequency.setValueAtTime(880, now);
      osc.frequency.setValueAtTime(1174.66, now + 0.12);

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

  const triggerHaptic = useCallback(() => {
    if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
      try {
        navigator.vibrate([100, 50, 100]);
      } catch {
        // Ignore haptic failures
      }
    }
  }, []);

  const startRest = useCallback((seconds) => {
    const resolved = seconds !== undefined && seconds !== null
      ? Number(seconds)
      : readPreferredRestSeconds();
    const sec = Math.max(5, Number.isFinite(resolved) && resolved > 0 ? resolved : 90);
    if (seconds !== undefined && seconds !== null && Number.isFinite(Number(seconds)) && Number(seconds) >= 15) {
      writePreferredRestSeconds(sec);
    }
    getAudioContext();
    const endTimeMs = Date.now() + sec * 1000;
    endTimeMsRef.current = endTimeMs;
    restRemainingRef.current = sec;
    totalRestRef.current = sec;
    setTotalRest(sec);
    setRestRemaining(sec);
    setIsRestActive(true);
    setIsPaused(false);
    writePersistedTimer({
      endTimeMs,
      totalRest: sec,
      isPaused: false,
      pausedRemaining: null,
    });
  }, [getAudioContext]);

  const pauseRest = useCallback(() => {
    const remaining = endTimeMsRef.current
      ? Math.max(0, Math.ceil((endTimeMsRef.current - Date.now()) / 1000))
      : restRemainingRef.current;
    endTimeMsRef.current = null;
    restRemainingRef.current = remaining;
    setRestRemaining(remaining);
    setIsPaused(true);
    writePersistedTimer({
      endTimeMs: null,
      totalRest: totalRestRef.current,
      isPaused: true,
      pausedRemaining: remaining,
    });
  }, []);

  const resumeRest = useCallback(() => {
    const remaining = Math.max(1, restRemainingRef.current);
    const endTimeMs = Date.now() + remaining * 1000;
    endTimeMsRef.current = endTimeMs;
    setIsPaused(false);
    setIsRestActive(true);
    writePersistedTimer({
      endTimeMs,
      totalRest: totalRestRef.current || remaining,
      isPaused: false,
      pausedRemaining: null,
    });
  }, []);

  const skipRest = useCallback(() => {
    endTimeMsRef.current = null;
    restRemainingRef.current = 0;
    totalRestRef.current = 0;
    setIsRestActive(false);
    setRestRemaining(0);
    setTotalRest(0);
    setIsPaused(false);
    writePersistedTimer(null);
  }, []);

  const addRest = useCallback((seconds = 30) => {
    const delta = Number(seconds) || 0;
    if (delta === 0) return;

    if (isPaused || !isRestActive) {
      const nextRemaining = restRemainingRef.current + delta;
      if (nextRemaining <= 0) {
        skipRest();
        return;
      }
      const nextTotal = Math.max(nextRemaining, totalRestRef.current + delta, 5);
      totalRestRef.current = nextTotal;
      setTotalRest(nextTotal);
      restRemainingRef.current = nextRemaining;
      setRestRemaining(nextRemaining);
      if (!isRestActive) {
        const endTimeMs = Date.now() + nextRemaining * 1000;
        endTimeMsRef.current = endTimeMs;
        setIsRestActive(true);
        setIsPaused(false);
        writePersistedTimer({
          endTimeMs,
          totalRest: nextTotal,
          isPaused: false,
          pausedRemaining: null,
        });
      } else {
        writePersistedTimer({
          endTimeMs: null,
          totalRest: nextTotal,
          isPaused: true,
          pausedRemaining: nextRemaining,
        });
      }
      return;
    }

    const baseEnd = endTimeMsRef.current || Date.now() + restRemainingRef.current * 1000;
    const nextEnd = baseEnd + delta * 1000;
    const nextRemaining = Math.ceil((nextEnd - Date.now()) / 1000);
    if (nextRemaining <= 0) {
      skipRest();
      return;
    }
    const nextTotal = Math.max(nextRemaining, totalRestRef.current + delta, 5);
    totalRestRef.current = nextTotal;
    setTotalRest(nextTotal);
    endTimeMsRef.current = nextEnd;
    restRemainingRef.current = nextRemaining;
    setRestRemaining(nextRemaining);
    writePersistedTimer({
      endTimeMs: nextEnd,
      totalRest: nextTotal,
      isPaused: false,
      pausedRemaining: null,
    });
  }, [isRestActive, isPaused, skipRest]);

  useEffect(() => {
    if (!isRestActive || isPaused) return;
    if (!endTimeMsRef.current) {
      endTimeMsRef.current = Date.now() + restRemainingRef.current * 1000;
    }

    const tick = () => {
      const endMs = endTimeMsRef.current;
      const next = endMs ? Math.max(0, Math.ceil((endMs - Date.now()) / 1000)) : 0;
      restRemainingRef.current = next;
      setRestRemaining(next);
      if (next <= 0) {
        endTimeMsRef.current = null;
        writePersistedTimer(null);
        setIsRestActive(false);
        playRestCompleteTone();
        triggerHaptic();
        return true;
      }
      return false;
    };

    const timer = setInterval(() => {
      if (tick()) clearInterval(timer);
    }, 500);

    const onVisibilityChange = () => {
      if (document.visibilityState === 'visible') {
        if (tick()) clearInterval(timer);
      }
    };
    if (typeof document !== 'undefined') {
      document.addEventListener('visibilitychange', onVisibilityChange);
    }

    return () => {
      clearInterval(timer);
      if (typeof document !== 'undefined') {
        document.removeEventListener('visibilitychange', onVisibilityChange);
      }
    };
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
