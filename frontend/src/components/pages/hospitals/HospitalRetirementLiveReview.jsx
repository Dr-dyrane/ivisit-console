import React, {useCallback,useEffect,useRef,useState} from 'react';
import {Archive,Clock,ShieldCheck,Ban,Undo2} from 'lucide-react';
import {WorkflowGroup,WorkflowRow,WorkflowHeading,WorkflowTextarea,WorkflowPrimary,WorkflowBack} from '../../modals/hospital/HospitalWorkflowLayout';
import {OverviewGroup,MobileListRow,RowTrailingValue,ROW_IDENTITY_TONES} from '../../mobile/canon/GroupedList';
import {MobileHeading,SearchRow} from '../../mobile/canon';
import {MobilePageShell} from '../../mobile/MobilePageShell';
import {WorkspaceStage} from '../../console/WorkspaceStage';
import {MobileVerificationAtlasLayer} from '../../mobile/MobileVerification';
import {MobileKPIStrip} from '../../mobile/MobileKPIStrip';
import {PullToRefresh} from '../../mobile/PullToRefresh';
import {SignalPanel,SignalEyebrow} from '../../console/SignalPanel';
import {ActivitySheet,SheetToolbar} from '../../console/ActivitySheet';
import {MobileDetailSheet} from '../../mobile/MobileDetailSheet';
import {useAuth} from '../../../contexts/AuthContext';
import {useQueryClient} from '@tanstack/react-query';
import {formatRelativeTime} from '../../../utils/activityUtils';
import {isValidUUID} from '../../../lib/utils';
import {hospitalRetirementReviewEnabled,hospitalRetirementFinalEnabled,requestHospitalRetirementReview,approveHospitalRetirementReview} from '../../../services/hospitals/retirementReview';
import {listHospitalRetirementReviews,resolveHospitalRetirementReview} from '../../../services/orgVerificationService';

const useLivePrincipal=()=>{
  const auth=useAuth();
  const role=auth.isAdmin?.()?'admin':auth.isOrgAdmin?.()?'org_admin':null;
  if(!hospitalRetirementReviewEnabled||!role||!isValidUUID(auth.user?.id)||
      (role==='org_admin'&&!isValidUUID(auth.orgId)))return null;
  return {actorId:auth.user.id,role,orgId:auth.orgId,key:[auth.user.id,role,auth.orgId].join(':')};
};
const canRequest=(principal,hospital)=>!hospital?.retired_at&&principal?.role==='org_admin'&&isValidUUID(hospital?.id)&&hospital.organization_id===principal.orgId;

// No persistence or shared cross-actor cache; stale response cannot overwrite
// a different actor's view. A failed or malformed read never means zero.
function useReviewQueue(actorId){
  const [queue,setQueue]=useState({status:'loading',items:[]});
  const seq=useRef(0);
  const refresh=useCallback(async()=>{
    const ticket=++seq.current;
    setQueue({status:'loading',items:[]});
    try{
      const items=await listHospitalRetirementReviews(actorId);
      if(ticket===seq.current)setQueue({status:'ready',items});
    }catch{
      if(ticket===seq.current)setQueue({status:'error',items:[]});
    }
  },[actorId]);
  useEffect(()=>{refresh();return()=>{seq.current++;};},[refresh]);
  return {...queue,refresh};
}
function QueueStatus({queue}){
  if(queue.status==='loading')return <p role="status" className="text-sm text-muted-foreground">Checking retirement requests…</p>;
  if(queue.status==='error')return <><p role="alert" className="text-sm text-muted-foreground">Retirement requests could not be loaded.</p><WorkflowPrimary onClick={queue.refresh}>Try again</WorkflowPrimary></>;
  return null;
}
function LiveRequestRow({principal,hospital,onOpen}){
  const queue=useReviewQueue(principal.actorId);
  return <WorkflowRow icon={Archive} label="Retirement request"
    detail={queue.status==='ready'?(queue.items.some(row=>row.hospital_id===hospital.id)?'Pending':undefined):queue.status==='error'?'Unavailable':'Checking'}
    valueOnRight onClick={onOpen}/>;
}
export function LiveRetirementRequestRow(props){
  const principal=useLivePrincipal();
  return canRequest(principal,props.hospital)?<LiveRequestRow key={principal.key+props.hospital.id} principal={principal} {...props}/>:null;
}
function LiveRequestFlow({principal,hospital,onClose}){
  const queue=useReviewQueue(principal.actorId);
  const [reason,setReason]=useState('');
  const [review,setReview]=useState(null);
  const [result,setResult]=useState(null);
  const [error,setError]=useState('');
  const [busy,setBusy]=useState(false);
  const flight=useRef(false);
  const existing=queue.items.some(row=>row.hospital_id===hospital.id);
  const chooseReview=()=>{
    if(!reason.trim()||reason.trim().length>500)return;
    if(typeof globalThis.crypto?.randomUUID!=='function'){setError('Secure connection required.');return;}
    setError('');setReview({token:globalThis.crypto.randomUUID(),reason:reason.trim()});
  };
  const submit=async()=>{
    if(flight.current||!review||queue.status!=='ready'||existing)return;
    flight.current=true;setBusy(true);setError('');
    try{
      const receipt=await requestHospitalRetirementReview(principal.actorId,hospital,review.token,review.reason);
      setResult(receipt.state);queue.refresh();
    }catch{setError('Request could not be confirmed. Check Approvals before trying again.');}
    finally{flight.current=false;setBusy(false);}
  };
  return <div className="mx-auto max-w-xl space-y-4" data-retirement-request-flow>
    <WorkflowHeading title="Retirement request"/>
    <WorkflowGroup><WorkflowRow label="Hospital" detail={hospital.name} valueOnRight/></WorkflowGroup>
    {(existing||result==='pending')?<><WorkflowGroup><WorkflowRow icon={Clock} label="Status" detail="Pending review" valueOnRight/></WorkflowGroup><p className="text-sm text-muted-foreground">Facility status and history stay unchanged. Review or withdraw in Approvals.</p><WorkflowPrimary onClick={onClose}>Done</WorkflowPrimary></>:
    result==='blocked'?<><WorkflowGroup><WorkflowRow icon={ShieldCheck} label="Active obligations" detail="Resolve first" valueOnRight/></WorkflowGroup><p className="text-sm text-muted-foreground">Resolve active care, financial, or fleet commitments before requesting retirement.</p><WorkflowPrimary onClick={onClose}>Done</WorkflowPrimary></>:
    result==='retired'?<><p role="status" className="text-sm text-muted-foreground">This hospital is already retired. Its history is preserved.</p><WorkflowPrimary onClick={onClose}>Done</WorkflowPrimary></>:
    ['declined','withdrawn'].includes(result)?<><p role="status" className="text-sm text-muted-foreground">This request was already {result}. The facility remains unchanged.</p><WorkflowPrimary onClick={onClose}>Done</WorkflowPrimary></>:
    queue.status!=='ready'?<QueueStatus queue={queue}/>:
    <><p className="text-sm text-muted-foreground">{hospitalRetirementFinalEnabled? "Submit a request for review. The facility stays open until a platform administrator approves retirement." : "Submit a request for review. The facility stays open; approval is not yet available."}</p>
      {review?<><WorkflowGroup><WorkflowRow label="Reason" detail={review.reason}/></WorkflowGroup><WorkflowPrimary disabled={busy} onClick={submit}>{busy?'Submitting…':'Submit request'}</WorkflowPrimary>{!busy&&!error&&<WorkflowBack onClick={()=>setReview(null)}/>}</>:
      <><WorkflowTextarea focusOnEntry id="retirement-reason" label="Reason" value={reason} maxLength={500} onChange={e=>setReason(e.target.value)}/><WorkflowPrimary disabled={!reason.trim()} onClick={chooseReview}>Review request</WorkflowPrimary></>}
      {error&&<><p role="alert" className="text-sm text-muted-foreground">{error}</p>{review&&<WorkflowBack onClick={queue.refresh}>Refresh requests</WorkflowBack>}</>}
    </>}
  </div>;
}
export function LiveHospitalRetirementRequestFlow(props){
  const principal=useLivePrincipal();
  return canRequest(principal,props.hospital)?<LiveRequestFlow key={principal.key+props.hospital.id} principal={principal} {...props}/>:null;
}
function LiveApprovals({principal,search="",createdAt,status="all",categoryOnly=false,onSearch,onOpenFilters,isDesktop=false,filterSheetOpen=false, moduleRailItems,routingPath,onRailNavigate}){
  const queryClient=useQueryClient();
  const [confirming,setConfirming]=useState(false),[choice,setChoice]=useState(null);
  const queue=useReviewQueue(principal.actorId);
  const [open,setOpen]=useState(false),[selected,setSelected]=useState(null),[reason,setReason]=useState(''),[error,setError]=useState(''),[receipt,setReceipt]=useState(null),[busy,setBusy]=useState(false);
  const flight=useRef(false);
  const close=()=>{if(flight.current)return;setConfirming(false);setChoice(null);setOpen(false);setSelected(null);setReason('');setReceipt(null);setError('');};
  const currentRow=queue.items.find(row=>row.request_id===selected?.request_id&&row.hospital_id===selected?.hospital_id&&row.organization_id===selected?.organization_id);
  const canApprove=Boolean(hospitalRetirementFinalEnabled&&principal.role==='admin'&&currentRow?.approval_available===true&&!currentRow.ownership_changed);
  const resolve=async(approval=false)=>{
    if(flight.current||error||!selected||queue.status!=='ready'||!currentRow||!reason.trim()||!confirming||choice!==(approval?'approve':'resolve')||(approval&&!canApprove))return;
    flight.current=true;setBusy(true);setError('');
    try{
      const result=approval ? await approveHospitalRetirementReview(principal.actorId,currentRow,reason) :
        await resolveHospitalRetirementReview(principal.actorId,currentRow,principal.role==='admin'?'decline':'withdraw',reason);
      setReceipt(result);setConfirming(false);setChoice(null);setSelected(null);setReason('');queue.refresh();
      if(result.state==='retired')void queryClient.invalidateQueries({queryKey:['hospitals']});
    }catch{setError('Decision could not be confirmed. Refresh before trying again.');}
    finally{flight.current=false;setBusy(false);}
  };
  const matches=queue.items.filter(row=>{
    const query=search.trim().toLowerCase();
    const stamp=new Date(row.requested_at).getTime();
    const start=createdAt?.start?new Date(createdAt.start).getTime():null;
    const end=createdAt?.end?new Date(createdAt.end).getTime()+86400000:null;
    return (!query||String(row.facility_name||'').toLowerCase().includes(query))&&(!start||stamp>=start)&&(!end||stamp<end);
  });
  const showQueue=categoryOnly||status==='pending'||status==='all';
  const list=showQueue&&<section className="w-full" data-retirement-approvals>
    {receipt&&<p role="status" className="text-sm text-foreground">{receipt.state==='retired'?'Hospital retired':receipt.state==='blocked'?'Retirement blocked. The hospital remains unchanged.':receipt.state==='declined'?'Request declined':'Request withdrawn'}</p>}
    {queue.status!=='ready'?<QueueStatus queue={queue}/>:matches.length?<OverviewGroup surface="page" label="Retirement requests" count={matches.length} items={matches.map(row=>({...row,id:row.request_id}))} render={row=><MobileListRow item={row} dataAttr="data-mobile-retirement-row" title={row.facility_name||'Facility unavailable'} icon={Archive} orbClass={ROW_IDENTITY_TONES.warning} orbMarker={{status:row.ownership_changed?'ownership_changed':'pending',label:row.ownership_changed?'Ownership changed':'Pending review',icon:<Clock size={11}/>}} ariaLabel={(row.facility_name||'Facility unavailable')+', '+(row.ownership_changed?'Ownership changed':'Pending review')} showStatusRail={false} fadeOverflow roomy compactTrailing titleClassName="!text-sm" trailing={<RowTrailingValue>{row.requested_at&&!Number.isNaN(new Date(row.requested_at).getTime())?formatRelativeTime(row.requested_at):null}</RowTrailingValue>} onOpen={()=>{setConfirming(false);setChoice(null);setSelected(row);setReceipt(null);setOpen(true);queue.refresh();}}/>}/>:categoryOnly&&<p className="text-sm text-muted-foreground">No pending retirement requests.</p>}
  </section>;
  const headline=queue.status==='ready'?matches.length+' retirement '+(matches.length===1?'request':'requests'):queue.status==='error'?'Retirement requests unavailable':'Retirement requests';
  return <>
    {categoryOnly&&isDesktop?<WorkspaceStage activePath="/verification" moduleRailItems={moduleRailItems} routingPath={routingPath} onRailNavigate={onRailNavigate}>
      <SignalPanel compact prominent signal={{icon:Archive,label:'Retirement requests',headline,tone:'warning'}} loading={queue.status==='loading'} toneClassMap={{warning:ROW_IDENTITY_TONES.warning,muted:ROW_IDENTITY_TONES.muted}}>
        <MobileKPIStrip interactive={false} activeKpi="pending" kpis={[{id:'pending',label:'Pending',value:queue.status==='ready'?queue.items.length:'—',color:'hsl(38 92% 50%)'}]} loading={queue.status==='loading'} loadingCount={1} animateOnMount={false} wrap={false}/>
      </SignalPanel>
      <ActivitySheet canvas hideCountWhenSinglePage itemNoun="retirement requests" toolbar={<SheetToolbar canvas searchValue={search} onSearchCommit={onSearch} searchPlaceholder="Search retirement requests..." onRefresh={queue.refresh} refreshing={queue.status==='loading'} refreshNoun="retirement requests" onOpenFilters={onOpenFilters} filterSheetOpen={filterSheetOpen} filtersActive/>}>
        <div className="mt-3 min-h-0 flex-1 overflow-y-auto overflow-x-hidden overscroll-contain no-scrollbar">{list}</div>
      </ActivitySheet>
    </WorkspaceStage>:categoryOnly?<PullToRefresh onRefresh={queue.refresh}><MobilePageShell animatePageLoad={false} contentClassName="relative min-h-[calc(100dvh-3rem)] overflow-hidden px-0 pb-32 pt-8 text-foreground">
      <MobileVerificationAtlasLayer/>
      <div data-canonical-content-frame className="relative z-10 space-y-4">
        <MobileHeading prominent hideSummary title={headline} leading={<SignalEyebrow quiet label="Retirement requests" icon={Archive} className={`inline-flex items-center gap-2 rounded-pill px-3 py-1.5 text-xs font-semibold ${ROW_IDENTITY_TONES.warning}`}/>} noun="request" count={queue.status==='ready'?matches.length:'—'}/>
        <MobileKPIStrip interactive={false} activeKpi="pending" kpis={[{id:'pending',label:'Pending',value:queue.status==='ready'?queue.items.length:'—',color:'hsl(38 92% 50%)'}]} loading={queue.status==='loading'} loadingCount={1} animateOnMount={false} wrap={false}/>
        <section data-mobile-canvas-gutter className="px-4"><SearchRow placeholder="Search retirement requests..." search={search} onSearchCommit={onSearch} entityLabel="retirement requests" onOpenFilters={onOpenFilters} filterSheetOpen={filterSheetOpen} hasFilter={true}/><div className="mt-3 space-y-2">{list}</div></section>
      </div>
    </MobilePageShell></PullToRefresh>:list}
    <MobileDetailSheet isOpen={open} onClose={close} onWorkflowClose={close} title="Retirement requests" workflowActive workflowCloseDisabled={busy} workflow={
      <div className="mx-auto max-w-xl space-y-4 pb-4"><WorkflowHeading title={selected?(confirming?'Confirm decision':choice?(choice==='approve'?'Approve retirement':principal.role==='admin'?'Decline request':'Withdraw request'):'Retirement request'):'Retirement requests'} onBack={choice&&!busy?()=>{if(confirming)setConfirming(false);else{setChoice(null);setReason('');}}:undefined}/>
        {selected?<><WorkflowGroup><WorkflowRow label="Hospital" detail={selected.facility_name||'Facility unavailable'} valueOnRight/><WorkflowRow label="Status" detail={selected.ownership_changed?'Ownership changed':'Pending review'} valueOnRight/><WorkflowRow label="Reason" detail={selected.reason}/></WorkflowGroup>
          {!choice?<><WorkflowGroup family="action">
            {canApprove&&<WorkflowRow icon={ShieldCheck} tone="success" label="Approve retirement" onClick={()=>{setChoice('approve');setReason('');}}/>}
            <WorkflowRow icon={principal.role==='admin'?Ban:Undo2} tone={principal.role==='admin'?'danger':'muted'} label={principal.role==='admin'?'Decline request':'Withdraw request'} disabled={queue.status!=='ready'||!currentRow} onClick={()=>{setChoice('resolve');setReason('');}}/>
          </WorkflowGroup>{!canApprove&&<p className="text-sm text-muted-foreground">{hospitalRetirementFinalEnabled&&principal.role==='org_admin'?'Only a platform administrator can approve retirement.':'Retirement approval is unavailable.'} The facility remains unchanged.</p>}</>:
          confirming?<><p className="text-sm text-muted-foreground">{choice==='approve'?'Retire this hospital from active operations. Its existing records and history are preserved. The server will recheck outstanding obligations.':'This closes the retirement request without retiring the hospital.'}</p>
            <WorkflowGroup><WorkflowRow label="Decision reason" detail={reason}/></WorkflowGroup>
            <WorkflowPrimary disabled={busy||Boolean(error)||!reason.trim()||queue.status!=='ready'||!currentRow||(choice==='approve'&&!canApprove)} onClick={()=>resolve(choice==='approve')}>{busy?'Submitting…':choice==='approve'?'Confirm retirement':principal.role==='admin'?'Confirm decline':'Confirm withdrawal'}</WorkflowPrimary></>:
          <><WorkflowTextarea focusOnEntry id="retirement-resolution-reason" label="Reason" value={reason} maxLength={500} disabled={busy} onChange={e=>setReason(e.target.value)}/>
            <WorkflowPrimary disabled={busy||Boolean(error)||!reason.trim()||queue.status!=='ready'||!currentRow||(choice==='approve'&&!canApprove)} onClick={()=>setConfirming(true)}>Continue</WorkflowPrimary></>}
          {error&&<><p role="alert">{error}</p><WorkflowBack onClick={()=>{setConfirming(false);setChoice(null);setSelected(null);setReason('');setError('');setOpen(false);queue.refresh();}}/></>}</>:
        <>{receipt&&<p role="status" className="text-sm text-foreground">{receipt.state==='retired'?'Hospital retired':receipt.state==='blocked'?'Retirement blocked. The hospital remains unchanged.':receipt.state==='declined'?'Request declined':'Request withdrawn'}</p>}
          {receipt?.state==='blocked'&&receipt.blockers.length>0&&<WorkflowGroup>{receipt.blockers.map(item=><WorkflowRow key={item.label} label={item.label} detail={String(item.count)} valueOnRight/>)}</WorkflowGroup>}
          <WorkflowPrimary onClick={close}>Done</WorkflowPrimary></>}
      </div>
    }/>
  </>;
}
export function LiveRetirementApprovalsEntry(props){
  const principal=useLivePrincipal();
  return principal?<LiveApprovals key={principal.key} principal={principal} {...props}/>:null;
}
