import React, { useCallback, useEffect, useRef, useState } from 'react';
import { useUser, useAuth } from '@clerk/react';
import { apiClient, setAuthTokenGetter } from '../services/api';
import { AdminAuthContext } from './adminAuthContextValue';

export const AdminAuthProvider = ({ children }) => {
  const { user: clerkUser, isLoaded: clerkLoaded, isSignedIn } = useUser();
  const { getToken, signOut } = useAuth();

  const [dbUser, setDbUser] = useState(null);
  const [dbProfile, setDbProfile] = useState(null);
  const [loadingDb, setLoadingDb] = useState(false);
  const [authError, setAuthError] = useState(null);
  const requestId = useRef(0);
  const lastSyncedClerkIdRef = useRef(null);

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
    setAuthError(null);

    if (!clerkLoaded || !isSignedIn) {
      lastSyncedClerkIdRef.current = null;
      setDbUser(null);
      setDbProfile(null);
      setLoadingDb(false);
      return;
    }

    const currentClerkId = clerkUser?.id || 'signed-in';
    const isInitialOrAccountSwitch = lastSyncedClerkIdRef.current !== currentClerkId;
    if (isInitialOrAccountSwitch) {
      setDbUser(null);
      setDbProfile(null);
      setLoadingDb(true);
    }
    try {
      const response = await apiClient.get('/auth/me');
      if (!response?.data?.user) throw new Error('The server did not return the signed-in user.');
      if (requestId.current === currentRequestId) {
        lastSyncedClerkIdRef.current = currentClerkId;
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
  }, [clerkLoaded, isSignedIn, clerkUser?.id]);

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
