import React, { useId } from 'react';
import { FadingText } from '../ui/FadingText';
import { formatNotificationTime, notificationDate } from './notification-center/notificationPresentation';
export { formatNotificationTime } from './notification-center/notificationPresentation';
import { X } from 'lucide-react';
import { motion } from 'framer-motion';
import { resolveNotificationDestination, filterHospitalNotificationDestination, filterPaymentNotificationDestination } from './notificationRoutes';
import { useAuth } from '../../contexts/AuthContext';
import {
  Ambulance,
  Stethoscope,
  Building2,
  Users,
  Calendar,
  AlertTriangle,
  Zap,
  Trash2,
  CheckCircle,
  XCircle,
  Clock,
  Newspaper,
  Eye,
  EyeOff,
  Bell,
  CreditCard,
  Banknote,
  Car,
  MapPin,
  BedDouble,
  RefreshCw,
  MessageCircle,
} from 'lucide-react';

const IconMap = {
  Ambulance,
  Stethoscope,
  Building2,
  Users,
  Calendar,
  AlertTriangle,
  Zap,
  Trash2,
  CheckCircle,
  XCircle,
  Clock,
  Newspaper,
  Eye,
  EyeOff,
  // Canonical App RPCs use native icon names. Keep their event identity
  // instead of showing a generic bell for every backend-created event.
  'cash-outline': Banknote,
  'card-outline': CreditCard,
  'car-outline': Car,
  'alert-circle-outline': AlertTriangle,
  'refresh-outline': RefreshCw,
  'location-outline': MapPin,
  'checkmark-circle-outline': CheckCircle,
  'close-circle-outline': XCircle,
  'bed-outline': BedDouble,
  'calendar-outline': Calendar,
  'chatbubble-outline': MessageCircle,
};

// Tone map — literal palette only. The semantic tokens (primary/secondary/
// success/warning/info) all resolve to RED in this theme, so we never use them
// for tone. success -> emerald, info -> sky, warning -> amber, and only genuine
// danger (delete / cancel / emergency / reject) gets --destructive red.
const signalConfig = {
  success: { tile: 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-400', dot: 'bg-emerald-500' },
  info: { tile: 'bg-sky-500/15 text-sky-600 dark:text-sky-400', dot: 'bg-sky-500' },
  warning: { tile: 'bg-amber-500/15 text-amber-600 dark:text-amber-500', dot: 'bg-amber-500' },
  destructive: { tile: 'bg-destructive/15 text-destructive', dot: 'bg-destructive' },
};

const neutralTone = { tile: 'bg-muted/50 text-muted-foreground', dot: 'bg-foreground/40' };

export const NotificationCard = ({
  notification,
  now = Date.now(),
  onDismiss,
  onMarkRead,
  onOpenNotification,
  grouped = false,
}) => {
  const messageId = useId();
  const IconComponent = IconMap[notification.icon] || Bell;
  const tone = signalConfig[notification.color === 'danger' ? 'destructive' : notification.color] || neutralTone;
  const isUnread = !notification.read;
  const displayTime = notificationDate(notification);
  const relativeTime = formatNotificationTime(displayTime, now);
  const { profile } = useAuth();
  const destination = filterPaymentNotificationDestination(filterHospitalNotificationDestination(resolveNotificationDestination(notification), profile), profile);
  const canActivate = isUnread || Boolean(destination);


  const handleActivate = () => {
    if (isUnread) onMarkRead(notification.id);
    if (destination) onOpenNotification(destination);
  };

  // Standalone rows carry their own surface + unread/read tone; grouped rows are
  // transparent and inherit the shared panel surface (tone lives in the pill).
  const standaloneSurface = isUnread ? 'surface-group' : 'surface-card';

  const row = (
    <div className="group relative overflow-visible">
    <div
      role={canActivate ? 'button' : undefined}
      tabIndex={canActivate ? 0 : undefined}
      aria-label={destination ? `Open ${notification.title || 'notification'}` : (isUnread ? 'Mark notification as read' : undefined)}
      aria-describedby={canActivate && notification.message ? messageId : undefined}
      onClick={handleActivate}
      onKeyDown={(event) => {
        if (event.key === 'Enter' || event.key === ' ') {
          event.preventDefault();
          handleActivate();
        }
      }}
      className={`relative w-full rounded-inner px-3.5 py-4 transition-colors ${canActivate ? 'cursor-pointer hover:bg-foreground/[0.05] dark:hover:bg-white/[0.06]' : ''}`}
    >
      <div className="flex items-center gap-3">
        {/* Circular icon well — type-tinted, pill radius. */}
        <div className={`flex h-11 w-11 flex-shrink-0 items-center justify-center rounded-pill identity-orb ${tone.tile}`}>
          <IconComponent className="h-5 w-5" />
        </div>

        {/* Title + message, tight. */}
        <div className="min-w-0 flex-1">
          <FadingText as="h3" title={notification.title} className="text-sm leading-5 font-medium text-foreground">{notification.title}</FadingText>
          <FadingText as="p" id={messageId} data-clc-subtext title={[relativeTime,notification.message].filter(Boolean).join(' · ')} className="mt-1 text-xs leading-[17px] text-muted-foreground">
            <span data-notification-time title={displayTime?.toLocaleString()}>{relativeTime}</span>{notification.message && <> · {notification.message}</>}
          </FadingText>
        </div>

        <div data-notification-trailing className="flex shrink-0 items-center gap-2">
          {isUnread&&<span className={`h-2 w-2 rounded-full ${tone.dot}`} aria-label="New"/>}
        </div>
      </div>
    </div>

      {/* Hover-only dismiss — never the primary layout. */}
      <button
        type="button"
        onClick={(event) => {
          event.stopPropagation();
          onDismiss(notification.id);
        }}
        aria-label="Dismiss notification"
        className="absolute -right-2 -top-2 z-20 flex h-8 w-8 aspect-square items-center justify-center rounded-full p-0 surface-control text-muted-foreground opacity-0 transition-opacity hover:bg-foreground/[0.08] dark:hover:bg-white/[0.10] hover:text-foreground focus-visible:opacity-100 group-hover:opacity-100 group-focus-within:opacity-100 [@media(hover:none)]:opacity-100"
      >
        <X className="h-3.5 w-3.5" />
      </button>
    </div>
  );

  return (
    <motion.div
      initial={{ opacity: 0, x: 16 }}
      animate={{ opacity: 1, x: 0 }}
      exit={{ opacity: 0, x: -16 }}
      transition={{ duration: 0.24 }}
    >
      {grouped ? (
        <>
          {row}
        </>
      ) : (
        <div
          className={`overflow-visible rounded-card surface-page-elevation ${standaloneSurface}`}
        >
          {row}
        </div>
      )}
    </motion.div>
  );
};
