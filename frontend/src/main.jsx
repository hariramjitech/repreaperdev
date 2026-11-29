import React, { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import AppProviders from './components/shared/AppProviders';
import './index.css';

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <AppProviders />
  </StrictMode>
);
