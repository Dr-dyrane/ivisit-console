import React, { useId } from 'react';
import { FadingText } from '../ui/FadingText';
import { X, ChevronRight } from 'lucide-react';
import { motion } from 'framer-motion';
import { resolveNotificationDestination, filterHospitalNotificationDestination } from './notificationRoutes';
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

// Relative for recent events ("3h ago", "1d ago"), short date past a week.
// Pure — the caller passes an ISO/date value; we never read module-scope time.
export const formatNotificationTime = (value) => {
  if (!value) return '';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '';
  const diffMs = Date.now() - date.getTime();
  if (diffMs < 0) return date.toLocaleDateString();
  const minutes = Math.floor(diffMs / 60000);
  if (minutes < 1) return 'Just now';
  if (minutes < 60) return `${minutes}m ago`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.floor(hours / 24);
  if (days < 7) return `${days}d ago`;
  return date.toLocaleDateString();
};

export const NotificationCard = ({
  notification,
  onDismiss,
  onMarkRead,
  onOpenNotification,
  grouped = false,
  showDivider = false,
}) => {
  const messageId = useId();
  const IconComponent = IconMap[notification.icon] || Bell;
  const tone = signalConfig[notification.color] || neutralTone;
  const isUnread = !notification.read;
  const displayTime = notification.timestamp || notification.created_at;
  const { profile } = useAuth();
  const destination = filterHospitalNotificationDestination(resolveNotificationDestination(notification), profile);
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
          <FadingText as="p" id={messageId} title={notification.message} className="mt-0.5 text-xs leading-[17px] text-muted-foreground">
            {notification.message}
          </FadingText>
        </div>

        <div data-notification-trailing className="flex shrink-0 items-center gap-2">
          <span className="text-[11px] text-muted-foreground/70 tabular-nums">{formatNotificationTime(displayTime)}</span>
          {isUnread&&<span className={`h-2 w-2 rounded-full ${tone.dot}`} aria-label="New"/>}
          {destination&&<ChevronRight className="h-4 w-4 shrink-0 text-muted-foreground/50" aria-hidden="true"/>}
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
          {/* iOS grouped-list separator: the one sanctioned hairline (a tinted */}
          {/* fill div, never a drawn rule), indented past the icon well. */}
          {showDivider && (
            <div className="h-px bg-[hsl(var(--muted-foreground)/0.08)] ml-[60px]" aria-hidden="true" />
          )}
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
