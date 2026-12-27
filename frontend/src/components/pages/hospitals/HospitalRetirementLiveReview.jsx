import React, {useCallback,useEffect,useRef,useState} from 'react';
import {Archive,Clock,ShieldCheck} from 'lucide-react';
import {WorkflowGroup,WorkflowRow,WorkflowHeading,WorkflowTextarea,WorkflowPrimary,WorkflowBack} from '../../modals/hospital/HospitalWorkflowLayout';
import {MobileDetailSheet} from '../../mobile/MobileDetailSheet';
import {useAuth} from '../../../contexts/AuthContext';
import {useQueryClient} from '@tanstack/react-query';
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
function LiveApprovals({principal}){
  const queryClient=useQueryClient();
  const [confirming,setConfirming]=useState(false);
  const queue=useReviewQueue(principal.actorId);
  const [open,setOpen]=useState(false),[selected,setSelected]=useState(null),[reason,setReason]=useState(''),[error,setError]=useState(''),[receipt,setReceipt]=useState(null),[busy,setBusy]=useState(false);
  const flight=useRef(false);
  const close=()=>{if(flight.current)return;setConfirming(false);setOpen(false);setSelected(null);setReason('');setReceipt(null);setError('');};
  const currentRow=queue.items.find(row=>row.request_id===selected?.request_id&&row.hospital_id===selected?.hospital_id&&row.organization_id===selected?.organization_id);
  const canApprove=Boolean(hospitalRetirementFinalEnabled&&principal.role==='admin'&&currentRow?.approval_available===true&&!currentRow.ownership_changed);
  const resolve=async(approval=false)=>{
    if(flight.current||error||!selected||queue.status!=='ready'||!currentRow||!reason.trim()||(approval&&(!canApprove||!confirming)))return;
    flight.current=true;setBusy(true);setError('');
    try{
      const result=approval ? await approveHospitalRetirementReview(principal.actorId,currentRow,reason) :
        await resolveHospitalRetirementReview(principal.actorId,currentRow,principal.role==='admin'?'decline':'withdraw',reason);
      setReceipt(result);setConfirming(false);setSelected(null);setReason('');queue.refresh();
      if(result.state==='retired')void queryClient.invalidateQueries({queryKey:['hospitals']});
    }catch{setError('Decision could not be confirmed. Refresh before trying again.');}
    finally{flight.current=false;setBusy(false);}
  };
  return <section className="w-full" data-retirement-approvals>
    <WorkflowRow icon={Archive} label="Retirement requests" detail={queue.status==='ready'?String(queue.items.length):queue.status==='error'?'Unavailable':'Checking'} valueOnRight onClick={()=>{setOpen(true);queue.refresh();}}/>
    <MobileDetailSheet isOpen={open} onClose={close} onWorkflowClose={close} title="Retirement requests" workflowActive workflowCloseDisabled={busy} workflow={
      <div className="mx-auto max-w-xl space-y-4 pb-4"><WorkflowHeading title={selected?(confirming?'Confirm retirement':'Retirement request'):'Retirement requests'} onBack={selected&&!busy?()=>{if(confirming){setConfirming(false);return;}setSelected(null);setReason('');setError('');queue.refresh();}:undefined}/>
        {selected?<><WorkflowGroup><WorkflowRow label="Hospital" detail={selected.facility_name||'Facility unavailable'} valueOnRight/><WorkflowRow label="Status" detail={selected.ownership_changed?'Ownership changed':'Pending review'} valueOnRight/><WorkflowRow label="Reason" detail={selected.reason}/></WorkflowGroup>
          {confirming?<><p className="text-sm text-muted-foreground">Retire this hospital from active operations. Its existing records and history are preserved. The server will recheck outstanding obligations.</p>
            <WorkflowGroup><WorkflowRow label="Approval reason" detail={reason}/></WorkflowGroup>
            <WorkflowPrimary disabled={busy||Boolean(error)||!canApprove||!reason.trim()||queue.status!=='ready'} onClick={()=>resolve(true)}>{busy?'Submitting…':'Confirm retirement'}</WorkflowPrimary>
            {!busy&&<WorkflowBack onClick={()=>setConfirming(false)}/>}</>:
          <><p className="text-sm text-muted-foreground">{canApprove?'The facility remains unchanged until retirement is confirmed.':hospitalRetirementFinalEnabled&&principal.role==='org_admin'?'Only a platform administrator can approve retirement. The facility remains unchanged.':'Retirement approval is unavailable. The facility remains unchanged.'}</p>
          <WorkflowTextarea focusOnEntry id="retirement-resolution-reason" label="Reason" value={reason} maxLength={500} disabled={busy} onChange={e=>setReason(e.target.value)}/>
          {canApprove&&<WorkflowPrimary disabled={busy||Boolean(error)||!reason.trim()||queue.status!=='ready'} onClick={()=>setConfirming(true)}>Approve retirement</WorkflowPrimary>}
          {canApprove?<WorkflowBack disabled={busy||Boolean(error)||!reason.trim()||queue.status!=='ready'} onClick={()=>resolve(false)}>Decline request</WorkflowBack>:
          <WorkflowPrimary disabled={busy||Boolean(error)||!reason.trim()||queue.status!=='ready'||!currentRow} onClick={()=>resolve(false)}>{busy?'Submitting…':principal.role==='admin'?'Decline request':'Withdraw request'}</WorkflowPrimary>}</>}
          {error&&<><p role="alert">{error}</p><WorkflowBack onClick={()=>{setConfirming(false);setSelected(null);setReason('');setError('');queue.refresh();}}/></>}</>:
        <>{receipt&&<p role="status" className="text-sm text-foreground">{receipt.state==='retired'?'Hospital retired':receipt.state==='blocked'?'Retirement blocked. The hospital remains unchanged.':receipt.state==='declined'?'Request declined':'Request withdrawn'}</p>}
          {receipt?.state==='blocked'&&receipt.blockers.length>0&&<WorkflowGroup>{receipt.blockers.map(item=><WorkflowRow key={item.label} label={item.label} detail={String(item.count)} valueOnRight/>)}</WorkflowGroup>}
          {queue.status!=='ready'?<QueueStatus queue={queue}/>:queue.items.length?<WorkflowGroup family="record">{queue.items.map(row=><WorkflowRow key={row.request_id} icon={Archive} label={row.facility_name||'Facility unavailable'} detail={row.ownership_changed?'Ownership changed':'Pending'} valueOnRight onClick={()=>{setConfirming(false);setSelected(row);setReceipt(null);}}/>)}</WorkflowGroup>:<p className="text-sm text-muted-foreground">No pending retirement requests.</p>}</>}
      </div>
    }/>
  </section>;
}
export function LiveRetirementApprovalsEntry(){
  const principal=useLivePrincipal();
  return principal?<LiveApprovals key={principal.key} principal={principal}/>:null;
}
