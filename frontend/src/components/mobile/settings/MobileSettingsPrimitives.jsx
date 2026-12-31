import React from 'react';
import { ChevronRight, ChevronDown, Loader2, Hash, Copy } from 'lucide-react';
import { toast } from 'sonner';
import { useFeedback } from '../../../hooks/useFeedback';

import { FEEDBACK_TYPES } from '../../../contexts/FeedbackContext';
import { TapCard } from '../canon/Tap';
import { GroupPanel, RowTrailingValue } from '../canon/GroupedList';

export const SettingsSection = ({ label, children, surface = "grouped" }) => (
  <section>
    <GroupPanel label={label} frosted={false} family="setting" surface={surface}>{children}</GroupPanel>
  </section>
);

export const SettingsActionRow = ({
  icon: Icon,
  title,
  detail,
  value,
  onClick,
  toneClass = 'bg-muted/40 text-muted-foreground',
  pending = false,
  disabled = false,
  destructive = false,
  disclosure = true,
  expanded, controls, valuePrimary = value != null,
}) => (
  <TapCard
    onClick={pending || disabled ? undefined : onClick}
    disabled={pending || disabled}
    feedbackVariant={destructive ? FEEDBACK_TYPES.DESTRUCTIVE : FEEDBACK_TYPES.CLICK}
    feedbackColor={destructive ? 'hsl(var(--destructive))' : 'hsl(var(--foreground))'}
    data-state={pending ? 'pending' : 'idle'}
    data-availability={disabled ? 'unavailable' : 'available'}
    aria-expanded={expanded}
    aria-controls={controls}
    aria-busy={pending}
    aria-disabled={disabled || undefined}
    className="flex min-h-[64px] w-full items-center gap-3 rounded-inner px-2 py-3 text-left transition-colors hover:bg-foreground/[0.05] dark:hover:bg-white/[0.06] focus-visible:bg-foreground/[0.05] active:bg-foreground/[0.06] disabled:opacity-70 dark:active:bg-white/[0.08]"
  >
    <span className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-icon identity-orb ${toneClass}`}>
      {pending ? <Loader2 className="h-4 w-4 animate-spin" /> : <Icon className="h-4 w-4" />}
    </span>
    <span className="min-w-0 flex-1">
      <span className={`block text-[15px] font-medium leading-5 ${destructive ? 'text-destructive' : 'text-foreground'}`}>
        {title}
      </span>
      {detail && <span className="mt-0.5 block text-xs leading-[17px] text-muted-foreground">{detail}</span>}
    </span>
    <RowTrailingValue primary={valuePrimary}>{value}</RowTrailingValue>
    {!pending && !disabled && !destructive && disclosure && typeof onClick === 'function' && (expanded === undefined ? <ChevronRight aria-hidden="true" className="h-4 w-4 shrink-0 text-muted-foreground/60" /> : <ChevronDown aria-hidden="true" className={`h-4 w-4 shrink-0 text-muted-foreground/60 transition-transform motion-reduce:transition-none ${expanded ? 'rotate-180' : ''}`} />)}
  </TapCard>
);

export const SettingsInfoRow = ({ icon: Icon, title, value, toneClass, valuePrimary = value != null }) => (
  <div className="flex min-h-[64px] items-center gap-3 px-2 py-3">
    <span className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-icon identity-orb ${toneClass}`}>
      <Icon className="h-4 w-4" />
    </span>
    <span className="min-w-0 flex-1">
      <span className="block text-[15px] font-medium leading-5 text-foreground">{title}</span>

    </span>
    <RowTrailingValue primary={valuePrimary}>{value}</RowTrailingValue>
  </div>
);

export const SettingsAccountIdRow = ({ displayId, profileId }) => {
  const { triggerSuccess } = useFeedback({ optional: true });
  const id = displayId || profileId;
  if (!id) return null;
  const copyId = async () => {
    try { await navigator.clipboard.writeText(id); triggerSuccess(); toast.success('Account ID copied'); }
    catch { toast.error('Could not copy account ID'); }
  };
  return <TapCard onClick={copyId} aria-label="Copy account ID" className="flex min-h-[64px] w-full items-center gap-3 rounded-inner px-2 py-3 text-left transition-colors hover:bg-foreground/[0.05] dark:hover:bg-white/[0.06]">
    <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-icon identity-orb bg-muted/40 text-muted-foreground"><Hash className="h-4 w-4" /></span>
    <span className="min-w-0 flex-1 text-[15px] font-medium text-foreground">Account ID</span>
    <RowTrailingValue>{displayId || 'Copy'}</RowTrailingValue><Copy className="h-4 w-4 shrink-0 text-muted-foreground/60" aria-hidden="true" />
  </TapCard>;
};
