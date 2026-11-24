import React, { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { BrowserRouter } from 'react-router-dom';
import { ClerkProvider } from '@clerk/react';
import { AdminAuthProvider } from './context/AdminAuthContext';
import App from './App.jsx';
import './index.css';

const CLERK_PUBLISHABLE_KEY =
  import.meta.env.VITE_ADMIN_CLERK_PUBLISHABLE_KEY ||
  import.meta.env.VITE_CLERK_PUBLISHABLE_KEY;

if (!CLERK_PUBLISHABLE_KEY) {
  console.error('FATAL: VITE_ADMIN_CLERK_PUBLISHABLE_KEY is missing.');
}

const root = createRoot(document.getElementById('root'));

if (!CLERK_PUBLISHABLE_KEY) {
  root.render(
    <div role="alert" className="min-h-screen bg-[#08090a] p-8 text-center text-zinc-100">
      Admin sign-in is not configured. Set VITE_ADMIN_CLERK_PUBLISHABLE_KEY in the admin app environment.
    </div>
  );
} else {
  root.render(
    <StrictMode>
      <ClerkProvider publishableKey={CLERK_PUBLISHABLE_KEY} afterSignOutUrl="/">
        <BrowserRouter>
          <AdminAuthProvider>
            <App />
          </AdminAuthProvider>
        </BrowserRouter>
      </ClerkProvider>
    </StrictMode>
  );
}
