import React, { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { BrowserRouter } from 'react-router-dom';
import { ClerkProvider } from '@clerk/react';
import { ThemeProvider } from './context/ThemeContext';
import { AuthProvider } from './features/auth/context/AuthContext';
import { ToastContext, useToastProvider } from './hooks/useToast';
import App from './App.jsx';
import './index.css';

const CLERK_PUBLISHABLE_KEY = import.meta.env.VITE_CLERK_PUBLISHABLE_KEY;

if (!CLERK_PUBLISHABLE_KEY) {
  console.error('FATAL: VITE_CLERK_PUBLISHABLE_KEY is not defined in environment variables.');
}

function AppWithToast() {
  const toastValue = useToastProvider();
  return (
    <ToastContext.Provider value={toastValue}>
      <App />
    </ToastContext.Provider>
  );
}

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <ThemeProvider>
      <ClerkProvider publishableKey={CLERK_PUBLISHABLE_KEY} afterSignOutUrl="/">
        <BrowserRouter>
          <AuthProvider>
            <AppWithToast />
          </AuthProvider>
        </BrowserRouter>
      </ClerkProvider>
    </ThemeProvider>
  </StrictMode>
);
