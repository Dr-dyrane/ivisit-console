import React,{useEffect,useRef,useState} from 'react';
import { Upload } from 'lucide-react';
import { MobileDetailSheet } from '../../mobile/MobileDetailSheet';
import { MobileHospitalRow } from '../../mobile/hospitals/MobileHospitalRow';
import { WorkflowActions,WorkflowGroup,WorkflowHeading,WorkflowRow,WorkflowPrimary,WorkflowInput } from '../../modals/hospital/HospitalWorkflowLayout';
import { useSearchDraft } from '../../../hooks/useSearchDraft';
import { candidateAction,validCoordinates,validEvidence,buildHospitalCreateCommand,getHospitalCreateSearchState,hospitalCandidateMeta } from './hospitalCreateModel';
import { previewHospitalSearch,previewHospitalSubmit } from './hospitalCreatePreviewService';
import { createHospitalLiveAdapter } from './hospitalCreateLiveService';
import { supabase,demoPreviewEnabled } from '../../../lib/supabase';
import { HospitalLocationEditor } from './HospitalLocationEditor';
const liveAdapter=createHospitalLiveAdapter(supabase);

export function HospitalCreateSheet({profile,onClose,onComplete,onOpenExisting}){
 const [step,setStep]=useState('search'),[query,setQuery]=useState(''),[searchResult,setSearchResult]=useState(null),[candidate,setCandidate]=useState(null);
 const [draft,setDraft]=useSearchDraft(query,setQuery);
 const [name,setName]=useState(''),[address,setAddress]=useState(''),[lat,setLat]=useState(''),[lon,setLon]=useState(''),[file,setFile]=useState(null),[point,setPoint]=useState(false);
 const [busy,setBusy]=useState(false),[error,setError]=useState(''),[outcome,setOutcome]=useState(null),[uncertain,setUncertain]=useState(false);
 const flight=useRef(false), input=useRef(null);
 const close=()=>{if(!flight.current)onClose();};
 const search=getHospitalCreateSearchState(draft,query,searchResult);
 useEffect(()=>{
   const key=query.trim();
   if(step!=='search'||key.length<2)return undefined;
   let current=true;
   setSearchResult(null);
   (demoPreviewEnabled?previewHospitalSearch(profile,key):liveAdapter.search(profile,key)).then(rows=>{if(current)setSearchResult({key,rows});},()=>{if(current)setSearchResult({key,error:true});});
   return ()=>{current=false;};
 },[query,step,profile]);
 const submitOnce=async work=>{if(flight.current)return;flight.current=true;setBusy(true);setError('');try{await work();}catch(e){setError(e.message);if(e.code==='SUBMISSION_UNCERTAIN')setUncertain(true);}finally{flight.current=false;setBusy(false);}};
 const reset=()=>{setCandidate(null);setFile(null);setPoint(false);setStep('search');setError('');};
 const choose=item=>{if(search.status!=='ready')return;const action=candidateAction(item,profile.organization_id);if(action==='existing'){onOpenExisting(item);return;}if(action==='unavailable')return;setCandidate(item);setStep('evidence');};
 const submit=()=>submitOnce(async()=>{
   if(!demoPreviewEnabled){const result=await liveAdapter.submit(profile,{candidate,name,address,lat,lon,file});setOutcome(result);setStep('done');onComplete?.();return;}
   // Synthetic metadata only; no private document bytes leave the browser.
   if(!validEvidence(file))throw Error('Select a valid document.');
   const suffix=file.type==='application/pdf'?'pdf':file.type==='image/png'?'png':'jpg';
   const docs=[{storagePath:'onboarding/'+profile.id+'/'+crypto.randomUUID()+'.'+suffix,documentType:'registration',originalName:file.name,mimeType:file.type,sizeBytes:file.size}];
   const result=await previewHospitalSubmit(profile,buildHospitalCreateCommand({orgId:profile.organization_id,candidate,name,address,lat,lon,documents:docs}));
   setOutcome(result);setStep('done');onComplete?.();
 });
 const back=()=>{setError('');if(step==='review')setStep('evidence');else if(step==='evidence'&&!candidate)setStep('identity');else reset();};
 const titles={search:'Add hospital',identity:'New hospital',location:'Confirm location',evidence:'Verification evidence',review:'Review submission',done:'Hospital submitted'};
 const workflow=<div className="mx-auto max-w-xl space-y-4" data-hospital-create-workflow data-create-step={step}>
   {step!=='location'&&<WorkflowHeading title={titles[step]} onBack={step==='search'||step==='done'||uncertain?undefined:back} backDisabled={busy}/>}
   {step==='search'&&<>
     <WorkflowInput focusOnEntry label="Search hospitals" id="create-search" value={draft} onChange={e=>setDraft(e.target.value)} placeholder="Name or address" />
     {search.status==='loading'&&<p role="status" className="text-sm text-muted-foreground">Searching hospitals...</p>}
     {search.status==='error'&&<p role="alert" className="text-sm text-muted-foreground">Search could not load. Change your search to try again.</p>}
     {search.status==='ready'&&<>
       <WorkflowGroup family="record" iconRows>{search.rows.map(item=>{const action=candidateAction(item,profile.organization_id);const meta=hospitalCandidateMeta(action);return <MobileHospitalRow key={item.id} hospital={item} showAddress trailingValue={meta.label} ariaLabel={item.name+', '+(item.verified?'Verified facility':'Not verified')+', '+meta.ariaLabel+', '+item.address} disabled={action==='unavailable'} onOpen={()=>choose(item)}/>;})}</WorkflowGroup>
       {!search.rows.length&&<p role="status" className="text-sm text-muted-foreground">No matching hospitals.</p>}
       <WorkflowActions><WorkflowPrimary onClick={()=>{setName(draft.trim());setStep('identity');}}>Register a different hospital</WorkflowPrimary></WorkflowActions>
     </>}
   </>}
   {step==='identity'&&<>
     <WorkflowInput focusOnEntry label="Legal hospital name" id="create-name" value={name} onChange={e=>setName(e.target.value)}/>
     {demoPreviewEnabled?<><WorkflowInput label="Address" id="create-address" value={address} onChange={e=>{setAddress(e.target.value);setPoint(false);}}/>
     <div className="grid grid-cols-2 gap-3"><WorkflowInput label="Latitude" id="create-latitude" inputMode="decimal" value={lat} onChange={e=>{setLat(e.target.value);setPoint(false);}}/><WorkflowInput label="Longitude" id="create-longitude" inputMode="decimal" value={lon} onChange={e=>{setLon(e.target.value);setPoint(false);}}/></div>
     <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={point} onChange={e=>setPoint(e.target.checked)}/>I confirm the location coordinates for this demo.</label>
     <WorkflowActions><WorkflowPrimary disabled={!name.trim()||!address.trim()||!validCoordinates(lat,lon)||!point} onClick={()=>setStep('evidence')}>Continue</WorkflowPrimary></WorkflowActions></>:<WorkflowActions><WorkflowPrimary disabled={!name.trim()} onClick={()=>setStep('location')}>Choose location</WorkflowPrimary></WorkflowActions>}
   </>}
   {step==='location'&&<HospitalLocationEditor hospital={{name,address}} onBack={()=>setStep('identity')} onConfirmLocation={p=>{setAddress(p.address);setLat(String(p.latitude));setLon(String(p.longitude));setPoint(true);setStep('evidence');}}/>}
   {step==='evidence'&&<>
     <p className="text-sm text-muted-foreground">Facility registration evidence (PDF or image, up to 10 MB).</p>
     <input ref={input} type="file" aria-label="Registration evidence" accept="application/pdf,image/jpeg,image/png" className="sr-only" onChange={e=>{const f=e.target.files?.[0];setFile(validEvidence(f)?f:null);setError(validEvidence(f)?'':'Choose a valid PDF or image up to 10 MB.');}}/>
     <WorkflowRow icon={Upload} label={file?'Selected document':'Select document'} detail={file?.name} onClick={()=>input.current?.click()}/>
     <WorkflowActions><WorkflowPrimary disabled={!file} onClick={()=>setStep('review')}>Review</WorkflowPrimary></WorkflowActions>
   </>}
   {step==='review'&&<>
     <WorkflowGroup><WorkflowRow label="Hospital" valueOnRight detail={candidate?.name||name}/><WorkflowRow label="Address" valueOnRight detail={candidate?.address||address}/><WorkflowRow label="Submission" valueOnRight detail={candidate?'Ownership claim':'New registration'}/><WorkflowRow label="Evidence" valueOnRight detail={file?.name}/></WorkflowGroup>
     <p className="text-sm text-muted-foreground">Platform review is required. This does not activate a facility.</p>
     <WorkflowActions><WorkflowPrimary disabled={busy||uncertain} onClick={submit}>Submit for review</WorkflowPrimary></WorkflowActions>
   </>}
   {step==='done'&&<>
     <p role="status" className="text-lg font-semibold">{outcome?.outcome==='claim_review'?'Ownership claim pending':outcome?.outcome==='verification_pending'?'Verification pending':'Hospital already in your organization'}</p>
     <p className="text-sm text-muted-foreground">{demoPreviewEnabled?'The Demo submission is recorded for review. No operational activation occurred.':outcome?.outcome==='existing'?'No new hospital was created.':'Submitted for platform review. No operational activation occurred.'}</p>
     <WorkflowActions><WorkflowPrimary onClick={close}>Done</WorkflowPrimary></WorkflowActions>
   </>}
   {error&&<p role="alert" className="text-sm text-destructive">{error}</p>}
 </div>;
 // The very same ModalShell, sticky workflow header, body, transition, and footer
 // host used by MobileHospitalDetailSheet for HospitalRecordWorkspace.
 return <MobileDetailSheet isOpen onClose={close} title={titles[step]} workflowActive
   onWorkflowClose={close} workflowCloseDisabled={busy} workflow={workflow}/>;
}
