import React, { createContext, useContext, useEffect, useState } from 'react';
import { useUser, useAuth, useClerk } from '@clerk/react';
import { apiClient, setAuthTokenGetter } from '../services/api';

const AdminAuthContext = createContext(null);

export const AdminAuthProvider = ({ children }) => {
  const { user: clerkUser, isLoaded: clerkLoaded, isSignedIn } = useUser();
  const { getToken, signOut } = useAuth();
  const clerk = useClerk();

  const [dbUser, setDbUser] = useState(null);
  const [dbProfile, setDbProfile] = useState(null);
  const [loadingDb, setLoadingDb] = useState(false);
  const [authError, setAuthError] = useState(null);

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

  // When Clerk signs in, verify role with backend
  useEffect(() => {
    let isMounted = true;

    async function syncBackendUser() {
      if (!clerkLoaded || !isSignedIn) {
        setDbUser(null);
        setDbProfile(null);
        setLoadingDb(false);
        return;
      }

      setLoadingDb(true);
      setAuthError(null);

      try {
        const response = await apiClient.get('/auth/me');
        if (isMounted && response?.data) {
          setDbUser(response.data.user);
          setDbProfile(response.data.profile);
        }
      } catch (err) {
        console.error('Admin Auth Check Failed:', err);
        if (isMounted) {
          setAuthError(err.message || 'Failed to authenticate admin credentials against backend');
        }
      } finally {
        if (isMounted) {
          setLoadingDb(false);
        }
      }
    }

    syncBackendUser();

    return () => {
      isMounted = false;
    };
  }, [clerkLoaded, isSignedIn]);

  const role = dbUser?.role || 'GUEST';
  const isSuperAdmin = role === 'SUPER_ADMIN';
  const isAdmin = role === 'ADMIN' || isSuperAdmin;

  const value = {
    clerkUser,
    clerkLoaded,
    isSignedIn,
    dbUser,
    dbProfile,
    role,
    isAdmin,
    isSuperAdmin,
    loading: !clerkLoaded || loadingDb,
    authError,
    refreshUser: async () => {
      try {
        const res = await apiClient.get('/auth/me');
        if (res?.data) {
          setDbUser(res.data.user);
          setDbProfile(res.data.profile);
        }
      } catch (e) {
        console.warn('Refresh error:', e);
      }
    },
    signOut: () => signOut(),
    openSignIn: () => clerk.openSignIn(),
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
