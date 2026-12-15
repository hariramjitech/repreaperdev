import { useState, useEffect, useRef, useCallback } from 'react';

const REST_TIMER_STORAGE_KEY = 'repreaper_rest_timer_v1';
const REST_DEFAULT_STORAGE_KEY = 'repreaper_rest_default_s';
const REST_SESSION_PREFIX = 'repreaper_rest_session_v1:';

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

function getSessionRestKey(sessionKey) {
  return `${REST_SESSION_PREFIX}${sessionKey || 'active-session'}`;
}

function readSessionRestStats(sessionKey) {
  if (typeof window === 'undefined' || !window.localStorage) {
    return { accumulatedSeconds: 0, activeStartMs: null };
  }
  try {
    const raw = window.localStorage.getItem(getSessionRestKey(sessionKey));
    if (!raw) return { accumulatedSeconds: 0, activeStartMs: null };
    const parsed = JSON.parse(raw);
    return {
      accumulatedSeconds: Math.max(0, Number(parsed?.accumulatedSeconds) || 0),
      activeStartMs: Number.isFinite(Number(parsed?.activeStartMs)) ? Number(parsed.activeStartMs) : null,
    };
  } catch {
    return { accumulatedSeconds: 0, activeStartMs: null };
  }
}

function writeSessionRestStats(sessionKey, stats) {
  if (typeof window === 'undefined' || !window.localStorage) return;
  try {
    const key = getSessionRestKey(sessionKey);
    if (!stats) {
      window.localStorage.removeItem(key);
    } else {
      window.localStorage.setItem(key, JSON.stringify(stats));
    }
  } catch {
    // Ignore storage quota/privacy errors
  }
}

function computeLiveRestSeconds(accumulatedSeconds, activeStartMs, nowMs = Date.now()) {
  const base = Math.max(0, Math.floor(Number(accumulatedSeconds) || 0));
  if (!activeStartMs || !Number.isFinite(activeStartMs)) return base;
  return base + Math.max(0, Math.floor((nowMs - activeStartMs) / 1000));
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

export function useRestTimer(sessionKey = 'active-session') {
  const [initial] = useState(() => readPersistedTimer());
  const [restRemaining, setRestRemaining] = useState(() => initial?.restRemaining ?? 0);
  const [totalRest, setTotalRest] = useState(() => initial?.totalRest ?? 0);
  const [isRestActive, setIsRestActive] = useState(() => initial?.isRestActive ?? false);
  const [isPaused, setIsPaused] = useState(() => initial?.isPaused ?? false);
  const [totalRestSeconds, setTotalRestSeconds] = useState(() => {
    const initialStats = readSessionRestStats(sessionKey);
    return computeLiveRestSeconds(initialStats.accumulatedSeconds, initialStats.activeStartMs);
  });

  const audioContextRef = useRef(null);
  const restRemainingRef = useRef(initial?.restRemaining ?? 0);
  const totalRestRef = useRef(initial?.totalRest ?? 0);
  const endTimeMsRef = useRef(initial?.endTimeMs ?? null);

  const commitActiveRestSegment = useCallback(
    (nowMs = Date.now()) => {
      const current = readSessionRestStats(sessionKey);
      const nextAccumulated = current.activeStartMs
        ? current.accumulatedSeconds + Math.max(0, Math.round((nowMs - current.activeStartMs) / 1000))
        : current.accumulatedSeconds;
      writeSessionRestStats(sessionKey, {
        accumulatedSeconds: nextAccumulated,
        activeStartMs: null,
      });
      setTotalRestSeconds(nextAccumulated);
    },
    [sessionKey]
  );

  const beginActiveRestSegment = useCallback(
    (nowMs = Date.now()) => {
      const current = readSessionRestStats(sessionKey);
      const nextStart = current.activeStartMs || nowMs;
      writeSessionRestStats(sessionKey, {
        accumulatedSeconds: current.accumulatedSeconds,
        activeStartMs: nextStart,
      });
      setTotalRestSeconds(computeLiveRestSeconds(current.accumulatedSeconds, nextStart, nowMs));
    },
    [sessionKey]
  );

  const clearSessionRestTotal = useCallback(() => {
    writeSessionRestStats(sessionKey, null);
    setTotalRestSeconds(0);
  }, [sessionKey]);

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
    const nowMs = Date.now();
    commitActiveRestSegment(nowMs);
    beginActiveRestSegment(nowMs);
    getAudioContext();
    const endTimeMs = nowMs + sec * 1000;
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
  }, [beginActiveRestSegment, commitActiveRestSegment, getAudioContext]);

  const pauseRest = useCallback(() => {
    const nowMs = Date.now();
    const remaining = endTimeMsRef.current
      ? Math.max(0, Math.ceil((endTimeMsRef.current - nowMs) / 1000))
      : restRemainingRef.current;
    commitActiveRestSegment(nowMs);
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
  }, [commitActiveRestSegment]);

  const resumeRest = useCallback(() => {
    const nowMs = Date.now();
    const remaining = Math.max(1, restRemainingRef.current);
    const endTimeMs = nowMs + remaining * 1000;
    endTimeMsRef.current = endTimeMs;
    beginActiveRestSegment(nowMs);
    setIsPaused(false);
    setIsRestActive(true);
    writePersistedTimer({
      endTimeMs,
      totalRest: totalRestRef.current || remaining,
      isPaused: false,
      pausedRemaining: null,
    });
  }, [beginActiveRestSegment]);

  const skipRest = useCallback(() => {
    commitActiveRestSegment(Date.now());
    endTimeMsRef.current = null;
    restRemainingRef.current = 0;
    totalRestRef.current = 0;
    setIsRestActive(false);
    setRestRemaining(0);
    setTotalRest(0);
    setIsPaused(false);
    writePersistedTimer(null);
  }, [commitActiveRestSegment]);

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
        const nowMs = Date.now();
        const endTimeMs = nowMs + nextRemaining * 1000;
        endTimeMsRef.current = endTimeMs;
        beginActiveRestSegment(nowMs);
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
  }, [beginActiveRestSegment, isRestActive, isPaused, skipRest]);

  useEffect(() => {
    if (!isRestActive || isPaused) return;
    const nowMs = Date.now();
    if (!endTimeMsRef.current) {
      endTimeMsRef.current = nowMs + restRemainingRef.current * 1000;
    }
    const existingStats = readSessionRestStats(sessionKey);
    if (!existingStats.activeStartMs) {
      writeSessionRestStats(sessionKey, {
        accumulatedSeconds: existingStats.accumulatedSeconds,
        activeStartMs: nowMs,
      });
    }

    const tick = () => {
      const now = Date.now();
      const endMs = endTimeMsRef.current;
      const next = endMs ? Math.max(0, Math.ceil((endMs - now) / 1000)) : 0;
      restRemainingRef.current = next;
      setRestRemaining(next);
      if (next <= 0) {
        commitActiveRestSegment(endMs && endMs <= now ? endMs : now);
        endTimeMsRef.current = null;
        writePersistedTimer(null);
        setIsRestActive(false);
        playRestCompleteTone();
        triggerHaptic();
        return true;
      }
      const stats = readSessionRestStats(sessionKey);
      setTotalRestSeconds(
        computeLiveRestSeconds(stats.accumulatedSeconds, stats.activeStartMs, now)
      );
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
  }, [
    sessionKey,
    commitActiveRestSegment,
    isRestActive,
    isPaused,
    playRestCompleteTone,
    triggerHaptic,
  ]);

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
    totalRestSeconds,
    isRestActive,
    isPaused,
    startRest,
    pauseRest,
    resumeRest,
    skipRest,
    addRest,
    clearSessionRestTotal,
  };
}
