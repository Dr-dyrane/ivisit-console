import React from 'react';
import { SpatialRecordGlyph } from '../../console/SpatialRecordGlyph';
import {
  AlertTriangle,
} from 'lucide-react';
import { MobileListRow } from '../canon';
import { RowTrailingValue, ROW_IDENTITY_TONES } from '../canon/GroupedList';
import { getSupportCompactIdentity } from '../../pages/support/supportTicketsModel';
import { formatRelativeTime } from '../../../utils/activityUtils';
import {
  categoryLabel,
} from './mobileSupportModel';

export const MobileSupportAtlasLayer = () => (
  <div className="pointer-events-none absolute inset-0 overflow-hidden bg-background console-atlas-ground">
    <div
      className="absolute inset-0 opacity-[0.28] dark:opacity-[0.22]"
      style={{
        backgroundImage:
          'linear-gradient(118deg, transparent 0 46%, hsl(var(--foreground) / 0.055) 46% 49%, transparent 49%), linear-gradient(32deg, transparent 0 42%, hsl(var(--foreground) / 0.045) 42% 45%, transparent 45%), linear-gradient(154deg, transparent 0 64%, hsl(var(--primary) / 0.07) 64% 67%, transparent 67%)',
        backgroundSize: '250px 178px, 330px 236px, 410px 276px',
        backgroundPosition: '18px 10px, -72px 48px, 16% 38%',
      }}
    />
    <div
      className="absolute inset-0"
      style={{
        background:
          'radial-gradient(circle at 20% 32%, hsl(var(--primary) / 0.10), transparent 28%), radial-gradient(circle at 82% 62%, hsl(var(--foreground) / 0.055), transparent 26%), linear-gradient(180deg, hsl(var(--background) / 0.18), hsl(var(--background)) 92%)',
      }}
    />
  </div>
);

export const MobileSupportTicketRow = ({ ticket, onOpen }) => {
  const identity = getSupportCompactIdentity(ticket);
  const Marker = identity.marker;
  const activityDate = [ticket.updated_at,ticket.created_at].find(value=>value && Number.isFinite(Date.parse(value)));
  const age = activityDate ? formatRelativeTime(activityDate) : null;

  return (
    <MobileListRow
      item={ticket}
      dataAttr="data-mobile-support-row"
      onOpen={onOpen}
      ariaLabel={[ticket.subject || 'Support request', categoryLabel(ticket.category), identity.status, identity.elevatedPriority, activityDate ? 'Ticket activity '+new Date(activityDate).toLocaleString() : null].filter(Boolean).join(', ')}
      orbClass={ROW_IDENTITY_TONES[identity.category.tone]}
      iconNode={<SpatialRecordGlyph kind="support" icon={identity.category.icon} size={38}/>} spatialIdentity iconSize={38}
      orbMarker={{status: identity.markerKey, label: identity.markerLabel, className: ROW_IDENTITY_TONES[identity.markerTone], icon: <Marker size={11} strokeWidth={2.7}/>}}
      title={ticket.subject || `Ticket ${String(ticket.id || '').slice(0, 8)}`}
      roomy fadeOverflow titleClassName="!text-sm"
      trailing={<RowTrailingValue label={activityDate ? `Ticket activity ${new Date(activityDate).toLocaleString()}` : undefined}>{age}</RowTrailingValue>}
      showStatusRail={false}
    />
  );
};

export const MobileSupportNotices = ({
  convergenceMessage,
  errorMessage,
  hasRows,
  onRetry,
}) => (
  <>
    {convergenceMessage && (
      <div
        role="status"
        className="rounded-card bg-amber-500/10 p-4 text-amber-900 dark:text-amber-100"
        data-testid="mobile-support-create-convergence-warning"
      >
        <div className="flex items-start gap-2">
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
          <div className="min-w-0">
            <p className="text-sm font-semibold">Request saved</p>
            <p className="mt-1 text-xs leading-5 text-amber-900/75 dark:text-amber-100/75">
              {convergenceMessage}
            </p>
          </div>
        </div>
        {onRetry && (
          <button
            type="button"
            onClick={onRetry}
            className="mt-3 h-9 rounded-inner bg-amber-500/10 px-4 text-xs font-semibold text-amber-900 transition-colors hover:bg-amber-500/15 active:scale-[0.96] dark:text-amber-100"
          >
            Refresh
          </button>
        )}
      </div>
    )}

    {errorMessage && !convergenceMessage && hasRows && (
      <div
        className="rounded-card bg-destructive/10 p-4 text-destructive"
        data-testid="mobile-support-degraded-state"
      >
        <p className="text-sm font-semibold">Support did not refresh</p>
        <p className="mt-1 text-xs text-destructive/75">Showing the last loaded support rows.</p>
        {onRetry && (
          <button
            type="button"
            onClick={onRetry}
            className="mt-3 h-9 rounded-inner bg-destructive/10 px-4 text-xs font-semibold text-destructive transition-colors hover:bg-destructive/15 active:scale-[0.96]"
          >
            Try again
          </button>
        )}
      </div>
    )}
  </>
);
