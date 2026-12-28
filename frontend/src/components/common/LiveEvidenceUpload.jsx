import React,{useEffect,useRef,useState} from 'react';
import {Check,Building2,FileText,Plus,X} from 'lucide-react';
import {useAuth} from '../../contexts/AuthContext';
import {demoPreviewEnabled} from '../../lib/supabase';
import {getOrganization} from '../../services/organizationsService';
import {preparePostRegistrationEvidence,submitPostRegistrationEvidence} from '../../services/onboardingService';
import {EVIDENCE_TYPES,DOCUMENT_RULES,evidenceFileError,evidenceKey} from '../onboarding/onboardingEvidence';
import {WorkflowHeading,WorkflowGroup,WorkflowRow,WorkflowPrimary,WorkflowBack,WorkflowProgress} from '../modals/hospital/HospitalWorkflowLayout';
import {canSubmitScopedEvidence,evidenceTargets} from './postRegistrationEvidenceReviewModel';
import {readEvidenceDraft,persistEvidenceDraft,clearEvidenceDraft} from './liveEvidenceDraft';

export function useLiveEvidenceScope(organizationId,enabled){
  const auth=useAuth(),profile=auth.profile;
  const eligible=Boolean(enabled&&!demoPreviewEnabled&&auth.user?.id===profile?.id&&profile?.role==='org_admin'&&profile.onboarding_status==='complete'&&profile.organization_id===organizationId);
  const [record,setRecord]=useState(null);
  useEffect(()=>{
    let active=true;setRecord(null);
    if(eligible)getOrganization(organizationId).then(org=>{if(active)setRecord({org,actorId:profile.id});}).catch(()=>{});
    return()=>{active=false;};
  },[eligible,organizationId,profile?.id]);
  // Existing authorization model does not depend on document presentation mode.
  return eligible&&record?.actorId===profile?.id&&canSubmitScopedEvidence({profile,organization:record?.org})?{actorId:profile.id,organization:record.org}:null;
}
export function LiveEvidenceUpload({scope,facility,onClose,onReceipt}){
  const targets=evidenceTargets(scope.organization,facility);
  const exactTarget=facility?targets.find(item=>item.facilityId===facility.id):targets[0];
  if(!exactTarget)return null;
  const target={...exactTarget,actorId:scope.actorId};
  return <EvidenceUploadWorkflow key={[target.actorId,target.organizationId,target.facilityId].join(':')} target={target} onClose={onClose} onReceipt={onReceipt}/>;
}
function EvidenceUploadWorkflow({target,onClose,onReceipt}){
  const [stage,setStage]=useState('type'),[type,setType]=useState(null),[files,setFiles]=useState([]),[batch,setBatch]=useState(null),[receipt,setReceipt]=useState(null),[error,setError]=useState(''),[busy,setBusy]=useState(false);
  const [storageReady,setStorageReady]=useState(false);
  const flight=useRef(false);
  useEffect(()=>{
    try{
      const saved=readEvidenceDraft(window.localStorage,target);
      if(saved){setBatch(saved);setStage('review');}
      setStorageReady(true);
    }catch{setError('Saved evidence could not be restored. Contact support before submitting again.');}
  },[target.actorId,target.organizationId,target.facilityId]); // eslint-disable-line react-hooks/exhaustive-deps
  const selectFile=event=>{
    const file=event.target.files?.[0],problem=evidenceFileError(file);
    if(problem){setError(problem);return;}
    if(files.some(item=>evidenceKey(item.file)===evidenceKey(file))){setError('That file is already selected.');return;}
    setFiles(previous=>[...previous,{file,documentType:type}]);setError('');setStage('review');
  };
  const submit=async()=>{
    if(flight.current||!storageReady||(!batch&&!files.length))return;
    flight.current=true;setBusy(true);setError('');
    try{
      const prepared=batch||await preparePostRegistrationEvidence(target,files);
      setBatch(prepared);
      // Persist exact uploaded descriptors before attachment; retry only same paths.
      persistEvidenceDraft(window.localStorage,target,prepared);
      const result=await submitPostRegistrationEvidence(prepared);
      setReceipt(result);setStage('receipt');setFiles([]);
      try{clearEvidenceDraft(window.localStorage,target);}catch{/* Confirmed receipt still valid; replay safe. */}
      onReceipt?.(result);window.dispatchEvent(new Event('verificationEvidenceSubmitted'));
    }catch{setError('Evidence could not be confirmed. Your uploaded files are retained if prepared. Retry this submission.');}
    finally{flight.current=false;setBusy(false);}
  };
  const back=()=>{if(flight.current)return;if(batch||receipt||stage==='type'&&!files.length)onClose?.();else setStage(stage==='file'?'type':stage==='review'?'type':'review');};
  return <section className="mx-auto max-w-xl space-y-3" data-live-evidence-stage={stage}>
    <WorkflowHeading title={stage==='type'?'Choose evidence':stage==='file'?'Add document':stage==='review'?'Review evidence':'Evidence received'} onBack={busy?undefined:back}/>
    <WorkflowGroup iconRows family="record"><WorkflowRow icon={Building2} label={target.kind} detail={target.label} summary/></WorkflowGroup>
    {stage==='type'&&<><p className="text-sm text-muted-foreground">Add up to 3 files. PDF, JPG or PNG, 10 MB each.</p><WorkflowGroup iconRows family="navigation">{EVIDENCE_TYPES.map(item=><WorkflowRow key={item.value} icon={FileText} label={item.label} onClick={()=>{setType(item.value);setStage('file');setError('');}}/>)}</WorkflowGroup></>}
    {stage==='file'&&<><label className="block text-sm font-medium" htmlFor="verification-evidence-file">{EVIDENCE_TYPES.find(item=>item.value===type)?.label}</label><input id="verification-evidence-file" type="file" accept={DOCUMENT_RULES.acceptedTypes.join(',')} onChange={selectFile} className="block w-full text-sm text-muted-foreground"/></>}
    {stage==='review'&&!receipt&&<>
      <WorkflowProgress variant="mini-donut" step={batch?.documents.length||files.length} total={3} label="Documents selected"/>
      <WorkflowGroup iconRows family="action">{batch?batch.documents.map(doc=><WorkflowRow key={doc.storagePath} icon={FileText} label={doc.originalName} detail="Ready to attach"/>):files.map(item=><WorkflowRow key={evidenceKey(item.file)} icon={X} label={item.file.name} detail="Remove" onClick={()=>{setFiles(prev=>prev.filter(doc=>doc!==item));if(files.length===1)setStage('type');}}/>)}</WorkflowGroup>
      {!batch&&files.length<3&&<WorkflowGroup family="navigation"><WorkflowRow icon={Plus} label="Add another" onClick={()=>setStage('type')}/></WorkflowGroup>}
      <p className="text-xs text-muted-foreground">Verification status stays unchanged until evidence is reviewed.</p>
      <WorkflowPrimary disabled={busy||!storageReady||(!batch&&!files.length)} onClick={submit}>{busy?'Submitting.':batch?'Retry submission':'Submit evidence'}</WorkflowPrimary>
    </>}
    {receipt&&stage==='receipt'&&<><div role="status" className="text-center"><Check className="mx-auto h-8 w-8 text-emerald-600"/><p className="text-lg font-semibold">Evidence submitted</p><p className="text-xs text-muted-foreground">{receipt.documents.every(row=>row.reviewStatus==='pending')?'Pending review':'Current review status below'}</p></div><WorkflowGroup iconRows family="record">{receipt.documents.map(row=><WorkflowRow key={row.documentId} icon={FileText} label={batch.documents.find(doc=>doc.storagePath===row.storagePath)?.originalName||'Document'} detail={row.reviewStatus} valueOnRight/>)}</WorkflowGroup><WorkflowPrimary onClick={onClose}>Done</WorkflowPrimary></>}
    {!busy&&!receipt&&<WorkflowBack onClick={onClose}>{batch?'Continue later':'Upload later'}</WorkflowBack>}
    {!batch&&files.length>0&&!receipt&&<p className="text-xs text-muted-foreground">Unuploaded files must be selected again if you leave.</p>}
    {error&&<p role="alert" className="text-sm text-destructive">{error}</p>}
  </section>;
}
