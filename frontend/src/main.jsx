import React, { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import AppProviders from './components/shared/AppProviders';
import './index.css';

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <AppProviders />
  </StrictMode>
);

if (import.meta.env.PROD && typeof window !== 'undefined' && 'serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('/sw.js').catch(() => {});
  });
}
