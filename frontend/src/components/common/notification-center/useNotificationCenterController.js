import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useQueryClient } from '@tanstack/react-query';
import { refreshNotificationRelationships } from './notificationDomainRefresh';
import { useAuth } from '../../../contexts/AuthContext';
import { useNavigation } from '../../../contexts/NavigationContext';
import {
  dismissNotifications,
  getUnreadNotificationCount,
  markNotificationAsRead,
  subscribeToNotifications,
} from '../../../services/notificationService';
import {
  invalidateNotificationsForUser,
  readNotificationsForUser,
  reduceNotificationRealtimeEvent,
} from './notificationData';

export const useNotificationCenterController = () => {
  const { user, profile } = useAuth();
  const queryClient = useQueryClient();
  const profileRef = useRef(profile);
  profileRef.current = profile;
  const { usesCompactNavigation } = useNavigation();
  const navigate = useNavigate();
  const [notificationRows, setNotifications] = useState([]);
  const [isOpen, setIsOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [unreadReceipt, setUnreadReceipt] = useState(null);
  const [loadError, setLoadError] = useState(null);
  const [mutationError, setMutationError] = useState(null);
  const [markingAll, setMarkingAll] = useState(false);
  const fetchSeqRef = useRef(0);
  const inFlightUserIdRef = useRef(null);
  const lastFetchedUserIdRef = useRef(null);

  // A recipient switch must hide the prior inbox during the very first
  // render, not just after effects run. Epoch guards also reject A -> B -> A
  // completions from a previous authenticated principal.
  const recipientId = user?.id || null;
  const principalRef = useRef({ id: recipientId, epoch: 0 });
  if (principalRef.current.id !== recipientId) {
    principalRef.current = { id: recipientId, epoch: principalRef.current.epoch + 1 };
  }
  const notifications = useMemo(() => notificationRows.filter((row) =>
    recipientId && row.user_id === recipientId && !row.dismissed_at
  ), [notificationRows, recipientId]);

  const loadedUnreadCount = notifications.filter((notification) => !notification.read).length;
  const exactUnread = unreadReceipt?.recipientId === recipientId ? unreadReceipt.count : null;
  const unreadCountExact = Number.isInteger(exactUnread) && exactUnread >= loadedUnreadCount;
  const unreadCount = unreadCountExact ? exactUnread : loadedUnreadCount;

  const fetchNotifications = useCallback(async (options = {}) => {
    if (!user?.id || principalRef.current.id !== user.id) return;
    if (
      !options.force
      && (inFlightUserIdRef.current === user.id || lastFetchedUserIdRef.current === user.id)
    ) {
      return;
    }

    const principal = principalRef.current;
    const fetchSeq = fetchSeqRef.current + 1;
    fetchSeqRef.current = fetchSeq;
    inFlightUserIdRef.current = user.id;

    setLoadError(null);
    setLoading(true);

    try {
      const [data, count] = await Promise.all([
        readNotificationsForUser(user.id, options),
        getUnreadNotificationCount(user.id).catch(() => null),
      ]);
      if (fetchSeq !== fetchSeqRef.current || principal !== principalRef.current) return;

      setNotifications(data);
      setUnreadReceipt({ recipientId: user.id, count });
      lastFetchedUserIdRef.current = user.id;
    } catch {
      if (fetchSeq !== fetchSeqRef.current || principal !== principalRef.current) return;

      // Keep the existing list; notification refresh should not break the shell.
      setUnreadReceipt(null);
      setLoadError('Notifications could not be refreshed. Try again.');
    } finally {
      if (fetchSeq === fetchSeqRef.current && principal === principalRef.current) {
        if (inFlightUserIdRef.current === user.id) inFlightUserIdRef.current = null;
        setLoading(false);
      }
    }
  }, [user?.id]);

  useEffect(() => {
    fetchSeqRef.current += 1;
    inFlightUserIdRef.current = null;
    lastFetchedUserIdRef.current = null;
    setNotifications([]);
    setUnreadReceipt(null);
    setLoadError(null);
    setMutationError(null);
    setMarkingAll(false);
    setLoading(false);
    setIsOpen(false);
    if (!recipientId) return undefined;
    invalidateNotificationsForUser(recipientId);
    fetchNotifications();
    return () => {
      fetchSeqRef.current += 1;
      invalidateNotificationsForUser(recipientId);
    };
  }, [fetchNotifications, recipientId]);

  useEffect(() => {
    if (!user?.id) return undefined;
    const principal = principalRef.current;
    let active = true;
    let reconcileTimer = null;
    const refreshedEvents = new Set();
    const unsubscribe = subscribeToNotifications(user.id, (payload) => {
      if (!active || principal !== principalRef.current) return;
      if (payload?.eventType !== 'DELETE' && payload?.new?.user_id !== user.id) return;
      refreshNotificationRelationships(payload, user.id, profileRef.current, refreshedEvents, queryClient);
      invalidateNotificationsForUser(user.id);
      // Ignore a read started before this realtime event. Reconcile once
      // after the burst to refill the bounded inbox and authoritative order.
      fetchSeqRef.current += 1;
      inFlightUserIdRef.current = null;
      setLoadError(null);
      setUnreadReceipt(null);
      setNotifications((previous) => reduceNotificationRealtimeEvent(previous, payload, user.id));
      clearTimeout(reconcileTimer);
      reconcileTimer = setTimeout(() => {
        if (active && principal === principalRef.current) fetchNotifications({ force: true });
      }, 100);
    });

    return () => {
      active = false;
      clearTimeout(reconcileTimer);
      unsubscribe();
    };
  }, [fetchNotifications, user?.id, queryClient]);

  useEffect(() => {
    const handleNotificationsChanged = () => {
      fetchNotifications({ force: true });
    };
    window.addEventListener('notifications:changed', handleNotificationsChanged);
    return () => window.removeEventListener('notifications:changed', handleNotificationsChanged);
  }, [fetchNotifications]);

  const handleDismiss = useCallback(async (notificationIds) => {
    if (!user?.id || principalRef.current.id !== user.id) return;
    const ids = [...new Set(
      (Array.isArray(notificationIds) ? notificationIds : [notificationIds])
        .filter((id) => notifications.some((row) => row.id === id))
    )];
    if (ids.length === 0) return;

    const principal = principalRef.current;
    const idSet = new Set(ids);
    setMutationError(null);
    setUnreadReceipt(null);
    setNotifications((previous) => previous.filter(
      (notification) => !idSet.has(notification.id)
    ));

    const cleared = await dismissNotifications(ids, user.id);
    invalidateNotificationsForUser(user.id);
    if (principal !== principalRef.current) return;
    if (cleared) {
      fetchNotifications({ force: true });
      return;
    }

    setMutationError('Notifications could not be cleared. Try again.');
    fetchNotifications({ force: true });
  }, [fetchNotifications, notifications, user?.id]);

  const markNotificationsReadOptimistically = useCallback(async (notificationIds) => {
    const principal = principalRef.current;
    const ids = [...new Set(notificationIds)].filter((id) => notifications.some((row) => row.id === id));
    if (!recipientId || principal.id !== recipientId || ids.length === 0) return { failedIds: [] };

    const idSet = new Set(ids);
    const previousReadById = new Map(
      notifications
        .filter((notification) => idSet.has(notification.id))
        .map((notification) => [notification.id, Boolean(notification.read)])
    );

    setUnreadReceipt(null);
    setNotifications((previous) => previous.map((notification) => (
      idSet.has(notification.id) ? { ...notification, read: true } : notification
    )));

    const results = await Promise.all(
      ids.map(async (id) => {
        try {
          return { id, ok: await markNotificationAsRead(id, recipientId) };
        } catch {
          return { id, ok: false };
        }
      })
    );

    invalidateNotificationsForUser(recipientId);
    if (principal !== principalRef.current) return { failedIds: [] };
    const failedIds = results.filter(result => !result.ok).map(result => result.id);
    if (failedIds.length === 0) {
      fetchNotifications({ force: true });
      return { failedIds };
    }

    const failedIdSet = new Set(failedIds);
    setNotifications((previous) => previous.map((notification) => {
      if (!failedIdSet.has(notification.id) || !previousReadById.has(notification.id)) {
        return notification;
      }
      return { ...notification, read: previousReadById.get(notification.id) };
    }));

    fetchNotifications({ force: true });
    return { failedIds };
  }, [fetchNotifications, notifications, recipientId]);

  const handleMarkRead = useCallback(async (notificationId) => {
    const principal = principalRef.current;
    setMutationError(null);
    const { failedIds } = await markNotificationsReadOptimistically([notificationId]);
    if (principal !== principalRef.current) return;
    if (failedIds.length > 0) {
      setMutationError('This notification could not be marked as read. Try again.');
    }
  }, [markNotificationsReadOptimistically]);

  const handleMarkAllRead = useCallback(async () => {
    if (markingAll) return;
    const principal = principalRef.current;

    const unreadIds = notifications
      .filter((notification) => !notification.read)
      .map((notification) => notification.id);
    if (unreadIds.length === 0) return;

    setMutationError(null);
    setMarkingAll(true);
    try {
      const { failedIds } = await markNotificationsReadOptimistically(unreadIds);
      if (principal === principalRef.current && failedIds.length > 0) {
        setMutationError('Some notifications could not be marked as read. Try again.');
      }
    } finally {
      if (principal === principalRef.current) setMarkingAll(false);
    }
  }, [markNotificationsReadOptimistically, markingAll, notifications]);

  const handleRetryNotifications = useCallback(() => {
    fetchNotifications({ force: true });
  }, [fetchNotifications]);

  const handleOpenNotification = useCallback((destination) => {
    setIsOpen(false);
    navigate(destination);
  }, [navigate]);

  const toggleNotifications = useCallback(() => {
    const nextOpen = !isOpen;
    setIsOpen(nextOpen);
    if (nextOpen) fetchNotifications({ force: true });
  }, [fetchNotifications, isOpen]);

  return {
    fetchNotifications,
    handleDismiss,
    handleMarkAllRead,
    handleMarkRead,
    handleOpenNotification,
    handleRetryNotifications,
    isMobile: usesCompactNavigation,
    isOpen,
    loadError,
    loading,
    markingAll,
    mutationError,
    notifications,
    setIsOpen,
    toggleNotifications,
    unreadCount,
    unreadCountExact,
    loadedUnreadCount,
  };
};
