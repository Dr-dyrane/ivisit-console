import React, { useState } from 'react';
import { ArrowRight, Check, ChevronDown, Copy, Loader2, Sparkles } from 'lucide-react';
import {IviMark} from './IviMark';
import { TapButton } from '../../../components/mobile/canon/Tap';
import { COPILOT_ACTION_IDS } from '../model/copilotContracts';
import { Button } from '../../../components/ui/button';
import { GROUP_PANEL_FROSTED, GroupPanel, MetricRow, ROW_IDENTITY_TONES } from '../../../components/mobile/canon/GroupedList';
import { revealOnDetailsOpen } from '../../../utils/revealDisclosure';
import { InfoDisclosure } from '../../../components/console/InfoDisclosure';
import { WorkflowTapButton } from '../../../components/mobile/canon/WorkflowTapButton';
import { getCopilotCommand } from '../registry/copilotCommandRegistry';
import { bedIdentity, facilityIdentity, fleetIdentity, copilotEvidenceIdentity } from '../../../constants/recordIdentity';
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

const CompactEvidence = ({item})=>{
  const status=STATUS_META[item.status]||STATUS_META.neutral;
  return <MetricRow data-copilot-evidence={item.label} label={item.label} value={item.value??null}
    hint={item.description} stacked={Boolean(item.description) || String(item.value??'').length>12} {...copilotEvidenceIdentity[item.label]}
    status={status.label&&<span className={`mt-1 inline-flex rounded-pill px-2 py-1 text-[10px] font-semibold leading-none ${status.className}`}>{status.label}</span>}/>;
};

export const EvidenceCard = ({ item, mobile=false }) => {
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

// Today already has a conversation heading. Keep the shared surface without
// inserting another heading between the answer and its supporting rows.
const SummaryGroup = ({ today, family, label, children }) => today
  ? <div data-row-family={family} className={GROUP_PANEL_FROSTED}>{children}</div>
  : <GroupPanel family={family} label={label} count={null}>{children}</GroupPanel>;

const WorkflowActions = ({
  actions,
  today=false,
  mobile=false,
  pendingAction,
  isExecuting,
  executionError,
  onPrepareAction,
  onCancelAction,
  onConfirmAction,
}) => {
  const [showMore,setShowMore]=useState(false);
  if (!actions?.length) return null;
  const limit=today ? 1 : 4;
  const primary = today && actions.find(action => action.availability === 'available');
  const ordered = primary ? [primary, ...actions.filter(action => action !== primary)] : actions;
  const visible = showMore ? ordered : ordered.slice(0, limit);
  const groups=Array.from({length:Math.ceil(visible.length/4)},(_,index)=>visible.slice(index*4,index*4+4));

  if (pendingAction) {
    return (
      <section className="rounded-card bg-primary/8 p-4" aria-label="Confirm Ivi action">
        <div className="flex items-start gap-3">
          <IviMark size={36}/>
          <div className="min-w-0">
            <p className="text-sm font-semibold text-foreground">{pendingAction.label}</p>
            <p className="mt-1 text-xs leading-5 text-muted-foreground">
              Ivi will open this workflow. You will review any changes there.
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

  if(mobile) return <section aria-label="Prepared actions" aria-busy={isExecuting}>
    {executionError&&<p role="alert" className="px-2 text-sm text-destructive">This workflow could not be opened. Try again.</p>}
    {groups.map((group,index)=><SummaryGroup key={index} today={today} family="navigation" label={index===0?"Next steps":undefined}>
      {group.map((action)=>{
        const destination=getCopilotCommand(action.command?.id)?.destination?.split('?')[0];
        const hospitalIdentities={'manage.beds':bedIdentity('all'),'manage.hospital_pricing':facilityIdentity.price_range,'manage.hospital_fleet':fleetIdentity.unit};
        const identity=hospitalIdentities[action.id]||(destination?navigationIdentity(destination):{icon:Sparkles,tone:'muted'});
        const Icon=identity.icon;
        return <React.Fragment key={action.id}>
          <WorkflowTapButton row variant="ghost" onClick={()=>onPrepareAction?.(action)}
            disabled={isExecuting||action.availability!=='available'} title={action.availability==='available'?undefined:action.reason}
            className="flex h-auto min-h-[54px] w-full items-center justify-start gap-3 px-2 py-2 text-left whitespace-normal rounded-inner hover:bg-foreground/[0.06] hover:text-foreground">
            <span className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-pill identity-orb ${ROW_IDENTITY_TONES[identity.tone]}`}><Icon className="h-4 w-4" aria-hidden="true"/></span>
            <span className="min-w-0 flex-1 text-sm font-medium text-foreground">
              {action.label}
              {today && action.availability !== 'available' && action.reason &&
                <span className="block text-xs font-normal text-muted-foreground">{action.reason}</span>}
            </span>
            <ArrowRight className="h-4 w-4 shrink-0 text-muted-foreground" aria-hidden="true"/>
          </WorkflowTapButton>
        </React.Fragment>;
      })}
    </SummaryGroup>)}
    {actions.length>limit&&<Button type="button" variant="ghost" aria-expanded={showMore} className="w-full min-h-11 text-sm" onClick={()=>setShowMore(!showMore)}>
      {showMore?'Show fewer':(today?'More actions':'See more')+' ('+(actions.length-limit)+')'}
      <ChevronDown size={16} aria-hidden="true" className={showMore?'rotate-180':''}/>
    </Button>}
  </section>;

  return (
    <section className="space-y-2" aria-label="Prepared actions">
      <p className="px-1 text-[10px] font-semibold uppercase tracking-[0.16em] text-muted-foreground">
        Next steps
      </p>
      {visible.map((action) => (
        <button
          key={action.id}
          type="button"
          onClick={() => onPrepareAction?.(action)}
          disabled={isExecuting||action.availability !== 'available'}
          title={action.availability === 'available' ? undefined : action.reason}
          className="group flex w-full items-center gap-3 rounded-inner bg-muted/28 p-3 text-left text-muted-foreground transition-all hover:bg-foreground/10 hover:text-foreground focus-visible:bg-foreground/10 focus-visible:text-foreground active:bg-foreground/15 disabled:cursor-not-allowed disabled:opacity-50"
        >
          <IviMark size={30}/>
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

// Today is optional guidance, not a navigation destination.
export const HideTodayReview = ({proposal,onHide,disabled}) =>
  proposal?.actionId===COPILOT_ACTION_IDS.DASHBOARD_EXPLAIN&&onHide&&!disabled
    ? <TapButton className="min-h-11 flex items-center gap-1 px-1 text-sm text-muted-foreground" onClick={()=>onHide()}>
        Hide review <ChevronDown size={16} className="rotate-180" aria-hidden="true"/>
      </TapButton>
    : null;

export const ProposalSummary = ({
  proposal,
  mobile=false,
  isPreparing,
  error,
  pendingAction,
  isExecuting = false,
  executionError,
  onRetry,
  onHideReview,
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
        <p className="text-sm font-medium text-foreground">Ivi is unavailable right now.</p>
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
  const today = mobile && proposal.actionId === COPILOT_ACTION_IDS.DASHBOARD_EXPLAIN;
  const evidence = proposal.evidence || [];
  const immediate = [];
  const additional = [];
  evidence.forEach((item, index) => {
    if(mobile&&item.label==="Data connection"&&item.value==="Live")return;
    // Never hide a warning, urgent signal or confirmation.
    const primary = today ? ['Requests','Approvals'].includes(item.label) || immediate.length === 0 : index < 2;
    if (primary || ['attention','blocked','critical','ready'].includes(item.status)) immediate.push({item,index});
    else additional.push({item,index});
  });

  const immediateGroups=Array.from({length:Math.ceil(immediate.length/4)},(_,i)=>immediate.slice(i*4,i*4+4));
  const facilityAction = mobile && proposal.suggestedActions?.some(action =>
    ['manage.beds', 'manage.hospital_pricing', 'manage.hospital_fleet'].includes(action.id));
  const prioritizeActions = !today && (proposal.actionId === 'emergency.explain_next_action' || facilityAction);
  const workflowActions=<WorkflowActions
        today={today}
        actions={proposal.suggestedActions}
        mobile={mobile}
        pendingAction={pendingAction}
        isExecuting={isExecuting}
        executionError={executionError}
        onPrepareAction={onPrepareAction}
        onCancelAction={onCancelAction}
        onConfirmAction={onConfirmAction}
      />;
  if (today && pendingAction) return workflowActions;
  return (
    <div className={today?'space-y-3':'space-y-5'} aria-live="polite">
      {today ? <div className="flex items-center justify-between">
        <div className="flex items-center gap-2"><IviMark/><h3 className="text-base font-semibold">Today</h3></div>
        <HideTodayReview proposal={proposal} onHide={onHideReview} disabled={isExecuting}/>
      </div> : <div className="space-y-2">
        <p className="text-lg font-medium text-foreground">{proposal.title}</p>
        {(!mobile||!/^\d+ details? to review\.$/.test(proposal.summary))&&<p className="text-sm leading-relaxed text-muted-foreground">{proposal.summary}</p>}
      </div>}
      {prioritizeActions&&workflowActions}

      {immediate.length > 0 && (mobile ?
        <>{immediateGroups.map((group,i)=><SummaryGroup key={i} today={today} family="metric" label={i===0?"Key details":undefined}>
          <div aria-label="Key details">
            {group.map(({item,index}) => <React.Fragment key={`${item.label}-${index}`}><EvidenceCard mobile item={item}/></React.Fragment>)}
          </div>
        </SummaryGroup>)}</> :
        <dl className="space-y-2" aria-label="Key details">
          {immediate.map(({item,index}) => <EvidenceCard key={`${item.label}-${index}`} item={item} />)}
        </dl>
      )}

      {today && proposal.summary && !/^\d+ details? to review\.$/.test(proposal.summary) &&
        <p className="px-1 text-base leading-6">{proposal.summary}</p>}
      {!prioritizeActions&&workflowActions}

      {additional.length > 0 && (mobile ? <InfoDisclosure label={`More details (${additional.length})`}><div aria-label="More details">{additional.map(({item,index})=><React.Fragment key={`${item.label}-${index}`}><EvidenceCard mobile item={item}/></React.Fragment>)}</div></InfoDisclosure> :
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
