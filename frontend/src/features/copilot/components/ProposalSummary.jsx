import React, { useState } from 'react';
import { ArrowRight, Check, ChevronDown, Copy, Loader2, Sparkles, Hospital, Bed, Ambulance, BadgeCheck, Shield, Clock, AlertCircle, Circle, Activity, Wifi, Users, ClipboardList, FileCheck, CreditCard, MapPin, CheckCheck } from 'lucide-react';
import { Button } from '../../../components/ui/button';
import { GroupPanel, Hairline, MetricRow, ROW_IDENTITY_TONES } from '../../../components/mobile/canon/GroupedList';
import { revealOnDetailsOpen } from '../../../utils/revealDisclosure';
import { InfoDisclosure } from '../../../components/console/InfoDisclosure';
import { WorkflowTapButton } from '../../../components/mobile/canon/WorkflowTapButton';
import { getCopilotCommand } from '../registry/copilotCommandRegistry';
import { bedIdentity, facilityIdentity, fleetIdentity } from '../../../components/modals/hospital/hospitalIdentity';
import { navigationIdentity } from '../../../config/navigationIdentity';

const STATUS_META = {
  neutral: { label: null, className: '' },
  ready: {
    label: 'Confirmed',
    className: 'bg-emerald-500/10 text-emerald-700 dark:text-emerald-300',
  },
  attention: {
    label: 'Review',
    className: 'bg-amber-500/10 text-amber-800 dark:text-amber-300',
  },
  blocked: {
    label: 'Blocked',
    className: 'bg-destructive/10 text-destructive',
  },
  critical: {
    label: 'Urgent',
    className: 'bg-destructive/10 text-destructive',
  },
};

const evidenceIdentity = {
  'Matching hospitals':{icon:Hospital,tone:'success'}, Available:{icon:Hospital,tone:'success'},
  Busy:{icon:Clock,tone:'warning'}, Full:{icon:AlertCircle,tone:'danger'}, 'Other status':{icon:Circle,tone:'muted'},
  'Available beds · current page':{icon:Bed,tone:'warning'}, 'Reported ambulances · current page':{icon:Ambulance,tone:'primary'},
  Verified:{icon:BadgeCheck,tone:'success'}, 'Not verified':{icon:Shield,tone:'muted'},
  'Dashboard status':{icon:Activity,tone:'muted'}, 'Data connection':{icon:Wifi,tone:'muted'},
  'Lifecycle status':{icon:Activity,tone:'muted'}, 'Next available action':{icon:ClipboardList,tone:'primary'},
  'Patient arrival':{icon:CheckCheck,tone:'success'}, Payment:{icon:CreditCard,tone:'muted'}, Responder:{icon:Ambulance,tone:'primary'}, Destination:{icon:MapPin,tone:'muted'},
  Requests:{icon:ClipboardList,tone:'primary'}, Approvals:{icon:FileCheck,tone:'primary'}, Staff:{icon:Users,tone:'muted'},
};
const CompactEvidence = ({item})=>{
  const status=STATUS_META[item.status]||STATUS_META.neutral;
  return <MetricRow data-copilot-evidence={item.label} label={item.label} value={item.value??null}
    hint={item.description} {...evidenceIdentity[item.label]}
    status={status.label&&<span className={`mt-1 inline-flex rounded-pill px-2 py-1 text-[10px] font-semibold leading-none ${status.className}`}>{status.label}</span>}/>;
};

const EvidenceCard = ({ item, mobile=false }) => {
  const status = STATUS_META[item.status] || STATUS_META.neutral;
  const [copyState, setCopyState] = useState('idle');

  const copyLocalDraft = async () => {
    const clipboard = typeof navigator !== 'undefined' ? navigator.clipboard : null;
    if (!clipboard?.writeText || !item.copyText) {
      setCopyState('unavailable');
      return;
    }

    try {
      await clipboard.writeText(item.copyText);
      setCopyState('copied');
    } catch {
      setCopyState('unavailable');
    }
  };

  if(mobile&&!item.copyText&&String(item.value??'').length<=48)return <CompactEvidence item={item}/>;
  const EvidenceContainer=mobile?'dl':'div';
  return (
    <EvidenceContainer className={mobile?"min-w-0 px-2 py-3":"min-w-0 rounded-inner bg-muted/35 p-3.5"}>
      <div className="flex min-w-0 items-start justify-between gap-2">
        <dt className="min-w-0 text-xs font-medium leading-5 text-muted-foreground">
          {item.label}
        </dt>
        {status.label && (
          <span
            className={`inline-flex shrink-0 rounded-pill px-2 py-1 text-[10px] font-semibold leading-none ${status.className}`}
          >
            {status.label}
          </span>
        )}
      </div>
      {item.value !== undefined && (
        <dd className="mt-1.5 min-w-0 max-w-full whitespace-pre-wrap text-sm font-medium leading-5 text-foreground [overflow-wrap:anywhere]">
          {item.value}
        </dd>
      )}
      {item.description && (
        <dd className="mt-1.5 min-w-0 text-xs leading-5 text-muted-foreground [overflow-wrap:anywhere]">
          {item.description}
        </dd>
      )}
      {item.copyText && (
        <dd className="mt-3 flex flex-wrap items-center gap-2">
          <Button
            type="button"
            variant="ghost"
            onClick={copyLocalDraft}
            className="h-9 rounded-button bg-background/70 px-3 text-xs font-semibold text-foreground transition-all hover:bg-foreground/10 focus-visible:bg-foreground/10 active:scale-[0.98]"
            aria-live="polite"
          >
            {copyState === 'copied' ? <Check className="mr-1.5 h-3.5 w-3.5" /> : <Copy className="mr-1.5 h-3.5 w-3.5" />}
            {copyState === 'copied' ? 'Copied locally' : 'Copy draft'}
          </Button>
          {copyState === 'unavailable' && (
            <span className="text-xs text-destructive" role="status">Copy is unavailable in this browser.</span>
          )}
        </dd>
      )}
    </EvidenceContainer>
  );
};

const WorkflowActions = ({
  actions,
  mobile=false,
  pendingAction,
  isExecuting,
  executionError,
  onPrepareAction,
  onCancelAction,
  onConfirmAction,
}) => {
  if (!actions?.length) return null;

  if (pendingAction) {
    return (
      <section className="rounded-card bg-primary/8 p-4" aria-label="Confirm Copilot action">
        <div className="flex items-start gap-3">
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-icon bg-primary/12 text-primary">
            <Sparkles className="h-4 w-4" />
          </span>
          <div className="min-w-0">
            <p className="text-sm font-semibold text-foreground">{pendingAction.label}</p>
            <p className="mt-1 text-xs leading-5 text-muted-foreground">
              Copilot will open this workflow. You will review any changes there.
            </p>
          </div>
        </div>
        {executionError && (
          <p className="mt-3 rounded-inner bg-destructive/10 px-3 py-2 text-xs text-destructive" role="alert">
            This workflow could not be opened. Try again.
          </p>
        )}
        <div className="mt-4 flex flex-col gap-2">
          <Button
            type="button"
            onClick={onConfirmAction}
            disabled={isExecuting}
            aria-busy={isExecuting}
            className="min-h-11 rounded-button bg-foreground text-background hover:bg-foreground/90 text-sm font-normal"
          >
            {isExecuting ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : null}
            {isExecuting ? 'Opening' : 'Open workflow'}
          </Button>
          <Button
            type="button"
            variant="ghost"
            onClick={onCancelAction}
            disabled={isExecuting}
            className="h-10 rounded-button bg-muted/35 text-sm font-semibold text-muted-foreground hover:bg-foreground/10 hover:text-foreground"
          >
            Back
          </Button>

        </div>
      </section>
    );
  }

  if(mobile) return <section aria-label="Prepared actions">
    <GroupPanel label="Next steps" count={null}>
      {actions.map((action,index)=>{
        const destination=getCopilotCommand(action.command?.id)?.destination?.split('?')[0];
        const hospitalIdentities={'manage.beds':bedIdentity('all'),'manage.hospital_pricing':facilityIdentity.price_range,'manage.hospital_fleet':fleetIdentity.unit};
        const identity=hospitalIdentities[action.id]||(destination?navigationIdentity(destination):{icon:Sparkles,tone:'muted'});
        const Icon=identity.icon;
        return <React.Fragment key={action.id}>
          {index>0&&<Hairline inset={56}/>}
          <WorkflowTapButton row variant="ghost" onClick={()=>onPrepareAction?.(action)}
            disabled={action.availability!=='available'} title={action.availability==='available'?undefined:action.reason}
            className="flex h-auto min-h-[54px] w-full items-center justify-start gap-3 px-2 py-2 text-left whitespace-normal rounded-inner hover:bg-foreground/[0.06] hover:text-foreground">
            <span className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-pill ${ROW_IDENTITY_TONES[identity.tone]}`}><Icon className="h-4 w-4" aria-hidden="true"/></span>
            <span className="min-w-0 flex-1 text-sm font-medium text-foreground">{action.label}</span>
            <ArrowRight className="h-4 w-4 shrink-0 text-muted-foreground" aria-hidden="true"/>
          </WorkflowTapButton>
        </React.Fragment>;
      })}
    </GroupPanel>
  </section>;

  return (
    <section className="space-y-2" aria-label="Prepared actions">
      <p className="px-1 text-[10px] font-semibold uppercase tracking-[0.16em] text-muted-foreground">
        Next steps
      </p>
      {actions.map((action) => (
        <button
          key={action.id}
          type="button"
          onClick={() => onPrepareAction?.(action)}
          disabled={action.availability !== 'available'}
          title={action.availability === 'available' ? undefined : action.reason}
          className="group flex w-full items-center gap-3 rounded-inner bg-muted/28 p-3 text-left text-muted-foreground transition-all hover:bg-foreground/10 hover:text-foreground focus-visible:bg-foreground/10 focus-visible:text-foreground active:bg-foreground/15 disabled:cursor-not-allowed disabled:opacity-50"
        >
          <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-icon bg-background/70 text-primary">
            <Sparkles className="h-3.5 w-3.5" />
          </span>
          <span className="min-w-0 flex-1">
            <span className="block text-sm font-semibold text-foreground">{action.label}</span>
            {action.description && (
              <span className="mt-0.5 block text-xs leading-5">{action.description}</span>
            )}
          </span>
          <ArrowRight className="h-4 w-4 shrink-0 transition-transform group-hover:translate-x-0.5" />
        </button>
      ))}
    </section>
  );
};

export const ProposalSummary = ({
  proposal,
  mobile=false,
  isPreparing,
  error,
  pendingAction,
  isExecuting = false,
  executionError,
  onRetry,
  onPrepareAction,
  onCancelAction,
  onConfirmAction,
}) => {
  if (isPreparing) {
    return (
      <div className="space-y-3" aria-live="polite" aria-busy="true">
        <div className="h-5 w-3/5 animate-pulse rounded-inner bg-muted" />
        <div className="h-4 w-full animate-pulse rounded-inner bg-muted" />
        <div className="h-4 w-4/5 animate-pulse rounded-inner bg-muted" />
      </div>
    );
  }

  if (error) {
    return (
      <div className="space-y-2" role="alert">
        <p className="text-sm font-medium text-foreground">Copilot is unavailable right now.</p>
        <p className="text-sm leading-relaxed text-muted-foreground">Try again shortly.</p>
        {onRetry && (
          <Button
            type="button"
            variant="ghost"
            onClick={onRetry}
            className="h-10 rounded-button bg-muted/35 px-4 text-sm font-semibold text-foreground transition-all hover:bg-foreground/10 focus-visible:bg-foreground/10 active:scale-[0.98]"
          >
            Try again
          </Button>
        )}
      </div>
    );
  }

  if (!proposal) return null;
  const evidence = proposal.evidence || [];
  const immediate = [];
  const additional = [];
  evidence.forEach((item, index) => {
    if(mobile&&item.label==="Data connection"&&item.value==="Live")return;
    // Never hide a warning, urgent signal or confirmation.
    if (index < 2 || ['attention','blocked','critical','ready'].includes(item.status)) immediate.push({item,index});
    else additional.push({item,index});
  });

  const prioritizeActions=proposal.actionId==='emergency.explain_next_action'||(mobile&&proposal.suggestedActions?.some(action=>['manage.beds','manage.hospital_pricing','manage.hospital_fleet'].includes(action.id)));
  const workflowActions=<WorkflowActions
        actions={proposal.suggestedActions}
        mobile={mobile}
        pendingAction={pendingAction}
        isExecuting={isExecuting}
        executionError={executionError}
        onPrepareAction={onPrepareAction}
        onCancelAction={onCancelAction}
        onConfirmAction={onConfirmAction}
      />;
  return (
    <div className="space-y-5" aria-live="polite">
      <div className="space-y-2">
        <p className="text-lg font-medium text-foreground">{proposal.title}</p>
        {(!mobile||!/^\d+ details? to review\.$/.test(proposal.summary))&&<p className="text-sm leading-relaxed text-muted-foreground">{proposal.summary}</p>}
      </div>

      {prioritizeActions&&workflowActions}

      {immediate.length > 0 && (mobile ?
        <GroupPanel label="Key details" count={null}>
          <div aria-label="Key details">
            {immediate.map(({item,index},i) => <React.Fragment key={`${item.label}-${index}`}>{i>0&&<Hairline inset={56}/>}<EvidenceCard mobile item={item}/></React.Fragment>)}
          </div>
        </GroupPanel> :
        <dl className="space-y-2" aria-label="Key details">
          {immediate.map(({item,index}) => <EvidenceCard key={`${item.label}-${index}`} item={item} />)}
        </dl>
      )}

      {!prioritizeActions&&workflowActions}

      {additional.length > 0 && (mobile ? <InfoDisclosure label={`More details (${additional.length})`}><div aria-label="More details">{additional.map(({item,index},i)=><React.Fragment key={`${item.label}-${index}`}>{i>0&&<Hairline inset={56}/>}<EvidenceCard mobile item={item}/></React.Fragment>)}</div></InfoDisclosure> :
        <details onToggle={revealOnDetailsOpen} className="rounded-card bg-muted/20 px-3.5 py-2.5">
          <summary data-interactive-row className="rounded-inner flex min-h-11 cursor-pointer items-center justify-between text-sm font-medium text-foreground">
            More details ({additional.length}) <ChevronDown className="h-4 w-4" aria-hidden="true" />
          </summary>
          <dl data-disclosure-content className="space-y-2 pb-1">
            {additional.map(({item,index}) => <EvidenceCard key={`${item.label}-${index}`} mobile={mobile} item={item} />)}
          </dl>
        </details>
      )}

    </div>
  );
};
