import React, { useLayoutEffect, useRef, useContext, createContext, useId, useState } from 'react';
import { createPortal } from 'react-dom';
import { ChevronLeft, ChevronRight, ChevronDown, ArrowRight, ArrowUpRight, Plus } from 'lucide-react';
import { defaultRowIdentityTone } from '../../../constants/recordIdentity';
import { WorkflowTapButton as Button } from '../../mobile/canon/WorkflowTapButton';
import { motion, useReducedMotion } from 'framer-motion';
import { mobileMotion } from '../../mobile/mobileMotion';
import { CopyChip } from '../../console/primitives';
import { WorkflowSheetHeader, WorkflowStepNavigationProvider, useWorkflowSheetNavigation } from '../../mobile/canon/WorkflowSheetNavigation';
import { RowGroupDivider, ROW_IDENTITY_TONES, RowTrailingValue } from '../../mobile/canon/GroupedList';
import { ROW_SEMANTICS } from '../../../config/rowSemantics';
import { revealDisclosure } from '../../../utils/revealDisclosure';
export { DetailRailActions as WorkflowActions } from '../../console/WorkspaceStage';

export const WorkflowHeading = ({ title, onBack, backDisabled, closeDisabled, background, compact=false }) => {
  const sheet=useWorkflowSheetNavigation();
  if(sheet)return <WorkflowSheetHeader {...{title,onBack,backDisabled,closeDisabled,background,compact}}/>;
  return (
  <div className="space-y-1 pb-2">
    <h2 data-visual-role="workflow-title" className="text-2xl [overflow-wrap:anywhere] font-semibold tracking-normal text-foreground">{title}</h2>

  </div>
);};

const GroupedWorkflowContext = createContext(null);
export const WorkflowGroup = ({children, iconRows=false, family='field', flat=false}) => {
  const [expanded,setExpanded]=useState(null);
  const rows=React.Children.toArray(children).filter(Boolean);
  if (!rows.length) return null;
  // One self-surfacing row owns the group: no second material or divider.
  if (!flat && rows.length===1 && rows[0].type===WorkflowRow && !rows[0].props.embedded) return <GroupedWorkflowContext.Provider value={{expanded,setExpanded,family,standalone:true}}>{rows[0]}</GroupedWorkflowContext.Provider>;
  return <GroupedWorkflowContext.Provider value={{expanded,setExpanded,family}}><div data-workflow-group data-row-family={family} className={flat ? "space-y-1" : "surface-card rounded-card p-4"}>
    {rows.map((row,index)=><React.Fragment key={row.key||index}>{row}{index<rows.length-1&&<RowGroupDivider family={family} needed inset={iconRows?56:0}/>}</React.Fragment>)}
  </div></GroupedWorkflowContext.Provider>;
};
export const WorkflowRow = ({ label, detail, onClick, disabled = false, summary = false, icon:Icon, tone, disclosure, copyValue, copyLabel, embedded=false, href, suggested=false, valueOnRight=false, trailingValue, addAction=false, directAction=false, metaValue=false }) => {
  const group=useContext(GroupedWorkflowContext);
  const reduceMotion=useReducedMotion();
  const grouped=Boolean(group&&!group.standalone) || embedded;
  const allowsForwardCaret=ROW_SEMANTICS[group?.family||'field']?.forwardCaret==='disclosure-only';
  const id=useId();
  const [localExpanded,setLocalExpanded]=useState(false);
  const expanded=group?group.expanded===id:localExpanded;
  const disclosureContent=useRef(null);
  useLayoutEffect(()=>{
    if(!expanded||!disclosureContent.current)return;
    const frame=requestAnimationFrame(()=>revealDisclosure(disclosureContent.current));
    return ()=>cancelAnimationFrame(frame);
  },[expanded]);
  const toggle=()=>group?group.setExpanded(expanded?null:id):setLocalExpanded(!expanded);
  const text = <span className="flex min-w-0 flex-1 items-center gap-3 text-left">
    {Icon&&<span data-row-identity={tone || defaultRowIdentityTone(Icon) || "muted"} className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-pill ${ROW_IDENTITY_TONES[tone || defaultRowIdentityTone(Icon)] || ROW_IDENTITY_TONES.muted}`}><Icon className="h-4 w-4" aria-hidden="true"/></span>}
    <span className="min-w-0"><span data-visual-role="workflow-row-label" className="block text-sm font-medium leading-5 text-foreground">{label}</span>{!valueOnRight&&detail!=null&&detail!==''&&<span data-visual-role="workflow-row-detail" className="mt-0.5 block break-words text-xs font-normal text-muted-foreground">{detail}</span>}</span>
  </span>;
  const value=trailingValue!=null?<RowTrailingValue primary={!metaValue}>{trailingValue}</RowTrailingValue>:valueOnRight?<RowTrailingValue primary={!metaValue}>{detail}</RowTrailingValue>:null;
  const base = `flex h-auto min-h-14 w-full items-center justify-between gap-3 rounded-inner py-3 text-left ${grouped?'bg-transparent px-2':'surface-card px-3'}`;
  if(copyValue!==null&&copyValue!==undefined&&copyValue!=='') return <div data-workflow-row-kind="utility" className={base}>{text}{value}<CopyChip value={copyValue} label={copyLabel||`Copy ${label.toLowerCase()}`} compact={false}/></div>;
  if(disclosure&&onClick) return <div data-workflow-row-disclosure>
    <Button row type="button" variant="ghost" data-workflow-row-kind="actionable" aria-expanded={expanded} aria-controls={id} disabled={disabled} onClick={toggle}
      className={`group ${base} whitespace-normal font-normal hover:bg-foreground/10 hover:text-foreground focus-visible:bg-foreground/10 motion-safe:active:scale-[0.988]`}>
      {text}{value}{allowsForwardCaret?<ChevronRight data-row-chevron className={`h-4 w-4 shrink-0 text-muted-foreground/60 motion-safe:transition-transform ${expanded?'rotate-90':''}`} aria-hidden="true"/>:<ChevronDown data-row-disclosure-chevron className={`h-4 w-4 shrink-0 text-muted-foreground/60 motion-safe:transition-transform ${expanded?'rotate-180':''}`} aria-hidden="true"/>}
    </Button>
    {expanded&&<motion.div {...mobileMotion.pageStage({reduceMotion,distance:4,delayBase:0})} id={id} ref={disclosureContent} data-disclosure-content className={`${Icon?'pl-14':'pl-2'} pr-2 pb-3`}>
      {disclosure.description&&<p className="text-xs leading-5 text-foreground/80">{disclosure.description}</p>}
      <Button type="button" variant="ghost" onClick={onClick} disabled={disabled} className="mt-3 inline-flex min-h-[44px] max-w-full justify-start gap-2 whitespace-normal rounded-pill bg-foreground/[0.08] px-4 text-left text-xs font-semibold text-foreground hover:bg-foreground/[0.12] dark:bg-white/[0.10] dark:hover:bg-white/[0.14]">
        <ArrowRight className="h-3.5 w-3.5 shrink-0" aria-hidden="true"/>{disclosure.actionLabel||`Edit ${label.toLowerCase()}`}
      </Button>
    </motion.div>}
  </div>;
  if (href) return <a href={href} target={/^https?:/i.test(href) ? '_blank' : undefined} rel="noopener noreferrer" data-interactive-row data-workflow-row-kind="actionable" className={`group ${base} hover:bg-foreground/10 focus-visible:bg-foreground/10 transition-colors`}>
    {text}{value}<ArrowUpRight className="h-4 w-4 shrink-0 text-muted-foreground/60" aria-hidden="true"/>
  </a>;
  return onClick ? (
    <Button row type="button" variant="ghost" data-workflow-row-kind="actionable" data-suggested-action={suggested || undefined} disabled={disabled} onClick={onClick}
      className={`group ${base} whitespace-normal font-normal hover:bg-foreground/10 hover:text-foreground focus-visible:bg-foreground/10 motion-safe:active:scale-[0.988] ${suggested ? "!bg-sky-500/[0.09] hover:!bg-sky-500/[0.14]" : ""}`}>
      {text}{value}{addAction?<Plus className="h-4 w-4 shrink-0 text-muted-foreground/60" aria-hidden="true"/>:directAction||!allowsForwardCaret?null:<ChevronRight data-row-chevron className="h-4 w-4 shrink-0 text-muted-foreground/60 motion-safe:transition-transform motion-safe:group-hover:translate-x-0.5 motion-safe:group-focus-visible:translate-x-0.5" aria-hidden="true"/>}
    </Button>
  ) : <div data-workflow-row-kind={summary ? "summary" : "read-only"} className={base}>{text}{value}</div>;
};

export { WorkflowField, WorkflowInput, WorkflowNumberStepper, WorkflowTextarea, workflowFieldControlClass } from '../../ui/workflow-field';

export const WorkflowPrimary = ({ children, ...props }) => (
  <Button type="button" data-visual-role="workflow-primary" {...props} className="h-auto min-h-12 w-full whitespace-normal rounded-button bg-foreground font-medium text-background hover:bg-foreground/90 workflow-primary-falloff">{children}</Button>
);

export const WorkflowBack = ({ children = 'Back', ...props }) => (
  <Button type="button" data-visual-role="workflow-back" variant="ghost" {...props} className="h-auto min-h-11 w-full whitespace-normal rounded-button font-normal text-foreground">{children}</Button>
);

export const WorkflowProgress = ({ step, total, label, variant = 'bar' }) => variant==='mini-donut' ? (
  <span role="progressbar" aria-label={label || `${step} of ${total} complete`} aria-valuemin={0} aria-valuemax={Math.max(1,total)} aria-valuenow={Math.min(Math.max(0,step),Math.max(1,total))} data-workflow-progress="mini-donut" className="inline-flex items-center gap-1.5 text-xs tabular-nums text-muted-foreground">
    <svg viewBox="0 0 24 24" className="h-5 w-5 shrink-0 text-emerald-700 dark:text-emerald-300" aria-hidden="true"><circle cx="12" cy="12" r="9" fill="none" stroke="currentColor" strokeOpacity=".15" strokeWidth="2.5"/><circle cx="12" cy="12" r="9" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" pathLength="100" strokeDasharray={`${Math.max(0,Math.min(100,step/Math.max(1,total)*100))} 100`} transform="rotate(-90 12 12)"/></svg>
    <span>{step}/{total}</span>
  </span>
) : variant==='compact-donut' ? (
  <div role="progressbar" aria-label={label || `Step ${step} of ${total}`} aria-valuemin={0} aria-valuemax={Math.max(1,total)} aria-valuenow={Math.min(Math.max(0,step),Math.max(1,total))} data-workflow-progress="compact-donut" className="relative grid h-12 w-12 shrink-0 place-items-center text-emerald-700 dark:text-emerald-300">
    <svg viewBox="0 0 44 44" className="absolute inset-0 h-full w-full" aria-hidden="true"><circle cx="22" cy="22" r="18" fill="none" stroke="currentColor" strokeOpacity=".13" strokeWidth="3.5"/><circle cx="22" cy="22" r="18" fill="none" stroke="currentColor" strokeWidth="3.5" strokeLinecap="round" pathLength="100" strokeDasharray={`${Math.max(0,Math.min(100,step/Math.max(1,total)*100))} 100`} transform="rotate(-90 22 22)"/></svg>
    <span className="relative text-[11px] font-semibold tabular-nums text-foreground">{step}/{total}</span>
  </div>
) : variant==='donut' ? (
  <div role="progressbar" aria-label={label || `Step ${step} of ${total}`} aria-valuemin={0} aria-valuemax={Math.max(1,total)} aria-valuenow={Math.min(Math.max(0,step),Math.max(1,total))} data-workflow-progress="donut" className="flex items-center gap-3">
    <svg viewBox="0 0 36 36" className="h-10 w-10 shrink-0 text-foreground" aria-hidden="true">
      <circle cx="18" cy="18" r="14" fill="none" stroke="currentColor" strokeOpacity=".12" strokeWidth="3.5"/>
      <circle cx="18" cy="18" r="14" fill="none" stroke="currentColor" strokeWidth="3.5" strokeLinecap="round" pathLength="100" strokeDasharray={`${Math.max(0,Math.min(100,step/Math.max(1,total)*100))} 100`} transform="rotate(-90 18 18)"/>
    </svg>
    <span className="text-xs font-medium text-muted-foreground">{label || `Step ${step} of ${total}`}</span>
  </div>
) : (
  <div role="progressbar" aria-label={label || `Step ${step} of ${total}`} aria-valuemin={0} aria-valuemax={Math.max(1,total)} aria-valuenow={Math.min(Math.max(0,step),Math.max(1,total))} data-workflow-progress="bar">
    <p className="mb-1.5 text-xs font-medium text-muted-foreground">{label || `Step ${step} of ${total}`}</p>
    <div className="h-1 rounded-pill bg-muted" aria-hidden="true"><div className="h-1 rounded-pill bg-foreground" style={{width:`${Math.max(0,Math.min(100,step/Math.max(1,total)*100))}%`}}/></div>
  </div>
);

export const WorkFlowPanel = ({ wide, children, onBack, backDisabled=false, stepKey, embedded=false }) => {
  // A compact step can be taller than the viewport at enlarged text sizes.
  // A deliberate step transition starts at the top, never on each input change.
  const sheet=useWorkflowSheetNavigation();
  const panelRef=useRef(null);
  useLayoutEffect(()=>{
    if (embedded) (panelRef.current?.closest('[data-detail-rail-body]') || panelRef.current?.closest('aside'))?.scrollTo?.({top:0,behavior:'instant'});
    else if (!wide) {
      const viewport=document.getElementById('main-content');
      viewport?.scrollTo?.({top:0,behavior:'instant'});
    }
  },[wide,stepKey,embedded]);
  return (
  <>
    {!sheet && !wide && !embedded && onBack && createPortal(
      <nav data-workflow-navbar aria-label="Workflow navigation"
        className="fixed left-4 right-4 top-2 z-[60] flex h-11 items-center bg-background">
        <Button type="button" variant="ghost" onClick={onBack} disabled={backDisabled}
          aria-label="Back to previous step" data-visual-role="workflow-top-back"
          className="h-11 min-w-11 justify-start gap-1 rounded-button px-0 text-sm font-normal text-foreground">
          <ChevronLeft className="h-4 w-4" aria-hidden="true"/>Back
        </Button>
      </nav>, document.body)}
    <section ref={panelRef} data-hospital-workflow-panel data-presentation={embedded ? 'rail' : wide ? 'side-pane' : 'full-page'}
      className={`flex min-w-0 flex-col gap-3 ${embedded ? 'min-h-0 px-1 py-2' : wide ? 'min-h-[calc(100dvh-8.5rem-var(--safe-bottom))] rounded-sheet bg-card px-5 pt-3 pb-4 shadow-e1' : 'min-h-[calc(100dvh-10rem-var(--safe-bottom))] px-1 pt-5 pb-2'}`}>
      {wide && <div className="mx-auto h-1.5 w-[42px] rounded-pill bg-foreground/20" aria-hidden="true"/>}
      {!sheet && (wide || embedded) && onBack && <Button type="button" variant="ghost" onClick={onBack} disabled={backDisabled} aria-label="Back to previous step" data-workflow-inline-back className="h-11 min-w-11 self-start justify-start gap-1 rounded-button px-0 text-sm font-normal text-foreground"><ChevronLeft className="h-4 w-4" aria-hidden="true"/>Back</Button>}
      <WorkflowStepNavigationProvider onBack={onBack} backDisabled={backDisabled}>{children}</WorkflowStepNavigationProvider>
    </section>
  </>
  );
};

// The overview is retained on wide layouts; compact action states get a full
// focused screen. Both surfaces consume exactly the same in-memory record.
export const HospitalWorkflowLayout = ({ wide, overview, panel }) => (
  <div data-hospital-workflow-layout={wide ? 'split' : 'compact'} className={wide && panel ? 'grid min-w-0 grid-cols-[minmax(0,1fr)_minmax(18rem,24rem)] items-start gap-5 xl:grid-cols-[minmax(0,1fr)_minmax(21rem,27rem)]' : wide ? 'w-full max-w-2xl' : 'mx-auto w-full max-w-xl'}>
    {(!panel || wide) && <section data-hospital-workflow-overview data-focus-surface={wide && !panel ? "active" : wide && panel ? "context" : "compact"} className={`min-w-0 space-y-3 transition-colors duration-200 motion-reduce:transition-none ${wide && !panel ? "rounded-sheet bg-card px-5 py-4 shadow-e1" : ""}`}>{overview}</section>}
    {panel}
  </div>
);
