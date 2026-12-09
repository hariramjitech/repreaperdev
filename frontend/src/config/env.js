const parsedTimeout = Number.parseInt(import.meta.env?.VITE_API_TIMEOUT_MS || '15000', 10);

if (import.meta.env?.PROD && !import.meta.env?.VITE_API_BASE_URL) {
  console.error(
    '[RepReaper] Missing VITE_API_BASE_URL in production build; API requests will fall back to /api/v1 on the frontend origin.'
  );
}

export const API_BASE_URL = import.meta.env?.VITE_API_BASE_URL || '/api/v1';
export const API_TIMEOUT_MS = Number.isFinite(parsedTimeout) ? parsedTimeout : 15000;

export const ADMIN_APP_URL =
  import.meta.env?.VITE_ADMIN_URL ||
  (typeof window !== 'undefined' && window.location.port === '5173'
    ? `${window.location.protocol}//${window.location.hostname}:5174`
    : '');
