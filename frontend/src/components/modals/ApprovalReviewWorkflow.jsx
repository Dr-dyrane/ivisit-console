import React,{useEffect,useLayoutEffect,useRef,useState} from 'react';
import {motion,useReducedMotion} from 'framer-motion';
import {BadgeCheck, Ban, Bed, Building2, CheckCircle, Clock, CreditCard, FileText, Hash, Mail, MapPin, Phone, Shield, User, ListChecks} from 'lucide-react';
import {MobileDetailSheet} from '../mobile/MobileDetailSheet';
import {WorkflowSheetHeader} from '../mobile/canon/WorkflowSheetNavigation';
import {WorkflowActions, WorkflowGroup, WorkflowRow, WorkflowPrimary} from './hospital/HospitalWorkflowLayout';
import {HospitalVerificationBadge} from '../mobile/hospitals/HospitalVerificationBadge';
import {ProfileIdentityHero} from '../ui/ProfileIdentityHero';
import {getAvatarFallback} from '../../lib/avatarUtils';
import {getApprovalProjection, getFacilityClaims, getFacilityProvenance, getFacilityReviewGates, getFacilityStatusPresentation, formatAppliedDate, formatOnboardingStatus, formatPayoutMethod} from '../pages/verification/verificationQueueModel';
import {getApprovalLabel,getApprovalToneClass} from '../../constants/verificationStatus';
import {CopilotActionButton} from '../../features/copilot';
import {createApprovalRecordRequest} from '../../features/copilot/staffApprovalEvidence';
import {toast} from 'sonner';

const humanize = val=>val==null||val===''?'Not provided':String(val).replace(/_/g,' ').replace(/^./,c=>c.toUpperCase());
const Fact=({label,value,...props})=><WorkflowRow label={label} detail={value==null||value===''?'Not provided':value} valueOnRight {...props}/>;
const Section=({label,children,family='record'})=><section className="space-y-2"><p className="px-2 text-xs font-medium text-muted-foreground">{label}</p><WorkflowGroup family={family}>{children}</WorkflowGroup></section>;
const docReviewable=doc=>['pending','changes_requested'].includes(doc.review_status);
const hasBadge=item=>item?.verified===true&&item?.verification_status==='verified';

export function ApprovalReviewWorkflow({provider,isFacility,onClose,onVerify,onReviewEvidence,onViewEvidence,onReviewClaim,onReviewOrganization,openPrivateEvidenceTab}){
 const [stage,setStage]=useState('summary'),[decision,setDecision]=useState(null),[note,setNote]=useState(''),[busy,setBusy]=useState(false),[error,setError]=useState(''),[result,setResult]=useState(null),[viewing,setViewing]=useState(null);
 const lock=useRef(false),noteRef=useRef(null),stageRef=useRef(null),reduceMotion=useReducedMotion();
 const queueType=isFacility?'organizations':'providers',p=getApprovalProjection(provider,queueType),g=isFacility?getFacilityReviewGates(provider):null;
 const facilityStatus=isFacility?getFacilityStatusPresentation(provider.verification_status):null;
 const status=isFacility?(facilityStatus?.label||'Not recorded'):getApprovalLabel(p.statusKey);
 const pending=isFacility?facilityStatus?.key==='pending':!provider.bvn_verified;
 const canDecide=Boolean(onVerify&&pending);
 const claims=isFacility?getFacilityClaims(provider):null,provenance=isFacility?getFacilityProvenance(provider):null;
 const close=()=>{if(!lock.current)onClose();};
 const back=()=>{if(lock.current)return;setError('');setNote('');setStage(stage==='decision'?decision.parent:isFacility&&stage.startsWith('document:')?'evidence':isFacility&&['information','claims','evidence','ownership','organization'].includes(stage)?'details':'summary');setDecision(null);};
 const go=next=>{setError('');setStage(next);};
 const choose=(spec)=>{setNote('');setError('');setDecision({...spec,parent:stage});setStage('decision');};
 useLayoutEffect(()=>{const el=stageRef.current;el?.closest('[data-workflow-scrollport]')?.scrollTo?.({top:0,behavior:'instant'});if(stage!=='summary'&&!(stage==='decision'&&decision?.needsNote)){el?.focus({preventScroll:true});}},[stage,decision?.needsNote]);
 useEffect(()=>{if(stage==='decision'&&decision?.needsNote)noteRef.current?.focus();},[stage,decision]);
 const submit=async()=>{
   if(!decision||lock.current||(decision.needsNote&&!note.trim()))return;
   lock.current=true;setBusy(true);setError('');
   try {
     const ok=await decision.run(note.trim());
     if(ok!==true){setError('The decision was not confirmed. Review the latest status before trying again.');return;}
     setResult({label:decision.result,seal:decision.seal===true});setStage('result');
   }catch{setError('The decision could not be confirmed. Review the latest status before trying again.');}
   finally{lock.current=false;setBusy(false);}
 };
 const view=async(doc)=>{
   if(!onViewEvidence||viewing)return;
   setViewing(doc.id);
   try{const opened=await openPrivateEvidenceTab({openTab:()=>window.open('about:blank','_blank'),getUrl:()=>onViewEvidence(doc.id,provider.id)});if(!opened)toast.error('Allow pop-ups to view this document.');}
   catch{toast.error('Document could not be opened. Please try again.');}finally{setViewing(null);}
 };
 const chooseFacility=approved=>choose({label:approved?'Approve facility':'Reject facility',detail:approved?'This confirms the facility verification. It does not automatically make beds, dispatch or bookings available.':'This records the facility application as rejected.',result:approved?'Facility verified':'Facility rejected',seal:approved,run:()=>onVerify(provider.id,approved)});
 const choices=(command,id,kind,approvalLabel,approvalReady,allow=true)=>allow&&command&&<Section label="Review actions" family="action">
   <WorkflowRow icon={CheckCircle} tone="success" label={approvalLabel} disabled={!approvalReady} onClick={()=>choose({label:approvalLabel,result:kind==='Evidence'?'Evidence accepted':kind+' approved',run:()=>command(id,kind==='Evidence'?'accept':'approve','')})}/>
   <WorkflowRow icon={ListChecks} tone="warning" label="Request changes" onClick={()=>choose({label:'Request changes',result:'Changes requested',needsNote:true,run:n=>command(id,'request_changes',n)})}/>
   <WorkflowRow icon={Ban} tone="danger" label="Reject" onClick={()=>choose({label:'Reject '+kind.toLowerCase(),result:kind+' rejected',needsNote:true,run:n=>command(id,'reject',n)})}/>
 </Section>;
 const facilityIdentity=<div data-approval-facility-identity className="flex items-center gap-3 px-2 py-2">
   <div className="relative flex h-16 w-16 shrink-0 items-center justify-center rounded-pill bg-sky-500/10 text-3xl font-semibold text-sky-700 dark:text-sky-200"><Building2 className="h-10 w-10" aria-hidden="true"/><HospitalVerificationBadge verified={hasBadge(provider)} className="absolute bottom-0 right-0 h-8 w-8"/></div>
   <div className="min-w-0 flex-1"><p className="eyebrow">{humanize(p.meta)}</p><h3 className="text-xl font-semibold break-words text-foreground">{p.primary}</h3>
   <span className={`rounded-pill px-2.5 py-1 text-xs font-semibold ${facilityStatus?.toneClass||'text-muted-foreground bg-muted/30'}`}>{status}</span></div>
 </div>;
 const identity=isFacility?facilityIdentity:<ProfileIdentityHero centered name={p.primary} avatar={p.avatarUrl} initials={getAvatarFallback(provider)} eyebrow={humanize(p.meta)} statusPill={{label:status,className:getApprovalToneClass(p.statusKey)}}/>;
 const summaries=<>
   {identity}
   {isFacility?<WorkflowGroup family="record"><Fact icon={Shield} label="Evidence readiness" value={g.canApproveFacility?'Ready':'Review required'}/></WorkflowGroup>:<Section label="Application">
     <Fact icon={Clock} label="Applied" value={formatAppliedDate(provider.created_at)} metaValue/>
     <Fact icon={Shield} label="BVN verification" value={provider.bvn_verified?'Verified':'Pending review'}/>
   </Section>}
   <WorkflowGroup iconRows family="navigation"><WorkflowRow icon={FileText} tone="primary" label="View details" onClick={()=>go(isFacility?'details':'information')}/></WorkflowGroup>
   {canDecide&&<Section label="Actions" family="action">
     {isFacility?<><WorkflowRow icon={BadgeCheck} tone="success" label="Approve facility" disabled={!g.canApproveFacility} onClick={()=>chooseFacility(true)}/><WorkflowRow icon={Ban} tone="danger" label="Reject facility" onClick={()=>chooseFacility(false)}/></>:<WorkflowRow icon={CheckCircle} tone="success" label="Approve provider" onClick={()=>choose({label:'Approve provider',detail:'Approve only after independently verifying the provider’s identity and BVN. This records manual verification; dispatch eligibility is separate.',result:'Provider approved',run:()=>onVerify(provider.id,true)})}/>}
   </Section>}
   <CopilotActionButton label="Explain review status" request={createApprovalRecordRequest({queueType,status,canApprove:Boolean(onVerify)})} onBeforeOpen={close}/>
 </>;
 const sections={
   details: <Section label="Details" family="action">
     <WorkflowRow icon={isFacility?Building2:User} tone="primary" label={isFacility?'Facility information':'Profile information'} onClick={()=>go('information')}/>
     {isFacility&&<WorkflowRow icon={ListChecks} label="Application claims" onClick={()=>go('claims')}/>}
     {isFacility&&<WorkflowRow icon={FileText} label="Verification evidence" trailingValue={g.verificationDocuments.length} onClick={()=>go('evidence')}/>}
     {isFacility&&g.facilityClaim&&<WorkflowRow icon={Building2} label="Ownership claim" trailingValue={humanize(g.facilityClaim.status)} onClick={()=>go('ownership')}/>}
     {isFacility&&g.onboardingOrganization&&<WorkflowRow icon={Shield} label="Organization review" trailingValue={humanize(g.onboardingOrganization.verification_status)} onClick={()=>go('organization')}/>}
   </Section>,
   information:<Section label="Information">{isFacility?<><Fact icon={Clock} label="Applied" value={formatAppliedDate(provider.created_at)} metaValue/><Fact icon={Building2} label="Facility type" value={humanize(provider.type)}/><WorkflowRow icon={MapPin} label="Address" detail={provider.address||'Not provided'}/><Fact icon={Phone} label="Phone" value={provider.phone}/>{provenance&&<Fact icon={Shield} label="Source" value={provenance}/>}</>:<><Fact icon={User} label="Username" value={provider.username}/><Fact icon={User} label="Legal name" value={provider.full_name}/><WorkflowRow icon={Mail} label="Email" detail={provider.email||'Not provided'}/><Fact icon={Phone} label="Phone" value={provider.phone}/><Fact icon={Shield} label="Role" value={humanize(provider.role)}/><Fact icon={Building2} label="Organization" value={provider.organization_name}/><Fact icon={ListChecks} label="Onboarding" value={formatOnboardingStatus(provider.onboarding_status)}/>{formatPayoutMethod(provider)&&<Fact icon={CreditCard} label="Payout method" value={formatPayoutMethod(provider)}/>}</>}<WorkflowRow icon={Hash} label="Application ID" detail={p.displayId||provider.id} copyValue={p.displayId||provider.id}/></Section>,
   claims:isFacility&&<Section label="Recorded claims"><Fact icon={Bed} label="Beds" value={claims.beds}/><Fact icon={BadgeCheck} label="Eligibility" value={claims.eligibility}/><WorkflowRow label="Specialties" detail={claims.specialties.join(', ')||'Not recorded'}/><WorkflowRow label="Services" detail={claims.serviceTypes.join(', ')||'Not recorded'}/></Section>,
   evidence:isFacility&&<>{g.verificationDocuments.length?<Section label="Documents" family="navigation">{g.verificationDocuments.map(doc=><WorkflowRow key={doc.id} icon={FileText} label={doc.original_name||'Document'} detail={humanize(doc.document_type)} trailingValue={humanize(doc.review_status)} onClick={()=>go('document:'+doc.id)}/>)}</Section>:<p className="px-2 text-sm text-muted-foreground">No verification evidence is linked.</p>}</>,
   ownership:isFacility&&g.facilityClaim&&<><Section label="Ownership"><Fact icon={BadgeCheck} label="Claim status" value={humanize(g.facilityClaim.status)}/><WorkflowRow icon={FileText} label="Applicant context" detail={g.facilityClaim.claim_note||'Not provided'}/></Section>{choices(onReviewClaim && ((id,action,reviewNote)=>onReviewClaim(id,action,reviewNote,g.facilityClaim)),g.facilityClaim.id,'Ownership','Approve ownership',g.canApproveClaim,g.facilityClaim.status!=='approved')}</>,
   organization:isFacility&&g.onboardingOrganization&&<><Section label="Organization"><Fact icon={Building2} label="Name" value={g.onboardingOrganization.name}/><Fact icon={BadgeCheck} label="Status" value={humanize(g.onboardingOrganization.verification_status)}/><Fact icon={FileText} label="Registration" value={g.onboardingOrganization.registration_number}/><WorkflowRow icon={Phone} label="Contact" detail={g.onboardingOrganization.contact_phone||g.onboardingOrganization.contact_email||'Not provided'}/></Section>{choices(onReviewOrganization && ((id,action,reviewNote)=>onReviewOrganization(id,action,reviewNote,g.onboardingOrganization)),g.onboardingOrganization.id,'Organization','Approve organization',g.canApproveOrganization,g.onboardingOrganization.verification_status!=='verified')}</>
 };
 const doc=stage.startsWith('document:')?g?.verificationDocuments.find(d=>d.id===stage.slice(9)):null;
 const documentScreen=doc&&<><Section label="Document"><WorkflowRow icon={FileText} label={doc.original_name||'Document'} detail={humanize(doc.document_type)}/><Fact icon={Shield} label="Status" value={humanize(doc.review_status)}/>{doc.rejection_reason&&<WorkflowRow label="Review note" detail={doc.rejection_reason}/>}</Section>{onViewEvidence&&<WorkflowRow icon={FileText} label={viewing?'Opening…':'View document'} disabled={Boolean(viewing)} onClick={()=>view(doc)}/>}{choices(onReviewEvidence && ((id,action,reviewNote)=>onReviewEvidence(id,action,reviewNote,doc)),doc.id,'Evidence','Accept evidence',true,docReviewable(doc))}</>;
 const titles={summary:'Application details',details:'View details',information:isFacility?'Facility information':'Profile information',claims:'Application claims',evidence:'Verification evidence',ownership:'Ownership claim',organization:'Organization review',decision:decision?.label,result:'Decision confirmed'};
 const headerBack=stage==='summary'||stage==='result'?undefined:doc?()=>go('evidence'):back;
 // Facility review is a continuing stack; direct provider decisions and the
 // facility summary/one-step approval remain compact local choices.
 const stackReview=isFacility&&stage!=='summary'&&(stage!=='decision'&&stage!=='result'||Boolean(decision&&decision.parent!=='summary'));
 return <MobileDetailSheet isOpen onClose={close} title="Application details" workflowActive mobileStack={stackReview} workflowCloseDisabled={busy} onWorkflowClose={close} workflow={<>
    <WorkflowSheetHeader title={doc?'Evidence document':titles[stage]||'Application details'} onBack={headerBack} backDisabled={busy}/>
    <div ref={stageRef} tabIndex={-1} className="space-y-3 pb-2" data-approval-workflow-stage={stage}>
    {stage==='summary'?summaries:stage==='decision'&&decision?<><Section label="Confirm decision"><WorkflowRow icon={isFacility?Building2:User} label={p.primary} detail={decision.label}/></Section>{decision.detail&&<p className="text-sm text-muted-foreground px-2">{decision.detail}</p>}{decision.needsNote&&<label className="block text-sm font-medium space-y-2"><span>Review note</span><textarea ref={noteRef} autoFocus value={note} onChange={e=>setNote(e.target.value.slice(0,1000))} rows={3} className="w-full rounded-inner surface-control p-3 text-base" placeholder="Explain what needs attention"/></label>}{error&&<p role="alert" className="text-sm text-destructive">{error}</p>}<WorkflowActions><WorkflowPrimary onClick={submit} disabled={busy||Boolean(error)||(decision.needsNote&&!note.trim())}>{busy?'Confirming…':decision.label.startsWith('Reject')?'Confirm rejection':decision.label==='Request changes'?'Confirm changes':'Confirm approval'}</WorkflowPrimary></WorkflowActions></>:stage==='result'&&result?<div role="status" aria-live="polite" className="flex flex-col items-center gap-4 py-8 text-center" data-approval-confirmed={result.seal?'facility-seal':'decision'}>
      <motion.div initial={reduceMotion?false:{opacity:0,y:6}} animate={{opacity:1,y:0}} transition={{duration:reduceMotion?0:.32,ease:'easeOut'}}>{result.seal?<HospitalVerificationBadge verified className="h-28 w-28"/>:<CheckCircle className="h-16 w-16 text-emerald-600 dark:text-emerald-300"/>}</motion.div>
      <h3 className="text-2xl font-semibold">{result.label}</h3><p className="text-sm text-muted-foreground">{p.primary}</p>{result.seal&&<p className="text-sm text-muted-foreground">The iVisit verified badge is now awarded.</p>}<WorkflowActions><WorkflowPrimary onClick={close}>Done</WorkflowPrimary></WorkflowActions>
    </div>:doc?documentScreen:sections[stage]}
    </div>
 </>}/>;
}
