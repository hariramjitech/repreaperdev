import React, { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import { useUser, useAuth } from '@clerk/react';
import { apiClient, setAuthTokenGetter } from '../services/api';

const AdminAuthContext = createContext(null);

export const AdminAuthProvider = ({ children }) => {
  const { user: clerkUser, isLoaded: clerkLoaded, isSignedIn } = useUser();
  const { getToken, signOut } = useAuth();

  const [dbUser, setDbUser] = useState(null);
  const [dbProfile, setDbProfile] = useState(null);
  const [loadingDb, setLoadingDb] = useState(false);
  const [authError, setAuthError] = useState(null);
  const requestId = useRef(0);

  // Register token getter with our API client
  useEffect(() => {
    setAuthTokenGetter(async () => {
      if (!isSignedIn) return null;
      try {
        return await getToken();
      } catch (err) {
        console.warn('Could not get Clerk token', err);
        return null;
      }
    });
  }, [isSignedIn, getToken]);

  const refreshUser = useCallback(async () => {
    const currentRequestId = ++requestId.current;
    setDbUser(null);
    setDbProfile(null);
    setAuthError(null);

    if (!clerkLoaded || !isSignedIn) {
      setLoadingDb(false);
      return;
    }

    setLoadingDb(true);
    try {
      const response = await apiClient.get('/auth/me');
      if (!response?.data?.user) throw new Error('The server did not return the signed-in user.');
      if (requestId.current === currentRequestId) {
        setDbUser(response.data.user);
        setDbProfile(response.data.profile || null);
      }
    } catch (err) {
      if (requestId.current === currentRequestId) {
        setAuthError(err?.message || 'Failed to authenticate with the backend.');
      }
    } finally {
      if (requestId.current === currentRequestId) {
        setLoadingDb(false);
      }
    }
  }, [clerkLoaded, isSignedIn]);

  // Recheck on identity changes; ignore responses from an older session.
  useEffect(() => {
    if (clerkLoaded) Promise.resolve().then(refreshUser);
    return () => {
      requestId.current += 1;
    };
  }, [clerkLoaded, isSignedIn, clerkUser?.id, refreshUser]);

  const role = dbUser?.role || 'ATHLETE';
  const isSuperAdmin = role === 'SUPER_ADMIN';
  const isAdmin = isSuperAdmin || role === 'ADMIN';

  const value = {
    clerkUser,
    clerkLoaded,
    isSignedIn,
    dbUser,
    dbProfile,
    role,
    isAdmin,
    isSuperAdmin,
    loading:
      !clerkLoaded ||
      loadingDb ||
      (Boolean(isSignedIn) && !dbUser && !authError),
    authError,
    refreshUser,
    signOut: () => signOut(),
  };

  return <AdminAuthContext.Provider value={value}>{children}</AdminAuthContext.Provider>;
};

export const useAdminAuth = () => {
  const context = useContext(AdminAuthContext);
  if (!context) {
    throw new Error('useAdminAuth must be used within an AdminAuthProvider');
  }
  return context;
};
