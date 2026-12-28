import React,{useEffect,useState} from 'react';
import {BadgeCheck,Building2,Check,FileText,Plus,X} from 'lucide-react';
import {useAuth} from '../../contexts/AuthContext';
import {getOrganization} from '../../services/organizationsService';
import {EVIDENCE_TYPES,DOCUMENT_RULES} from '../onboarding/onboardingEvidence';
import {WorkflowGroup,WorkflowHeading,WorkflowRow,WorkflowPrimary,WorkflowBack,WorkflowProgress} from '../modals/hospital/HospitalWorkflowLayout';
import {canReviewEvidence,evidenceTargets,createSampleEvidence,createSampleEvidenceReceipt} from './postRegistrationEvidenceReviewModel';

// Only Demo resolves this scope. Live write capability remains closed until
// hosted evidence attach/queue/consumer authority is independently proven.
export function useDemoEvidenceScope(organizationId,enabled) {
  const auth=useAuth();
  const profile=auth.profile;
  const eligible=Boolean(enabled && auth.isIsolatedDemo===true && auth.user?.id===profile?.id &&
    profile?.role==='org_admin' && profile.onboarding_status==='complete' &&
    profile.organization_id===organizationId);
  const [record,setRecord]=useState(null);
  useEffect(()=>{
    let active=true;
    setRecord(null);
    if(eligible)getOrganization(organizationId).then(org=>{if(active)setRecord({org,actorId:profile.id});}).catch(()=>{});
    return()=>{active=false;};
  },[eligible,organizationId,profile?.id]);
  return record?.actorId===profile?.id && canReviewEvidence({demo:eligible,profile,organization:record?.org})
    ? {organization:record.org,actorId:profile.id}:null;
}

export function PostRegistrationEvidenceReview({scope,facility,onClose,onReceipt,savedDraft}) {
  const [stage,setStage]=useState(savedDraft?.stage||'target');
  const [target,setTarget]=useState(savedDraft?.target||null);
  const [documents,setDocuments]=useState(savedDraft?.documents||[]);
  const [receipt,setReceipt]=useState(null);
  const [error,setError]=useState('');
  if(!scope)return null;
  const targets=evidenceTargets(scope.organization,facility);
  const chooseTarget=next=>{setTarget(next);setDocuments([]);setStage('type');};
  const add=type=>{
    if(documents.length>=DOCUMENT_RULES.maxDocuments)return;
    const sample=createSampleEvidence(type,globalThis.crypto?.randomUUID?.());
    if(!sample){setError('Sample could not be prepared. Try again.');return;}
    setDocuments(prev=>[...prev,sample]);setError('');setStage('review');
  };
  const submit=()=>{
    if(receipt)return;
    const allowed=targets.some(item=>item.organizationId===target?.organizationId&&item.facilityId===target?.facilityId);
    if(!allowed)return;
    const result=createSampleEvidenceReceipt({target,documents,actorId:scope.actorId});
    if(!result){setError('Sample could not be confirmed. Retry the same selection.');return;}
    setReceipt(result);setStage('receipt');onReceipt?.(result);
  };
  const close=()=>onClose?.(receipt?null:{stage,target,documents});
  const back=()=>stage==='target'?close():stage==='type'?setStage(documents.length?'review':'target'):stage==='review'?setStage('type'):close();
  return <section className="mx-auto max-w-xl space-y-3" data-demo-evidence-stage={stage}>
    <WorkflowHeading title={stage==='target'?'Add evidence':stage==='type'?'Choose evidence':stage==='review'?'Review evidence':'Evidence received'} onBack={back}/>
    <p role="note" className="px-2 text-xs text-muted-foreground">Demo only. No document is uploaded.</p>
    {stage==='target'&&<>
      <WorkflowGroup family="navigation" iconRows>
        {targets.map(item=><WorkflowRow key={item.facilityId||'org'} icon={Building2} label={item.label} detail={item.kind} onClick={()=>chooseTarget(item)}/>)}
      </WorkflowGroup>
      <WorkflowBack onClick={close}>Upload later</WorkflowBack>
    </>}
    {stage==='type'&&<>
      <p className="px-2 text-sm text-muted-foreground">Choose sample evidence for {target.label}. Up to three documents; PDF, JPG or PNG, 10 MB each.</p>
      <WorkflowGroup family="navigation" iconRows>{EVIDENCE_TYPES.map(item=><WorkflowRow key={item.value} icon={FileText} label={item.label} onClick={()=>add(item.value)}/>)}</WorkflowGroup>
      <WorkflowBack onClick={close}>Upload later</WorkflowBack>
    </>}
    {stage==='review'&&<>
      <WorkflowGroup family="metric" iconRows><WorkflowRow icon={Building2} label={target.kind} detail={target.label} summary/></WorkflowGroup>
      <WorkflowProgress variant="mini-donut" step={documents.length} total={3} label="Sample documents selected"/>
      <WorkflowGroup family="action" iconRows>{documents.map(doc=><WorkflowRow key={doc.id} icon={X} label={doc.originalName} detail="Remove sample" onClick={()=>{setDocuments(previous=>previous.filter(item=>item.id!==doc.id));if(documents.length===1)setStage('type');}}/>)}</WorkflowGroup>
      {documents.length<3&&<WorkflowGroup family="navigation"><WorkflowRow icon={Plus} label="Add another sample" onClick={()=>setStage('type')}/></WorkflowGroup>}
      <WorkflowPrimary disabled={!documents.length} onClick={submit}>Simulate submission</WorkflowPrimary>
      <WorkflowBack onClick={close}>Upload later</WorkflowBack>
    </>}
    {stage==='receipt'&&receipt&&<>
      <div role="status" className="flex flex-col items-center gap-1 py-3 text-center">
        <Check className="h-8 w-8 text-emerald-600"/><p className="text-xl font-semibold">Sample evidence submitted</p>
        <p className="text-xs text-muted-foreground">Pending review · Verification status unchanged</p>
      </div>
      <WorkflowGroup family="metric" iconRows><WorkflowRow icon={Building2} label={target.kind} detail={target.label}/>{receipt.documents.map(doc=><WorkflowRow key={doc.documentId} icon={BadgeCheck} label={doc.originalName} detail="Pending" valueOnRight/>)}</WorkflowGroup>
      <WorkflowPrimary onClick={close}>Done</WorkflowPrimary>
    </>}
    {error&&<p role="alert" className="px-2 text-sm text-destructive">{error}</p>}
  </section>;
}
