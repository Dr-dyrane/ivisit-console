import { activatePendingConsoleUser } from '../../services/consoleUserActivation';
import { useCallback } from 'react';
import { clearCurrentUserCache, primeCurrentUserCache } from '../../services/authService';
import { loadValidatedProfile } from './authIdentityProjection';
import { ASSURANCE_STATUS, withAuthTimeout } from './authState';

export const useAuthProfileLoader = ({
  activeFetchRef,
  assuranceRef,
  userRef,
  loadedProfileUserIdRef,
  profileRef,
  setAuthError,
  setInitializing,
  setLoading,
  setProfileState,
}) => useCallback(async (userId, email, sessionUser = null, options = {}) => {
  if (
    activeFetchRef.current?.userId === userId
    || (!options.force && profileRef.current?.id === userId)
    || (!options.force && loadedProfileUserIdRef.current === userId)
  ) {
    return undefined;
  }

  const request = { userId };
  const isCurrent = () => (
    activeFetchRef.current === request
    && userRef.current?.id === userId
    && assuranceRef.current.status === ASSURANCE_STATUS.SATISFIED
    && assuranceRef.current.checkedUserId === userId
  );
  if (userRef.current?.id !== userId || assuranceRef.current.status !== ASSURANCE_STATUS.SATISFIED
    || assuranceRef.current.checkedUserId !== userId) return undefined;
  try {
    activeFetchRef.current = request;
    setAuthError(null);
    let data = await withAuthTimeout(loadValidatedProfile(userId));
    if (!isCurrent()) return undefined;
    if (data?.id === userId && await withAuthTimeout(activatePendingConsoleUser(sessionUser, data))) {
      if (!isCurrent()) return undefined;
      data = await withAuthTimeout(loadValidatedProfile(userId));
      if (!isCurrent()) return undefined;
      if (!data || data.role === 'patient' || !data.organization_id) throw new Error('Activation not confirmed');
    }

    if (data && data.id !== userId) throw new Error('Profile principal mismatch');
    if (data) {
      loadedProfileUserIdRef.current = userId;
      primeCurrentUserCache(sessionUser || { id: userId, email }, data);
      setProfileState(data);
      return data;
    }

    clearCurrentUserCache();
    loadedProfileUserIdRef.current = null;
    setProfileState(null);
    setAuthError({
      type: 'profile_missing',
      message: 'Your console profile is not ready yet.',
    });
    return null;
  } catch {
    if (!isCurrent()) return undefined;
    // Keep degraded auth startup visible through app state, not raw browser diagnostics.
    clearCurrentUserCache();
    loadedProfileUserIdRef.current = null;
    setProfileState(null);
    setAuthError({
      type: 'profile_unavailable',
      message: 'We could not load your console profile.',
    });
    return null;
  } finally {
    if (activeFetchRef.current === request) {
      const valid = isCurrent();
      activeFetchRef.current = null;
      if (valid) {
        setLoading(false);
        setInitializing(false);
      }
    }
  }
}, [
  activeFetchRef,
  assuranceRef,
  userRef,
  loadedProfileUserIdRef,
  profileRef,
  setAuthError,
  setInitializing,
  setLoading,
  setProfileState,
]);
