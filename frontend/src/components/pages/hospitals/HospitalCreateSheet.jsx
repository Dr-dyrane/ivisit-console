import { ProgressiveAddress } from '../../address/ProgressiveAddress';
import { addressReady, formatAddress } from '../../address/addressModel';
import React,{useEffect,useRef,useState} from 'react';
import {toast} from 'sonner';
import { Upload,ChevronLeft } from 'lucide-react';
import { MobileDetailSheet } from '../../mobile/MobileDetailSheet';
import { MobileHospitalRow } from '../../mobile/hospitals/MobileHospitalRow';
import { WorkflowActions,WorkflowGroup,WorkflowHeading,WorkflowRow,WorkflowPrimary,WorkflowInput } from '../../modals/hospital/HospitalWorkflowLayout';
import {WorkflowSheetNavigationProvider} from '../../mobile/canon/WorkflowSheetNavigation';
import {DetailRailActionHost} from '../../console/WorkspaceStage';
import {TapButton} from '../../mobile/canon/Tap';
import {useAuth} from '../../../contexts/AuthContext';
import {useInvalidateHospitals} from '../../../hooks/useHospitalsQuery';
import { useSearchDraft } from '../../../hooks/useSearchDraft';
import { canPreviewHospitalCreate,candidateAction,validCoordinates,validEvidence,buildHospitalCreateCommand,getHospitalCreateSearchState,hospitalCandidateMeta } from './hospitalCreateModel';
import { previewHospitalSearch,previewHospitalSubmit } from './hospitalCreatePreviewService';
import { canLiveHospitalCreate,liveHospitalCreateEnabled,createHospitalLiveAdapter } from './hospitalCreateLiveService';
import { supabase,demoPreviewEnabled } from '../../../lib/supabase';
import {evidenceKinds} from './additionalClaimCorrection';
import { HospitalLocationEditor } from './HospitalLocationEditor';
const liveAdapter=createHospitalLiveAdapter(supabase);

export function HospitalCreateSheet({profile,onClose,onComplete,onOpenExisting,embedded=false,onBusy,onOpenFacilities,onSettlement}){
 const [step,setStep]=useState('search'),[query,setQuery]=useState(''),[searchResult,setSearchResult]=useState(null),[candidate,setCandidate]=useState(null);
 const [draft,setDraft]=useSearchDraft(query,setQuery);
 const [name,setName]=useState(''),[address,setAddress]=useState(''),[lat,setLat]=useState(''),[lon,setLon]=useState(''),[file,setFile]=useState(null),[point,setPoint]=useState(false);
 const [addressDraft,setAddressDraft]=useState({});
 const addressFields=<ProgressiveAddress prefix="create" focus={embedded} value={addressDraft}
   onChange={next=>{
     setAddressDraft(next);
     setAddress(addressReady(next)?formatAddress(next):'');
     setLat('');setLon('');setPoint(false);
   }}/>;
 const [documentType,setDocumentType]=useState('registration');
 const [busy,setBusy]=useState(false),[error,setError]=useState(''),[outcome,setOutcome]=useState(null),[uncertain,setUncertain]=useState(false);
 const flight=useRef(false), input=useRef(null),alive=useRef(false);
 const principal=JSON.stringify([profile?.id,profile?.role,profile?.organization_id,profile?.is_active,profile?.onboarding_status,profile?.organization_scope?.state,profile?.organization_scope?.verificationStatus,profile?.organization_scope?.organizationId]);
 const current=useRef(principal);current.current=principal;
 const authorized=canPreviewHospitalCreate(demoPreviewEnabled,profile)||(!demoPreviewEnabled&&canLiveHospitalCreate(liveHospitalCreateEnabled,profile));
 const isCurrent=()=>alive.current&&current.current===principal&&authorized;
 const {refreshProfile}=useAuth();
 const invalidateHospitals=useInvalidateHospitals();
 const [refreshFailed,setRefreshFailed]=useState(false);
 useEffect(()=>{alive.current=true;return()=>{alive.current=false;onBusy?.(false);};},[onBusy]);
 const close=()=>{if(!flight.current)onClose();};
 const search=getHospitalCreateSearchState(draft,query,searchResult);
 useEffect(()=>{
   const key=query.trim();
   if(!authorized||step!=='search'||key.length<2)return undefined;
   let current=true;
   setSearchResult(null);
   (demoPreviewEnabled?previewHospitalSearch(profile,key):liveAdapter.search(profile,key)).then(rows=>{if(current)setSearchResult({key,rows});},()=>{if(current)setSearchResult({key,error:true});});
   return ()=>{current=false;};
 },[query,step,profile,authorized]);
 const submitOnce=async work=>{if(flight.current||!isCurrent())return;flight.current=true;setBusy(true);onBusy?.(true);setError('');try{await work();}catch(e){if(isCurrent()){setError(e.message);if(e.code==='SUBMISSION_UNCERTAIN'){setFile(null);setUncertain(true);onSettlement?.('uncertain');}}}finally{flight.current=false;if(isCurrent())setBusy(false);onBusy?.(false);}};
 // Refreshing permissions changes Ivi's security boundary and dismisses its
 // session. Keep the receipt visible until the embedded workflow exits.
 const refreshOnExit=useRef(null);
 useEffect(()=>()=>{const refresh=refreshOnExit.current;refreshOnExit.current=null;void refresh?.();},[]);
 const confirmed=async result=>{
   if(!isCurrent())return;
   setFile(null);setOutcome(result);setStep('done');onSettlement?.('confirmed');
   // A claim does not convey ownership. Never append a facility from the receipt.
   if(result.outcome==='verification_pending'||result.outcome==='existing'){
     const readScope=async()=>{
       if(current.current!==principal)return;
       try{
         const fresh=await refreshProfile();
         if(fresh?.id===profile.id && fresh.organization_id===profile.organization_id &&
           fresh.role===profile.role && fresh.organization_scope?.state==='ready' &&
           fresh.organization_scope.organizationId===profile.organization_id &&
           fresh.hospital_ids?.includes(result.facilityId))return;
       }catch{ /* A failed scope read must not resubmit a confirmed registration. */ }
       if(current.current!==principal)return;
       if(embedded)toast.warning('Hospital submitted. Reopen Hospitals to check your access.');
       else if(isCurrent())setRefreshFailed(true);
     };
     if(embedded)refreshOnExit.current=readScope;
     else await readScope();
   }
   if(!isCurrent())return;
   try{await invalidateHospitals({throwOnError:true});}catch{if(isCurrent())setRefreshFailed(true);}
   if(isCurrent())onComplete?.();
 };
 const reset=()=>{setAddressDraft({});setAddress('');setLat('');setLon('');setCandidate(null);setFile(null);setDocumentType('registration');setPoint(false);setStep('search');setError('');};
 const choose=item=>{if(!isCurrent()||search.status!=='ready')return;const action=candidateAction(item,profile.organization_id);if(action==='existing'){onOpenExisting(item);return;}if(action==='unavailable')return;setCandidate(item);setFile(null);setDocumentType('registration');setStep(item.additionalClaim?'document-type':'evidence');};
 const submit=()=>submitOnce(async()=>{
   if(step!=='review'||uncertain||!isCurrent())return;
   if(!demoPreviewEnabled){const result=await liveAdapter.submit(profile,{candidate,name,address,lat,lon,file,documentType},{isCurrent});await confirmed(result);return;}
   // Synthetic metadata only; no private document bytes leave the browser.
   if(!validEvidence(file))throw Error('Select a valid document.');
   const suffix=file.type==='application/pdf'?'pdf':file.type==='image/png'?'png':'jpg';
   const docs=[{storagePath:'onboarding/'+profile.id+'/'+crypto.randomUUID()+'.'+suffix,documentType,originalName:file.name,mimeType:file.type,sizeBytes:file.size}];
   const result=await previewHospitalSubmit(profile,buildHospitalCreateCommand({orgId:profile.organization_id,candidate,name,address,lat,lon,documents:docs}),candidate,{isCurrent});
   await confirmed(result);
 });
 const back=()=>{setError('');if(step==='review')setStep('evidence');else if(step==='evidence'&&candidate?.additionalClaim)setStep('document-type');else if(step==='evidence'&&!candidate)setStep(embedded&&demoPreviewEnabled?'coordinates':'identity');else if(step==='coordinates')setStep('address');else if(step==='address')setStep('identity');else reset();};
 const titles={search:'Add hospital',identity:'New hospital',address:'Hospital address',coordinates:'Confirm location',location:'Confirm location','document-type':'Add claim evidence',evidence:'Verification evidence',review:'Review submission',done:candidate?.additionalClaim?'Evidence submitted':'Hospital submitted'};
 if(!authorized)return <p role="alert">Hospital creation is not available.</p>;
 const workflow=<div className="mx-auto max-w-xl space-y-4" data-hospital-create-workflow data-create-step={step}>
   {step!=='location'&&<WorkflowHeading title={titles[step]} onBack={step==='search'||step==='done'||uncertain?undefined:back} backDisabled={busy}/>}
   {embedded&&step==='search'&&<p className="text-sm text-muted-foreground">Let's check if the hospital is already listed before registering it.</p>}
   {step==='search'&&<>
     <WorkflowInput focusOnEntry label="Search hospitals" id="create-search" value={draft} maxLength={80} onChange={e=>setDraft(e.target.value)} placeholder="Name or address" />
     {search.status==='loading'&&<p role="status" className="text-sm text-muted-foreground">Searching hospitals...</p>}
     {search.status==='error'&&<p role="alert" className="text-sm text-muted-foreground">Search could not load. Change your search to try again.</p>}
     {search.status==='ready'&&<>
       <WorkflowGroup family="record" iconRows>{search.rows.map(item=>{const action=candidateAction(item,profile.organization_id);const meta=item.additionalClaim?{label:item.additionalClaim.status==='changes_requested'?'Changes requested':'Pending review',ariaLabel:item.additionalClaim.status==='changes_requested'?'Changes requested, add evidence':'Pending review, add evidence'}:hospitalCandidateMeta(action);return <MobileHospitalRow key={item.id} hospital={item} showAddress trailingValue={meta.label} ariaLabel={item.name+', '+(item.verified?'Verified facility':'Not verified')+', '+meta.ariaLabel+', '+item.address} disabled={action==='unavailable'} onOpen={()=>choose(item)}/>;})}</WorkflowGroup>
       {embedded&&search.rows.some(item=>candidateAction(item,profile.organization_id)==='unavailable'&&item.name.trim().toLowerCase()===draft.trim().toLowerCase())&&<p role="status" className="text-sm text-muted-foreground">This listing cannot be claimed.</p>}
       {!search.rows.length&&<p role="status" className="text-sm text-muted-foreground">No matching hospitals.</p>}
       <WorkflowActions><WorkflowPrimary onClick={()=>{setName(embedded&&search.rows.some(item=>item.name.trim().toLowerCase()===draft.trim().toLowerCase())?'':draft.trim());setStep('identity');}}>Register a different hospital</WorkflowPrimary></WorkflowActions>
     </>}
   </>}
   {step==='identity'&&<>
     <WorkflowInput focusOnEntry label="Legal hospital name" id="create-name" value={name} onChange={e=>setName(e.target.value)}/>
     {embedded&&demoPreviewEnabled?<WorkflowActions><WorkflowPrimary disabled={!name.trim()} onClick={()=>setStep('address')}>Continue</WorkflowPrimary></WorkflowActions>:demoPreviewEnabled?<>{addressFields}
     <div className="grid grid-cols-2 gap-3"><WorkflowInput label="Latitude" id="create-latitude" inputMode="decimal" value={lat} onChange={e=>{setLat(e.target.value);setPoint(false);}}/><WorkflowInput label="Longitude" id="create-longitude" inputMode="decimal" value={lon} onChange={e=>{setLon(e.target.value);setPoint(false);}}/></div>
     <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={point} onChange={e=>setPoint(e.target.checked)}/>I confirm the location coordinates for this demo.</label>
     <WorkflowActions><WorkflowPrimary disabled={!name.trim()||!address.trim()||!validCoordinates(lat,lon)||!point} onClick={()=>setStep('evidence')}>Continue</WorkflowPrimary></WorkflowActions></>:<WorkflowActions><WorkflowPrimary disabled={!name.trim()} onClick={()=>setStep('location')}>Choose location</WorkflowPrimary></WorkflowActions>}
   </>}
   {embedded&&step==='address'&&<>
     {addressFields}
     <WorkflowActions><WorkflowPrimary disabled={!address.trim()} onClick={()=>setStep('coordinates')}>Continue</WorkflowPrimary></WorkflowActions>
   </>}
   {embedded&&step==='coordinates'&&<>
     <p className="text-sm text-muted-foreground">Confirm the synthetic location. Live registrations use the map location picker.</p>
     <div className="grid grid-cols-2 gap-3"><WorkflowInput focusOnEntry label="Latitude" id="create-latitude" inputMode="decimal" value={lat} onChange={e=>{setLat(e.target.value);setPoint(false);}}/><WorkflowInput label="Longitude" id="create-longitude" inputMode="decimal" value={lon} onChange={e=>{setLon(e.target.value);setPoint(false);}}/></div>
     <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={point} onChange={e=>setPoint(e.target.checked)}/>I confirm the location coordinates for this demo.</label>
     <WorkflowActions><WorkflowPrimary disabled={!validCoordinates(lat,lon)||!point} onClick={()=>setStep('evidence')}>Continue</WorkflowPrimary></WorkflowActions>
   </>}
   {step==='location'&&<HospitalLocationEditor hospital={{name,address}} onBack={()=>setStep('identity')} onConfirmLocation={p=>{setAddress(p.address);setLat(String(p.latitude));setLon(String(p.longitude));setPoint(true);setStep('evidence');}}/>}
   {step==='document-type'&&candidate?.additionalClaim&&<>
     <WorkflowGroup family="record"><WorkflowRow label={candidate.name} detail={candidate.address} trailingValue={candidate.additionalClaim.status==='changes_requested'?'Changes requested':'Pending review'}/></WorkflowGroup>
     {candidate.additionalClaim.review_note&&<section className="surface-card rounded-card p-4"><p className="text-sm font-medium">Reviewer note</p><p className="mt-2 break-words text-sm text-muted-foreground">{candidate.additionalClaim.review_note}</p></section>}
     <p className="text-sm text-muted-foreground">Add a document to this claim. Previous evidence is retained.</p>
     <WorkflowGroup family="action">{Object.entries(evidenceKinds).map(([kind,label])=><WorkflowRow key={kind} label={label} onClick={()=>{if(kind!==documentType)setFile(null);setDocumentType(kind);setStep('evidence');}}/>)}</WorkflowGroup>
   </>}
   {step==='evidence'&&<>
     <p className="text-sm text-muted-foreground">{candidate?.additionalClaim?evidenceKinds[documentType]+' evidence':'Facility registration evidence'} (PDF or image, up to 10 MB).</p>
     <input ref={input} type="file" aria-label={candidate?.additionalClaim?'Claim evidence':'Registration evidence'} accept="application/pdf,image/jpeg,image/png" className="sr-only" onChange={e=>{const f=e.target.files?.[0];setFile(validEvidence(f)?f:null);setError(validEvidence(f)?'':'Choose a valid PDF or image up to 10 MB.');}}/>
     <WorkflowRow icon={Upload} label={file?'Selected document':'Select document'} detail={file?.name} onClick={()=>input.current?.click()}/>
     <WorkflowActions><WorkflowPrimary disabled={!file} onClick={()=>setStep('review')}>Review</WorkflowPrimary></WorkflowActions>
   </>}
   {step==='review'&&<>
     <WorkflowGroup><WorkflowRow label="Hospital" valueOnRight detail={candidate?.name||name}/><WorkflowRow label="Address" valueOnRight detail={candidate?.address||address}/><WorkflowRow label="Submission" valueOnRight detail={candidate?.additionalClaim?'Additional claim evidence':candidate?'Ownership claim':'New registration'}/><WorkflowRow label="Evidence" valueOnRight detail={file?.name}/>{candidate?.additionalClaim&&<WorkflowRow label="Document type" valueOnRight detail={evidenceKinds[documentType]}/>}</WorkflowGroup>
     <p className="text-sm text-muted-foreground">Platform review is required. This does not activate a facility.</p>
     <WorkflowActions><WorkflowPrimary disabled={busy||uncertain} onClick={submit}>Submit for review</WorkflowPrimary></WorkflowActions>
   </>}
   {step==='done'&&<>
     <p role="status" className="text-lg font-semibold">{outcome?.outcome==='claim_review'?'Ownership claim pending':outcome?.outcome==='verification_pending'?'Verification pending':'Hospital already in your organization'}</p>
     {embedded&&outcome?.facilityId&&<p className="text-sm text-muted-foreground">Facility {String(outcome.facilityId).slice(0,8)}</p>}
     <p className="text-sm text-muted-foreground">{demoPreviewEnabled?'The Demo submission is recorded for review. No operational activation occurred.':outcome?.outcome==='existing'?'No new hospital was created.':'Submitted for platform review. No operational activation occurred.'}</p>
     {refreshFailed&&<p role="status" className="text-sm text-muted-foreground">Submitted. The facilities list may need a refresh.</p>}
     <WorkflowActions><WorkflowPrimary disabled={busy} onClick={embedded?onOpenFacilities:close}>{embedded?'Open facilities':'Done'}</WorkflowPrimary></WorkflowActions>
   </>}
   {error&&<p role="alert" className="text-sm text-destructive">{error}</p>}
 </div>;
 if(embedded)return <section aria-label="Create hospital with Ivi" className="space-y-3" aria-busy={busy}>
   {(step==='search'||step==='done'||uncertain)&&<TapButton disabled={busy} className="min-h-[44px] flex items-center gap-1 text-sm text-muted-foreground" onClick={close}><ChevronLeft size={18}/>{step==='done'?'Return to guide':'Cancel registration'}</TapButton>}
   <WorkflowSheetNavigationProvider><DetailRailActionHost disabled>{workflow}</DetailRailActionHost></WorkflowSheetNavigationProvider>
 </section>;
 // The very same ModalShell, sticky workflow header, body, transition, and footer
 // host used by MobileHospitalDetailSheet for HospitalRecordWorkspace.
 return <MobileDetailSheet isOpen onClose={close} title={titles[step]} workflowActive mobileStack
   onWorkflowClose={close} workflowCloseDisabled={busy} workflow={workflow}/>;
}
