import { supabase } from '../lib/supabase';
import { isValidUUID } from '../lib/utils';

export const NotificationTypes = {
  AMBULANCE: 'ambulance',
  DOCTOR: 'doctor',
  HOSPITAL: 'hospital',
  USER: 'user',
  VISIT: 'visit',
  EMERGENCY: 'emergency',
  VERIFICATION: 'verification',
  NEWS: 'news',
};

export const NotificationActions = {
  CREATED: 'created',
  UPDATED: 'updated',
  DELETED: 'deleted',
  VERIFIED: 'verified',
  REJECTED: 'rejected',
  ASSIGNED: 'assigned',
  COMPLETED: 'completed',
  CANCELLED: 'cancelled',
  PUBLISHED: 'published',
  UNPUBLISHED: 'unpublished',
};

export const ActionConfig = {
  [NotificationTypes.AMBULANCE]: {
    [NotificationActions.CREATED]: { label: 'Ambulance Added', icon: 'Ambulance', color: 'success' },
    [NotificationActions.UPDATED]: { label: 'Ambulance Updated', icon: 'Ambulance', color: 'info' },
    [NotificationActions.DELETED]: { label: 'Ambulance Removed', icon: 'Trash2', color: 'destructive' },
  },
  [NotificationTypes.DOCTOR]: {
    [NotificationActions.CREATED]: { label: 'Doctor Added', icon: 'Stethoscope', color: 'success' },
    [NotificationActions.UPDATED]: { label: 'Doctor Updated', icon: 'Stethoscope', color: 'info' },
    [NotificationActions.DELETED]: { label: 'Doctor Removed', icon: 'Trash2', color: 'destructive' },
  },
  [NotificationTypes.HOSPITAL]: {
    [NotificationActions.CREATED]: { label: 'Hospital Added', icon: 'Building2', color: 'success' },
    [NotificationActions.UPDATED]: { label: 'Hospital Updated', icon: 'Building2', color: 'info' },
    [NotificationActions.DELETED]: { label: 'Hospital Removed', icon: 'Trash2', color: 'destructive' },
  },
  [NotificationTypes.USER]: {
    [NotificationActions.CREATED]: { label: 'User Added', icon: 'Users', color: 'success' },
    [NotificationActions.UPDATED]: { label: 'User Updated', icon: 'Users', color: 'info' },
    [NotificationActions.DELETED]: { label: 'User Removed', icon: 'Trash2', color: 'destructive' },
  },
  [NotificationTypes.VISIT]: {
    [NotificationActions.CREATED]: { label: 'Visit Scheduled', icon: 'Calendar', color: 'success' },
    [NotificationActions.UPDATED]: { label: 'Visit Updated', icon: 'Calendar', color: 'info' },
    [NotificationActions.COMPLETED]: { label: 'Visit Completed', icon: 'CheckCircle', color: 'success' },
    [NotificationActions.CANCELLED]: { label: 'Visit Cancelled', icon: 'XCircle', color: 'destructive' },
  },
  [NotificationTypes.EMERGENCY]: {
    [NotificationActions.CREATED]: { label: 'Emergency Request', icon: 'AlertTriangle', color: 'destructive' },
    [NotificationActions.ASSIGNED]: { label: 'Emergency Assigned', icon: 'Zap', color: 'warning' },
    [NotificationActions.COMPLETED]: { label: 'Emergency Resolved', icon: 'CheckCircle', color: 'success' },
    [NotificationActions.CANCELLED]: { label: 'Emergency Cancelled', icon: 'XCircle', color: 'destructive' },
  },
  [NotificationTypes.VERIFICATION]: {
    [NotificationActions.CREATED]: { label: 'Verification Pending', icon: 'Clock', color: 'warning' },
    [NotificationActions.VERIFIED]: { label: 'Verification Approved', icon: 'CheckCircle', color: 'success' },
    [NotificationActions.REJECTED]: { label: 'Verification Rejected', icon: 'XCircle', color: 'destructive' },
  },
  [NotificationTypes.NEWS]: {
    [NotificationActions.CREATED]: { label: 'News Article Created', icon: 'Newspaper', color: 'success' },
    [NotificationActions.UPDATED]: { label: 'News Article Updated', icon: 'Newspaper', color: 'info' },
    [NotificationActions.DELETED]: { label: 'News Article Deleted', icon: 'Trash2', color: 'destructive' },
    [NotificationActions.PUBLISHED]: { label: 'News Article Published', icon: 'Eye', color: 'success' },
    [NotificationActions.UNPUBLISHED]: { label: 'News Article Unpublished', icon: 'EyeOff', color: 'warning' },
  },
};

export const createNotification = async (type, action, targetId, metadata = {}) => {
  if (!ActionConfig[type]?.[action]) return null;
  // Workflow RPCs and database hooks own canonical notification creation.
  // Console clients retain read and read-state access only.
  return null;
};

export const subscribeToNotifications = (userId, callback) => {
  const channel = supabase
    .channel(`notifications:user=${userId}`)
    .on(
      'postgres_changes',
      {
        event: '*',
        schema: 'public',
        table: 'notifications',
        filter: `user_id=eq.${userId}`,
      },
      callback
    )
    .subscribe();

  return () => supabase.removeChannel(channel);
};

export const markNotificationAsRead = async (notificationId, userId) => {
  try {
    if (!isValidUUID(notificationId) || !isValidUUID(userId)) return false;

    const { error } = await supabase
      .from('notifications')
      .update({ read: true })
      .eq('id', notificationId)
      .eq('user_id', userId)
      .is('dismissed_at', null);

    if (error) throw error;
    // PostgREST may return no error for a policy-filtered zero-row update.
    // Confirm the recipient's exact row rather than claiming success.
    const { data, error: readError } = await supabase
      .from('notifications')
      .select('id, user_id, read')
      .eq('id', notificationId)
      .eq('user_id', userId);
    if (readError) throw readError;
    return Boolean(data?.some((row) => row.id === notificationId && row.user_id === userId && row.read === true));
  } catch (error) {
    console.error('Error marking notification as read:', error);
    return false;
  }
};

export const dismissNotifications = async (notificationIds, userId) => {
  try {
    const ids = [...new Set(
      (Array.isArray(notificationIds) ? notificationIds : [notificationIds])
        .filter(isValidUUID)
    )];
    if (!isValidUUID(userId) || ids.length === 0) return false;

    const now = new Date().toISOString();
    const { error } = await supabase
      .from('notifications')
      .update({ dismissed_at: now, updated_at: now })
      .eq('user_id', userId)
      .in('id', ids)
      .is('dismissed_at', null);

    if (error) throw error;
    const { data, error: readError } = await supabase
      .from('notifications')
      .select('id, user_id, dismissed_at')
      .eq('user_id', userId)
      .in('id', ids);
    if (readError) throw readError;
    const received = new Set((data || []).filter((row) => row.user_id === userId && row.dismissed_at).map((row) => row.id));
    return ids.every((id) => received.has(id));
  } catch (error) {
    console.error('Error clearing notifications:', error);
    return false;
  }
};

export const getNotifications = async (userId, limit = 50, read = null, options = {}) => {
  try {
    if (!isValidUUID(userId)) return [];

    let query = supabase
      .from('notifications')
      .select('*')
      .eq('user_id', userId)
      .is('dismissed_at', null)
      .order('created_at', { ascending: false })
      .limit(limit);

    if (read !== null) {
      query = query.eq('read', read);
    }

    const { data, error } = await query;

    if (error) throw error;
    return data || [];
  } catch (error) {
    if (!options?.quiet) {
      console.error('Error fetching notifications:', {
        userId,
        message: error?.message,
        code: error?.code,
        details: error?.details,
        hint: error?.hint,
        error
      });
    }
    throw error;
  }
};

// The 30-row inbox is a display window, not the recipient's unread total.
// Keep the badge truthful even when older unread events are not loaded.
export const getUnreadNotificationCount = async (userId) => {
  if (!isValidUUID(userId)) return null;
  const { count, error } = await supabase
    .from('notifications')
    .select('id', { count: 'exact', head: true })
    .eq('user_id', userId)
    .eq('read', false)
    .is('dismissed_at', null);
  if (error || !Number.isInteger(count) || count < 0) return null;
  return count;
};
