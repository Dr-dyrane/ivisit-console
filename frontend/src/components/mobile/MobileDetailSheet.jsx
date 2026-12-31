import React,{useCallback,useLayoutEffect,useRef,useState} from 'react';
import { Avatar, AvatarImage, AvatarFallback } from '../ui/avatar';
import { ProfileIdentityHero } from '../ui/ProfileIdentityHero';
import { WorkflowGroup, WorkflowRow } from '../modals/hospital/HospitalWorkflowLayout';
import {motion,useAnimationControls,useReducedMotion} from 'framer-motion';
import {mobileMotion} from './mobileMotion';
import { X } from 'lucide-react';
import { Button } from '../ui/button';
import { ModalShell } from '../ui/ModalShell';
import { WorkflowSheetHeader, WorkflowSheetNavigationProvider, WorkflowHeaderScope } from './canon/WorkflowSheetNavigation';
import { VitalTrack } from '../common/VitalTrack';
import {InfoDisclosure} from '../console/InfoDisclosure';
import { MobileDetailIslands } from './MobileDetailIslands';
import { MobileSheetActions } from './MobileSheetActions';
import {DetailRailActionHost} from '../console/WorkspaceStage';
import {PHONE_BREAKPOINT} from '../../config/breakpoints';

// Same workflow chrome and scroll contract as ModalShell; embedded panes do
// not create another overlay, focus trap, backdrop or grabber.
const EmbeddedDetailSurface = ({isOpen, headerSlot, footer, children}) => {
  if (!isOpen) return null;
  return <div data-tablet-request-workflow className="flex min-h-0 min-w-0 flex-1 flex-col">
    <div data-detail-rail-body data-workflow-scrollport className="min-h-0 flex-1 overflow-y-auto overflow-x-hidden overscroll-contain no-scrollbar" onScroll={event=>{const node=event.currentTarget;node.toggleAttribute('data-workflow-scrolled',node.scrollTop>1);}}>
      <div data-workflow-chrome className="sticky top-0 z-20"><div data-workflow-edge-wash aria-hidden="true"/>{headerSlot}</div>
      {children}
    </div>
    {footer && <div className="shrink-0 px-4 pb-3 pt-2 md:px-6">{footer}</div>}
  </div>;
};

// Map supplies the detent chrome and the scrollport for this canonical body.
const HostDetailSurface = ({isOpen, headerSlot, footer, children}) =>
  isOpen ? <div className="min-w-0">{headerSlot}{children}{footer}</div> : null;

/**
 * MobileDetailSheet - the canonical mobile record-detail bottom sheet.
 *
 * Tapping a list row opens THIS (a smooth ModalShell bottom sheet), not an inline
 * dropdown — the approved mobile design + the desktop detail-rail behaviour. Composes the
 * shared spine: a header (icon + eyebrow + title + status pill), the VitalTrack lifecycle,
 * MobileDetailIslands, optional extra content, and a MobileSheetActions CTA group that can
 * lead to edit/state actions. Borderless; ModalShell owns the slide-up, grab handle,
 * swipe-to-dismiss, backdrop, focus trap, and the sticky footer.
 *
 * @param {boolean}   isOpen
 * @param {Function}  onClose
 * @param {Function}  [icon]        lucide icon for the header tile
 * @param {string}    [iconTone]    css color for the header icon (e.g. resolveVital().tone)
 * @param {string}    [avatarUrl]   photo for the header orb; fills the orb (object-cover) and
 *                                  hides itself on load error, falling back to avatarInitials/icon
 *                                  (mirrors the SmartHeader avatar pattern)
 * @param {string}    [avatarInitials]  initials rendered in the orb (font-semibold, over the
 *                                  iconTone tint) when there is no image or the image fails
 * @param {string}    [eyebrow]     small uppercase caption above the title
 * @param {React.ReactNode} title
 * @param {{label:string, className:string}} [statusPill]
 * @param {{steps,currentKey,tone,cancelled,label?}} [vital]  omit for non-lifecycle records
 * @param {Array}     [islands]     MobileDetailIslands items (optional href/onPress per item makes that tile interactive)
 * @param {object}    [primary]     MobileSheetActions primary
 * @param {object}    [secondary]   MobileSheetActions secondary
 * @param {Array}     [extras]      MobileSheetActions extras (quiet 2-column secondary action grid)
 * @param {React.ReactNode} [children]  extra body content (e.g. a message block)
 */
export const MobileDetailSheet = ({
  isOpen,
  onClose,
  embedded = false,
  hostScroll = false,
  hostFlush = false,
  onCollapse,
  collapseAsClose = false,
  collapseLabel,
  initialFocusedDetails = false,
  icon: Icon,
  iconTone,
  avatarUrl,
  avatarInitials,
  eyebrow,
  title,
  statusPill,
  vital,
  islands = [],
  secondaryIslands = [],
  secondaryLabel = "More information",
  primary,
  secondary,
  extras = [],
  workflow = null,
  workflowActive = false,
  summaryWorkflow = false,
  summaryActions = null,
  profileHero = false,
  profileCentered = false,
  profileSubtitle,
  secondaryFocus = false,
  secondaryIdentity = {},
  compactSummary = false,
  summaryCloseDisabled = false,
  disclosureChildren = null,
  workflowDisclosure = false,
  onWorkflowClose,
  workflowCloseDisabled = false,
  focusedMaterial = false,
  mobileStack = false,
  recoverCompactStepFocus = false,
  children,
}) => {
  const [focusedDetails,setFocusedDetails]=useState(initialFocusedDetails);
  const summaryRef=useRef(null);
  const detailsRef=useRef(null);
  const summaryScroll=useRef(0);
  const returning=useRef(false);
  const openDetails=()=>{
    summaryScroll.current=summaryRef.current?.closest(hostScroll ? '[data-workflow-scrollport],.app-map-sheet-scroll,[data-map-request-scrollport]' : '[data-workflow-scrollport]')?.scrollTop||0;
    setFocusedDetails(true);
  };
  const backToSummary=()=>{returning.current=true;setFocusedDetails(false);};
  useLayoutEffect(()=>{
    if(focusedDetails){
      detailsRef.current?.closest(hostScroll ? '[data-workflow-scrollport],.app-map-sheet-scroll,[data-map-request-scrollport]' : '[data-workflow-scrollport]')?.scrollTo?.({top:0,behavior:'instant'});
      workflowHeaderHost?.querySelector('[data-sheet-back]')?.focus({preventScroll:true});
    } else if(returning.current){
      returning.current=false;
      summaryRef.current?.closest(hostScroll ? '[data-workflow-scrollport],.app-map-sheet-scroll,[data-map-request-scrollport]' : '[data-workflow-scrollport]')?.scrollTo?.({top:summaryScroll.current,behavior:'instant'});
      summaryRef.current?.querySelector('[data-request-details-trigger] button')?.focus({preventScroll:true});
    }
  // The header host is established before a user can enter the focused view.
  // eslint-disable-next-line react-hooks/exhaustive-deps
  },[focusedDetails]);
  const [workflowHost,setWorkflowHost]=useState(null);
  const [workflowHeaderHost,setWorkflowHeaderHost]=useState(null);
  const workflowBodyRef=useRef(null);
  const pageMotion=useAnimationControls();
  const reduceMotion=useReducedMotion();
  const previousHeading=useRef(null);
  // A pushed step may replace the focused body control. Opt-in compact
  // phone journeys share this recovery with full stacks, without touching
  // Map/embedded hosts or stealing an input's existing autofocus.
  const recoverStepFocus=useCallback(()=>{
    const compact=Boolean(recoverCompactStepFocus&&!embedded&&!hostScroll&&window.innerWidth<PHONE_BREAKPOINT);
    if(!mobileStack&&!compact)return;
    const dialog=workflowHeaderHost?.closest(compact?'[data-modal-shell][data-mobile-sheet="true"]':'[data-mobile-stack="true"]');
    if (!dialog?.isConnected || document.activeElement!==document.body) return;
    (dialog.querySelector('[data-sheet-back]:enabled') ||
      dialog.querySelector('[data-sheet-close]:enabled') || dialog).focus({preventScroll:true});
  },[workflowHeaderHost,recoverCompactStepFocus,embedded,hostScroll,mobileStack]);
  const recoverFocus=mobileStack||recoverCompactStepFocus;
  useLayoutEffect(()=>{
    if(!recoverFocus)return;
    const frame=requestAnimationFrame(recoverStepFocus);
    return ()=>cancelAnimationFrame(frame);
  },[recoverFocus,recoverStepFocus]);
  const onHeadingChange=useCallback(title=>{
    if(previousHeading.current===title)return;
    const prior=previousHeading.current;previousHeading.current=title;
    if(prior&&recoverFocus)requestAnimationFrame(recoverStepFocus);
    if(!prior||reduceMotion)return;
    const stage=mobileMotion.pageStage({distance:4,delayBase:0});
    pageMotion.set(stage.initial);pageMotion.start({...stage.animate,transition:stage.transition});
  },[pageMotion,reduceMotion,recoverFocus,recoverStepFocus]);
  // Keep scroll/focus targets clear of the measured sticky chrome, including
  // wrapping titles and the patient-profile artwork. No hard-coded clearance.
  useLayoutEffect(()=>{
    const host=workflowHeaderHost;
    const chrome=host?.closest('[data-workflow-chrome]');
    const port=chrome?.closest(hostScroll ? '[data-workflow-scrollport],.app-map-sheet-scroll,[data-map-request-scrollport]' : '[data-workflow-scrollport]');
    if(!port)return;
    const measure=()=>port.style.setProperty('--workflow-header-clearance',chrome.offsetHeight+'px');
    measure();
    const observer=typeof ResizeObserver!=='undefined'?new ResizeObserver(measure):null;
    observer?.observe(chrome);
    return ()=>{observer?.disconnect();port.style.removeProperty('--workflow-header-clearance');};
  },[workflowHeaderHost]);
  useLayoutEffect(()=>{
    if(!workflowActive)return;
    const content=workflowBodyRef.current;
    content?.closest('[data-detail-rail-body]')?.scrollTo?.({top:0,behavior:'instant'});
    if (!content?.contains(document.activeElement)) content?.querySelector('button:not([disabled])')?.focus?.();
  },[workflowActive]);
  const secondaryContent = workflowDisclosure ? <WorkflowGroup iconRows>{secondaryIslands.filter(Boolean).map(({label,value,icon,tone,href,onPress,valueOnRight}) => <WorkflowRow key={label} label={label} detail={value} valueOnRight={valueOnRight} icon={icon} tone={tone} href={href} onClick={onPress} summary={!href&&!onPress}/>)}</WorkflowGroup> : <MobileDetailIslands items={secondaryIslands} withinGroup/>;
  const bodyGutter = hostScroll ? '' : 'px-4 md:px-6';
  const Surface = hostScroll ? HostDetailSurface : embedded ? EmbeddedDetailSurface : ModalShell;
  return (
  <Surface
    isOpen={isOpen}
    onClose={onClose}
    size="lg"
    hideClose
    workflowSheet={workflowActive || summaryWorkflow}
    allowGrabDismiss={summaryWorkflow && !workflowActive && !summaryCloseDisabled && !workflowCloseDisabled && !onCollapse}
    detailSheet
    focusedMaterial={focusedMaterial}
    mobileStack={mobileStack}
    ariaLabel={focusedDetails ? secondaryLabel : typeof title === 'string' ? title : (eyebrow || 'Details')}
    headerSlot={workflowActive || summaryWorkflow?<div ref={setWorkflowHeaderHost} data-workflow-header-host className={`relative pt-2 ${bodyGutter}`}/>:null}
    footer={workflowActive?<div ref={setWorkflowHost} data-hospital-sheet-workflow-footer className="space-y-1"/>:(!summaryActions && (primary || secondary || extras.length > 0)) ? <MobileSheetActions primary={primary} secondary={secondary} extras={extras} /> : null}
  >
    {workflowActive?<DetailRailActionHost host={workflowHost}><WorkflowSheetNavigationProvider onClose={onWorkflowClose} closeDisabled={workflowCloseDisabled} headerHost={workflowHeaderHost} onHeadingChange={onHeadingChange}><motion.div animate={pageMotion} ref={workflowBodyRef} data-hospital-sheet-workflow className={`min-w-0 py-2 ${bodyGutter}`}>{workflow}</motion.div></WorkflowSheetNavigationProvider></DetailRailActionHost>:<WorkflowSheetNavigationProvider onClose={onCollapse ? undefined : onClose} onCollapse={onCollapse} collapseAsClose={collapseAsClose} collapseLabel={collapseLabel} collapseDisabled={summaryCloseDisabled} headerHost={summaryWorkflow ? workflowHeaderHost : null} closeDisabled={summaryCloseDisabled} onHeadingChange={secondaryFocus ? onHeadingChange : undefined}><div ref={summaryRef} hidden={focusedDetails} data-compact-record-overview={compactSummary ? true : undefined} className={`${compactSummary ? "space-y-2.5" : "space-y-4"} pt-1 pb-4 ${bodyGutter}`}><WorkflowHeaderScope hidden={focusedDetails}>
      {summaryWorkflow && workflowHeaderHost && <WorkflowSheetHeader title={profileHero ? eyebrow : title} subtitle={profileHero ? profileSubtitle : eyebrow}/>}
      {profileHero ? <ProfileIdentityHero name={title} avatar={avatarUrl} initials={avatarInitials} statusPill={statusPill} centered={profileCentered}/> : <div className="flex items-start gap-3">
        {(avatarUrl || avatarInitials) ? <Avatar className="h-12 w-12 text-[15px]">
          {avatarUrl && <AvatarImage src={avatarUrl}/>}
          <AvatarFallback>{avatarInitials || 'U'}</AvatarFallback>
        </Avatar> : Icon && (
          <span
            className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-pill bg-muted/40${avatarUrl ? ' relative overflow-hidden' : ''}`}
            style={
              iconTone
                ? { color: iconTone, backgroundColor: `color-mix(in srgb, ${iconTone} 12%, transparent)` }
                : undefined
            }
          >
            <Icon className="h-5 w-5" aria-hidden="true"/>
          </span>
        )}
        <div className="min-w-0 flex-1">
          {!summaryWorkflow && eyebrow && (
            <p className="eyebrow">{eyebrow}</p>
          )}
          {!summaryWorkflow && <h2 className="mt-0.5 text-[17px] font-semibold leading-tight text-foreground line-clamp-2 break-words">{title}</h2>}
          {statusPill && (
            <span className={`mt-2 inline-flex rounded-pill px-2.5 py-1 text-[11px] font-semibold ${statusPill.className || ''}`}>
              {statusPill.label}
            </span>
          )}
        </div>
        {!summaryWorkflow && onClose && <Button type="button" variant="ghost" size="icon" onClick={onClose} aria-label="Close details" className="h-[44px] w-[44px] shrink-0 rounded-pill bg-muted/35 text-foreground"><X className="h-5 w-5" aria-hidden="true"/></Button>}
      </div>}

      {vital && (
        <VitalTrack
          steps={vital.steps}
          currentKey={vital.currentKey}
          tone={vital.tone}
          cancelled={vital.cancelled}
          animateAdvance={vital.animateAdvance}
          awaiting={vital.awaiting}
          label={vital.label === undefined ? 'Progress' : vital.label}
        />
      )}

      {summaryActions}
      {islands.length > 0 && <MobileDetailIslands items={islands} />}
      {(secondaryIslands.length > 0 || disclosureChildren) && (secondaryFocus
        ? <div data-request-details-trigger><WorkflowRow label={secondaryLabel} {...secondaryIdentity} disabled={summaryCloseDisabled} onClick={openDetails}/></div>
        : <InfoDisclosure label={secondaryLabel} groupedContent={workflowDisclosure}>{secondaryContent}{disclosureChildren}</InfoDisclosure>)}

      {children}
    </WorkflowHeaderScope></div>{focusedDetails && <motion.div ref={detailsRef} animate={pageMotion} data-request-details-focus className={`min-w-0 space-y-3 pt-1 pb-4 ${bodyGutter}`}>
      <WorkflowSheetHeader title={secondaryLabel} subtitle={title} onBack={backToSummary}/>
      {secondaryContent}{disclosureChildren}
    </motion.div>}</WorkflowSheetNavigationProvider>}
  </Surface>
  );
};

export default MobileDetailSheet;
