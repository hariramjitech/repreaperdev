import React, { useEffect, useState, useCallback, useRef } from 'react';
import { useUser, useAuth, useClerk } from '@clerk/react';
import { authService, setTokenProvider, setAuthReady } from '../../../services/api';
import { hydrateQueryCacheForUser, clearPersistedQueryCache } from '../../../lib/queryClient';
import { AuthContext } from './authContextValue';

const AUTH_CACHE_KEY = 'repreaper_auth_session_v1';

function readCachedAuth(clerkId) {
  if (!clerkId || typeof window === 'undefined' || !window.localStorage) return null;
  try {
    const raw = window.localStorage.getItem(AUTH_CACHE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (parsed?.clerkId === clerkId && parsed.user) {
      return parsed;
    }
    return null;
  } catch {
    return null;
  }
}

function writeCachedAuth(clerkId, user, profile) {
  if (typeof window === 'undefined' || !window.localStorage) return;
  try {
    if (!clerkId || !user) {
      window.localStorage.removeItem(AUTH_CACHE_KEY);
    } else {
      window.localStorage.setItem(
        AUTH_CACHE_KEY,
        JSON.stringify({ clerkId, user, profile })
      );
    }
  } catch {
    // Ignore storage quota/privacy errors
  }
}

export const AuthProvider = ({ children }) => {
  const { user: clerkUser, isLoaded: isClerkLoaded, isSignedIn } = useUser();
  const { getToken, signOut: clerkSignOut } = useAuth();
  const clerk = useClerk();

  const [backendUser, setBackendUser] = useState(null);
  const [profile, setProfile] = useState(null);
  const [isLoadingBackend, setIsLoadingBackend] = useState(false);
  const [syncError, setSyncError] = useState(null);
  const [settledClerkId, setSettledClerkId] = useState(null);
  const syncRequestId = useRef(0);
  const lastSyncedClerkIdRef = useRef(null);

  // Register token provider with Axios instance
  const provideToken = useCallback(async (options) => {
    try {
      if (isSignedIn) {
        return await getToken(options);
      }
    } catch (e) {
      console.warn('[AuthContext] getToken error:', e);
    }
    return null;
  }, [isSignedIn, getToken]);

  useEffect(() => {
    setTokenProvider(provideToken);
    setAuthReady(Boolean(isClerkLoaded));
  }, [provideToken, isClerkLoaded]);

  // Synchronize authenticated Clerk session with MongoDB Atlas
  const syncWithBackend = useCallback(async () => {
    const requestId = ++syncRequestId.current;
    setSyncError(null);

    if (!isSignedIn || !clerkUser) {
      lastSyncedClerkIdRef.current = null;
      setSettledClerkId(null);
      writeCachedAuth(null);
      clearPersistedQueryCache();
      setBackendUser(null);
      setProfile(null);
      setIsLoadingBackend(false);
      return;
    }

    hydrateQueryCacheForUser(clerkUser.id);

    const isInitialOrAccountSwitch = lastSyncedClerkIdRef.current !== clerkUser.id;
    if (isInitialOrAccountSwitch) {
      const cached = readCachedAuth(clerkUser.id);
      if (cached) {
        lastSyncedClerkIdRef.current = clerkUser.id;
        setSettledClerkId(clerkUser.id);
        setBackendUser(cached.user);
        setProfile(cached.profile || null);
        setIsLoadingBackend(false);
      } else {
        setBackendUser(null);
        setProfile(null);
        setIsLoadingBackend(true);
      }
    }
    const clientTimezone = Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC';

    try {
      // 1. Fetch current profile from backend
      const res = await authService.getMe();
      if (syncRequestId.current === requestId && res?.data) {
        lastSyncedClerkIdRef.current = clerkUser.id;
        setSettledClerkId(clerkUser.id);
        setBackendUser(res.data.user);
        setProfile(res.data.profile);
        writeCachedAuth(clerkUser.id, res.data.user, res.data.profile);

        // If backend profile is missing a timezone or is on fallback UTC, sync client timezone
        if ((!res.data.profile?.timezone || res.data.profile?.timezone === 'UTC') && clientTimezone !== 'UTC') {
          authService.syncUser({ timezone: clientTimezone })
            .then((syncRes) => {
              if (syncRes?.data?.profile && syncRequestId.current === requestId) {
                setProfile(syncRes.data.profile);
                writeCachedAuth(clerkUser.id, res.data.user, syncRes.data.profile);
              }
            })
            .catch(() => {});
        }
      }
    } catch (err) {
      if (syncRequestId.current !== requestId) return;
      const shouldAttemptProvisionSync = err?.status === 404 || err?.status === 401;
      if (!shouldAttemptProvisionSync) {
        console.warn('[AuthContext] Backend fetch failed:', err?.message || err);
        setSyncError(err?.message || 'Unable to reach server');
        return;
      }

      console.warn('[AuthContext] Backend sync initial fetch failed, attempting explicit sync...', err);
      try {
        const syncRes = await authService.syncUser({
          email: clerkUser.primaryEmailAddress?.emailAddress,
          firstName: clerkUser.firstName,
          lastName: clerkUser.lastName,
          imageUrl: clerkUser.imageUrl,
          timezone: clientTimezone,
        });
        if (syncRequestId.current === requestId && syncRes?.data) {
          lastSyncedClerkIdRef.current = clerkUser.id;
          setSettledClerkId(clerkUser.id);
          setBackendUser(syncRes.data.user);
          setProfile(syncRes.data.profile);
          writeCachedAuth(clerkUser.id, syncRes.data.user, syncRes.data.profile);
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
      lastSyncedClerkIdRef.current = null;
      setSettledClerkId(null);
      writeCachedAuth(null);
      clearPersistedQueryCache();
      setBackendUser(null);
      setProfile(null);
    } catch (err) {
      console.error('[AuthContext] Sign out error:', err);
    }
  };

  const hasSettledCurrentUser =
    !isSignedIn ||
    Boolean(clerkUser?.id && settledClerkId === clerkUser.id) ||
    Boolean(syncError);

  const value = {
    clerkUser,
    backendUser,
    profile,
    role: backendUser?.role || 'ATHLETE',
    rank:
      profile?.rankInfo?.name ||
      (profile?.reaperRank
        ? profile.reaperRank
            .toLowerCase()
            .split('_')
            .map((p) => p.charAt(0).toUpperCase() + p.slice(1))
            .join(' ')
        : 'E-Rank Trainee'),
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
    isLoaded: isClerkLoaded && !isLoadingBackend && hasSettledCurrentUser,
    isSignedIn: Boolean(isSignedIn),
    syncError,
    signOut: handleSignOut,
    refetchProfile: syncWithBackend,
    openUserProfile: () => clerk.openUserProfile(),
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};

export default AuthProvider;
