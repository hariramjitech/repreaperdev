import { useState, useRef, useCallback, useEffect } from 'react';

const DEFAULT_DURATION_MS = 3500;

export function useToast(durationMs = DEFAULT_DURATION_MS) {
  const [toast, setToast] = useState(null);
  const timerRef = useRef(null);

  const dismissToast = useCallback(() => {
    if (timerRef.current) {
      clearTimeout(timerRef.current);
      timerRef.current = null;
    }
    setToast(null);
  }, []);

  const showToast = useCallback(
    (input, type = 'success') => {
      if (timerRef.current) {
        clearTimeout(timerRef.current);
      }
      const next =
        typeof input === 'string'
          ? { type, text: input }
          : { type: input?.type || type, text: input?.text || '' };
      if (!next.text) return;

      setToast(next);
      timerRef.current = setTimeout(() => {
        setToast(null);
        timerRef.current = null;
      }, durationMs);
    },
    [durationMs]
  );

  useEffect(
    () => () => {
      if (timerRef.current) clearTimeout(timerRef.current);
    },
    []
  );

  return { toast, showToast, dismissToast };
}
