import React,{useState} from 'react';
import { Archive, Clock, ShieldCheck } from 'lucide-react';
import { WorkflowGroup,WorkflowRow,WorkflowHeading,WorkflowTextarea,WorkflowPrimary,WorkflowBack } from '../../modals/hospital/HospitalWorkflowLayout';
import { MobileDetailSheet } from '../../mobile/MobileDetailSheet';
import { demoPreviewEnabled } from '../../../lib/supabase';
import { useAuth } from '../../../contexts/AuthContext';
import { LiveRetirementRequestRow, LiveHospitalRetirementRequestFlow, LiveRetirementApprovalsEntry } from './HospitalRetirementLiveReview';
import { canRequestDemoRetirement,listDemoRetirementReviews,requestDemoRetirement,resolveDemoRetirement } from './retirementReviewDemoModel';

const principalFromAuth = auth=>({role:auth.isAdmin?.()?'admin':auth.isOrgAdmin?.()?'org_admin':'viewer',orgId:auth.orgId});
export function useDemoRetirementPrincipal(){
 const auth=useAuth();return demoPreviewEnabled?principalFromAuth(auth):null;
}
const DemoRetirementRequestRow=({hospital,onOpen})=>{
 const principal=useDemoRetirementPrincipal();
 if(!canRequestDemoRetirement(principal,hospital))return null;
 return <WorkflowRow icon={Archive} label="Retirement request" detail={listDemoRetirementReviews(principal).some(x=>x.hospital_id===hospital.id)?'Pending':undefined} valueOnRight onClick={onOpen}/>;
};
const DemoHospitalRetirementRequestFlow=({hospital,onClose})=>{
 const principal=useDemoRetirementPrincipal();
 const [reason,setReason]=useState('');
 const [stage,setStage]=useState('reason');
 const [error,setError]=useState('');

 if(!canRequestDemoRetirement(principal,hospital))return null;
 const existing=listDemoRetirementReviews(principal).find(x=>x.hospital_id===hospital.id);
 const submit=()=>{
  try{const result=requestDemoRetirement(principal,hospital,reason);setStage(result.state);}
  catch(e){setError(e.message);}
 };
 return <div className="mx-auto max-w-xl space-y-4" data-retirement-request-flow>
   <WorkflowHeading title="Retirement request"/>
   <WorkflowGroup><WorkflowRow label="Hospital" detail={hospital.name} valueOnRight/></WorkflowGroup>
   {existing||stage==='pending'?<><WorkflowGroup><WorkflowRow icon={Clock} label="Status" detail="Pending review" valueOnRight/></WorkflowGroup><p className="text-sm text-muted-foreground">Facility status and history stay unchanged. Review or withdraw in Approvals.</p><WorkflowPrimary onClick={onClose}>Done</WorkflowPrimary></>:
   stage==='blocked'?<><WorkflowGroup><WorkflowRow icon={ShieldCheck} label="Active obligations" detail="Resolve first" valueOnRight/></WorkflowGroup><p className="text-sm text-muted-foreground">This Demo facility has active care or fleet commitments. Resolve those before requesting retirement.</p><WorkflowPrimary onClick={onClose}>Done</WorkflowPrimary></>:
   <><p className="text-sm text-muted-foreground">This is a Demo request for review. It does not close the facility or delete its history.</p>
    {stage==='reason'?<><WorkflowTextarea label="Reason" id="retirement-reason" value={reason} maxLength={500} onChange={e=>setReason(e.target.value)}/><WorkflowPrimary disabled={!reason.trim()} onClick={()=>setStage('review')}>Review request</WorkflowPrimary></>:
      <><WorkflowGroup><WorkflowRow label="Reason" detail={reason}/></WorkflowGroup><WorkflowPrimary onClick={submit}>Submit request</WorkflowPrimary><WorkflowBack onClick={()=>setStage('reason')}/></>}
    {error&&<p role="alert" className="text-sm text-muted-foreground">{error}</p>}</>}
 </div>;
};
const DemoRetirementApprovalsEntry=()=>{
 const principal=useDemoRetirementPrincipal();
 const [open,setOpen]=useState(false),[selected,setSelected]=useState(null),[reason,setReason]=useState(''),[error,setError]=useState(''),[receipt,setReceipt]=useState(null);
 if(!principal||!['admin','org_admin'].includes(principal.role))return null;
 const items=listDemoRetirementReviews(principal);
 const close=()=>{setOpen(false);setSelected(null);setReason('');setReceipt(null);setError('');};
 const resolve=()=>{try{setReceipt(resolveDemoRetirement(principal,selected.request_id,principal.role==='admin'?'decline':'withdraw',reason));setSelected(null);setReason('');}catch(e){setError(e.message);}};
 return <section className="w-full" data-retirement-approvals>
  <WorkflowRow icon={Archive} label="Retirement requests" detail={String(items.length)} valueOnRight onClick={()=>setOpen(true)}/>
  <MobileDetailSheet isOpen={open} onClose={close} onWorkflowClose={close} title="Retirement requests" workflowActive workflow={
   <div className="mx-auto max-w-xl space-y-4 pb-4"><WorkflowHeading title={selected?'Retirement request':'Retirement requests'} onBack={selected?()=>{setSelected(null);setReason('');setError('');}:undefined}/>
    {selected?<><WorkflowGroup><WorkflowRow label="Hospital" detail={selected.facility_name} valueOnRight/><WorkflowRow label="Status" detail="Pending review" valueOnRight/><WorkflowRow label="Reason" detail={selected.reason}/></WorkflowGroup><p className="text-sm text-muted-foreground">Retirement approval is unavailable in this review-only Demo. The facility remains unchanged.</p>
    <WorkflowTextarea id="retirement-resolution-reason" label="Reason" value={reason} maxLength={500} onChange={e=>setReason(e.target.value)}/><WorkflowPrimary disabled={!reason.trim()} onClick={resolve}>{principal.role==='admin'?'Decline request':'Withdraw request'}</WorkflowPrimary>{error&&<p role="alert">{error}</p>}</>:
     <>{receipt&&<p role="status" className="text-sm text-foreground">{receipt.state==='declined'?'Request declined':'Request withdrawn'}</p>}
     {items.length?<WorkflowGroup>{items.map(row=><WorkflowRow key={row.request_id} icon={Archive} label={row.facility_name} detail="Pending" valueOnRight onClick={()=>{setSelected(row);setReceipt(null);}}/>)}</WorkflowGroup>:<p className="text-sm text-muted-foreground">No pending retirement requests.</p>}</>}
   </div>
  }/>
 </section>;
};

export const RetirementRequestRow=props=>demoPreviewEnabled?<DemoRetirementRequestRow {...props}/>:<LiveRetirementRequestRow {...props}/>;
export const HospitalRetirementRequestFlow=props=>demoPreviewEnabled?<DemoHospitalRetirementRequestFlow {...props}/>:<LiveHospitalRetirementRequestFlow {...props}/>;
export const RetirementApprovalsEntry=()=>demoPreviewEnabled?<DemoRetirementApprovalsEntry/>:<LiveRetirementApprovalsEntry/>;