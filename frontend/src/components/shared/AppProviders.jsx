import React from 'react';
import { BrowserRouter } from 'react-router-dom';
import { ClerkProvider } from '@clerk/react';
import { QueryClientProvider } from '@tanstack/react-query';
import { queryClient } from '../../lib/queryClient';
import { ThemeProvider } from '../../context/ThemeContext';
import { AuthProvider } from '../../features/auth/context/AuthContext';
import { ToastContext, useToastProvider } from '../../hooks/useToast';
import App from '../../App.jsx';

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

export function AppProviders() {
  return (
    <QueryClientProvider client={queryClient}>
      <ThemeProvider>
        <ClerkProvider publishableKey={CLERK_PUBLISHABLE_KEY} afterSignOutUrl="/">
          <BrowserRouter>
            <AuthProvider>
              <AppWithToast />
            </AuthProvider>
          </BrowserRouter>
        </ClerkProvider>
      </ThemeProvider>
    </QueryClientProvider>
  );
}

export default AppProviders;
