import React, {useEffect,useRef,useState} from 'react';
import { Sparkles, Loader2 } from 'lucide-react';
import { MobileDetailSheet } from '../../../components/mobile/MobileDetailSheet';
import { WorkflowSheetHeader } from '../../../components/mobile/canon/WorkflowSheetNavigation';
import { WorkflowGroup, WorkflowRow, WorkflowPrimary } from '../../../components/modals/hospital/HospitalWorkflowLayout';
import {IviHeader} from '../components/IviHeader';
import {IviMark} from '../components/IviMark';
import {DetailRailActions} from '../../../components/console/WorkspaceStage';
import {CopilotComposer} from '../components/CopilotComposer';
import { QuietFleetReadiness } from '../components/QuietFleetReadiness';
import { quietReadOnlyFinding } from '../components/quietReadOnlyFinding';
import { GroundedGuidePanel } from '../components/GroundedGuidePanel';
import { ProposalSummary, EvidenceCard } from '../components/ProposalSummary';
import { COPILOT_ACTION_IDS } from '../model/copilotContracts';
import { getCopilotCommand } from '../registry/copilotCommandRegistry';
import { bedIdentity, facilityIdentity, fleetIdentity, requestIdentity } from '../../../constants/recordIdentity';
import { navigationIdentity } from '../../../config/navigationIdentity';

const actionIdentity = action => {
  const path=getCopilotCommand(action.command?.id)?.destination?.split('?')[0];
  return ({'manage.beds':bedIdentity('all'),'manage.hospital_pricing':facilityIdentity.price_range,
    'manage.hospital_fleet':fleetIdentity.unit,'emergency.request_detail':requestIdentity.review})[action.id]
    || (path?navigationIdentity(path):{icon:Sparkles,tone:'muted'});
};
const visibleEvidence=proposal=>(proposal?.evidence||[]).filter(item=>!(item.label==='Data connection'&&item.value==='Live')&&!(item.label==='Next available action'&&item.value==='Details'&&proposal?.evidence?.some(fact=>fact.label==='Next milestone')));
const urgentEvidence=proposal=>visibleEvidence(proposal).filter(item=>['critical','blocked','attention'].includes(item.status)&&item.label!=='Next available action');
const guidanceText=proposal=>!/^\d+ details? to review\.$/.test(proposal?.summary||'')?proposal?.summary:null;

export const MobileCopilotSheet = ({isOpen,onClose,proposal,isPreparing,error,guide,onAsk,onNewChat,...workflowProps}) => {
  const body=useRef(null);
  const [details,setDetails]=useState(false);
  const [moreActions,setMoreActions]=useState(false);
  const [deepGuide,setDeepGuide]=useState(false);
  const pending=workflowProps.pendingAction;
  const inGuide=Boolean(guide);
  const quiet=!inGuide&&!pending&&!isPreparing&&!error&&!workflowProps.isExecuting&&!workflowProps.executionError ? quietReadOnlyFinding(proposal):null;
  useEffect(()=>{if(!isOpen){setDetails(false);setMoreActions(false);}},[isOpen]);
  useEffect(()=>{
    if(!isOpen)return;
    const frame=requestAnimationFrame(()=>{
      body.current?.closest('[data-workflow-scrollport]')?.scrollTo({top:0,behavior:'instant'});
      if(pending)body.current?.querySelector('[aria-label="Confirm Ivi action"] button')?.focus({preventScroll:true});
    });
    return ()=>cancelAnimationFrame(frame);
  },[isOpen,pending,details,inGuide]);
  if(!isOpen)return null;
  const evidence=visibleEvidence(proposal),urgent=urgentEvidence(proposal);
  const evidenceGroups=Array.from({length:Math.ceil(evidence.length/4)},(_,i)=>evidence.slice(i*4,i*4+4));
  const urgentGroups=Array.from({length:Math.ceil(urgent.length/4)},(_,i)=>urgent.slice(i*4,i*4+4));
  const actions=proposal?.suggestedActions||[];
  const visibleActions=moreActions?actions:actions.slice(0,4);
  const actionGroups=Array.from({length:Math.ceil(visibleActions.length/4)},(_,i)=>visibleActions.slice(i*4,i*4+4));
  const back=pending?workflowProps.onCancelAction:details?()=>setDetails(false):undefined;
  const title=pending?'Review action':details?'Overview':'Ivi';
  const subtitle=pending?proposal?.title:details?proposal?.title:undefined;
  return <MobileDetailSheet isOpen={isOpen} onClose={onClose} title="Ivi" workflowActive focusedMaterial mobileStack={inGuide&&Boolean(guide?.review||guide?.draftActive||deepGuide)}
    onWorkflowClose={onClose} workflowCloseDisabled={workflowProps.isExecuting||guide?.busy}
    workflow={<>
      {pending||details?<WorkflowSheetHeader title={title} subtitle={subtitle} onBack={back} backDisabled={workflowProps.isExecuting}/>:<IviHeader mobile quietPresence={Boolean(quiet)} onNewChat={onNewChat} disabled={workflowProps.isExecuting||guide?.busy}/>}
      <div ref={body} data-copilot-mobile-body className="space-y-3 pb-5">
        {quiet?<QuietFleetReadiness key={JSON.stringify([proposal.actionId,proposal.title,proposal.evidence])} proposal={proposal} finding={quiet} onClose={onClose} onAsk={onAsk}/>:guide?<GroundedGuidePanel key={guide.sessionId} {...guide} onPresentationChange={setDeepGuide}/>:isPreparing||error||!proposal||(!pending&&proposal.actionId===COPILOT_ACTION_IDS.DASHBOARD_EXPLAIN)?<ProposalSummary mobile onHideReview={onAsk} proposal={proposal} isPreparing={isPreparing} error={error} {...workflowProps}/>:
          pending?<section aria-label="Confirm Ivi action" className="space-y-3">
            <div className="surface-card rounded-card p-4">
              <WorkflowRow embedded label={pending.label} detail="Review and open this workflow. No changes are made here." {...actionIdentity(pending)}/>
            </div>
            {workflowProps.executionError&&<p className="surface-card rounded-inner p-3 text-sm text-destructive" role="alert">This workflow could not be opened. Try again.</p>}
            <WorkflowPrimary onClick={workflowProps.onConfirmAction} disabled={workflowProps.isExecuting} aria-busy={workflowProps.isExecuting}>
              {workflowProps.isExecuting&&<Loader2 className="mr-2 h-4 w-4 animate-spin"/>}{workflowProps.isExecuting?'Opening':'Open workflow'}
            </WorkflowPrimary>
          </section>:details?<section aria-label="Overview" className="space-y-2">
            {evidenceGroups.map((group,i)=><WorkflowGroup key={i} family="metric" iconRows>{group.map((item,index)=><EvidenceCard key={item.label+'-'+index} item={item} mobile/>)}</WorkflowGroup>)}
          </section>:<>
            <div data-copilot-guidance className="flex items-start gap-3 px-1 pb-2">
              <IviMark size={40}/>
              <div className="min-w-0 flex-1">
                <h3 className="text-lg font-semibold leading-tight text-foreground break-words">{proposal.title}</h3>
                {guidanceText(proposal)&&<p className="mt-1.5 text-sm leading-relaxed text-muted-foreground">{guidanceText(proposal)}</p>}
              </div>
            </div>
            {workflowProps.executionError&&<p role="alert" className="px-2 text-sm text-destructive">This workflow could not be opened. Try again.</p>}
            {actions.length>0&&<section aria-label="Next steps" className="space-y-2" aria-busy={workflowProps.isExecuting}>
              {actionGroups.map((group,groupIndex)=><WorkflowGroup key={groupIndex} family="navigation" iconRows>{group.map((action,index)=><WorkflowRow key={action.id} label={action.label}
                detail={action.availability==='available'?(index===0?action.description:undefined):action.reason}
                {...actionIdentity(action)} suggested={groupIndex===0&&index===0&&action.availability==='available'}
                disabled={workflowProps.isExecuting||action.availability!=='available'} onClick={()=>workflowProps.onPrepareAction?.(action)}/>)}</WorkflowGroup>)}{actions.length>4&&<WorkflowRow label={moreActions?'Show fewer':'See more ('+(actions.length-4)+')'} onClick={()=>setMoreActions(!moreActions)}/>}
            </section>}
            {urgent.length>0&&<section aria-label="Needs attention">{urgentGroups.map((group,i)=><WorkflowGroup key={i} family="metric" iconRows>{group.map((item,index)=><EvidenceCard key={item.label+'-'+index} item={item} mobile/>)}</WorkflowGroup>)}</section>}
            {evidence.length>0&&<WorkflowRow label="Overview" detail={evidence.length===1?'1 item':evidence.length+' items'} {...requestIdentity.details} onClick={()=>setDetails(true)}/>}
          </>}
      </div>
      {!quiet&&!guide&&!pending&&!workflowProps.isExecuting&&onAsk&&<DetailRailActions><CopilotComposer onAsk={onAsk}/></DetailRailActions>}
    </>}/>;
};
