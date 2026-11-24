import React, { createContext, useContext, useEffect, useState, useCallback, useRef } from 'react';
import { useUser, useAuth, useClerk } from '@clerk/react';
import { authService, setTokenProvider } from '../../../services/api';

const AuthContext = createContext(null);

export const AuthProvider = ({ children }) => {
  const { user: clerkUser, isLoaded: isClerkLoaded, isSignedIn } = useUser();
  const { getToken, signOut: clerkSignOut } = useAuth();
  const clerk = useClerk();

  const [backendUser, setBackendUser] = useState(null);
  const [profile, setProfile] = useState(null);
  const [isLoadingBackend, setIsLoadingBackend] = useState(false);
  const [syncError, setSyncError] = useState(null);
  const syncRequestId = useRef(0);

  // Register token provider with Axios instance immediately and on auth change
  const provideToken = useCallback(async () => {
    try {
      if (isSignedIn) {
        return await getToken();
      }
    } catch (e) {
      console.warn('[AuthContext] getToken error:', e);
    }
    return null;
  }, [isSignedIn, getToken]);

  setTokenProvider(provideToken);

  useEffect(() => {
    setTokenProvider(provideToken);
  }, [provideToken]);

  // Synchronize authenticated Clerk session with MongoDB Atlas
  const syncWithBackend = useCallback(async () => {
    const requestId = ++syncRequestId.current;
    setBackendUser(null);
    setProfile(null);
    setSyncError(null);

    if (!isSignedIn || !clerkUser) {
      setIsLoadingBackend(false);
      return;
    }

    setIsLoadingBackend(true);
    const clientTimezone = Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC';

    try {
      // 1. Fetch current profile from backend
      const res = await authService.getMe();
      if (syncRequestId.current === requestId && res?.data) {
        setBackendUser(res.data.user);
        setProfile(res.data.profile);

        // If backend profile is missing a timezone or is on fallback UTC, sync client timezone
        if ((!res.data.profile?.timezone || res.data.profile?.timezone === 'UTC') && clientTimezone !== 'UTC') {
          authService.syncUser({ timezone: clientTimezone })
            .then((syncRes) => {
              if (syncRes?.data?.profile && syncRequestId.current === requestId) {
                setProfile(syncRes.data.profile);
              }
            })
            .catch(() => {});
        }
      }
    } catch (err) {
      console.warn('[AuthContext] Backend sync initial fetch failed, attempting explicit sync...', err);
      if (syncRequestId.current !== requestId) return;
      try {
        const syncRes = await authService.syncUser({
          email: clerkUser.primaryEmailAddress?.emailAddress,
          firstName: clerkUser.firstName,
          lastName: clerkUser.lastName,
          imageUrl: clerkUser.imageUrl,
          timezone: clientTimezone,
        });
        if (syncRequestId.current === requestId && syncRes?.data) {
          setBackendUser(syncRes.data.user);
          setProfile(syncRes.data.profile);
        }
      } catch (syncErr) {
        if (syncRequestId.current === requestId) {
          console.error('[AuthContext] Explicit sync failed:', syncErr);
          setSyncError(syncErr.message || 'Failed to synchronize with server');
        }
      }
    } finally {
      if (syncRequestId.current === requestId) {
        setIsLoadingBackend(false);
      }
    }
  }, [isSignedIn, clerkUser]);

  useEffect(() => {
    if (isClerkLoaded) {
      Promise.resolve().then(syncWithBackend);
    }
    return () => {
      syncRequestId.current += 1;
    };
  }, [isClerkLoaded, isSignedIn, clerkUser?.id, syncWithBackend]);

  const handleSignOut = async () => {
    try {
      await clerkSignOut();
      setBackendUser(null);
      setProfile(null);
    } catch (err) {
      console.error('[AuthContext] Sign out error:', err);
    }
  };

  const value = {
    clerkUser,
    backendUser,
    profile,
    role: backendUser?.role || 'ATHLETE',
    rank: profile?.rankInfo?.name || (profile?.reaperRank ? profile.reaperRank.replace('_', ' ') : 'Trainee'),
    rankInfo: profile?.rankInfo || null,
    levelProgress: profile?.levelProgress || null,
    nextRankInfo: profile?.nextRankInfo || null,
    isOnboardingCompleted: Boolean(profile?.isOnboardingCompleted),
    level: profile?.currentLevel || 1,
    xp: profile?.totalXp || 0,
    totalXp: profile?.totalXp || 0,
    blood: profile?.blood || 0,
    bloodLevel: profile?.bloodLevel || 0,
    bloodRank: profile?.bloodRank || 'NONE',
    isXpMaxed: Boolean(profile?.isXpMaxed),
    isLoaded: isClerkLoaded && !isLoadingBackend,
    isSignedIn: Boolean(isSignedIn),
    syncError,
    signOut: handleSignOut,
    refetchProfile: syncWithBackend,
    openUserProfile: () => clerk.openUserProfile(),
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};

export const useAuthContext = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuthContext must be used within an AuthProvider');
  }
  return context;
};

export default AuthContext;
