import React,{useState,useRef} from 'react';
import { Hospital, Upload } from 'lucide-react';
import { Sheet,SheetContent,SheetTitle,SheetDescription } from '../../ui/sheet';
import { Button } from '../../ui/button';
import { WorkflowRow,WorkflowPrimary,WorkflowInput } from '../../modals/hospital/HospitalWorkflowLayout';
import { WorkflowSheetHeader,WorkflowSheetNavigationProvider } from '../../mobile/canon/WorkflowSheetNavigation';
import { useNavigation } from '../../../contexts/NavigationContext';
import { candidateAction,validCoordinates,validEvidence,buildHospitalCreateCommand } from './hospitalCreateModel';
import { previewHospitalSearch,previewHospitalSubmit } from './hospitalCreatePreviewService';

export function HospitalCreateSheet({profile,onClose,onComplete,onOpenExisting}){
 const {isPhone}=useNavigation();
 const [step,setStep]=useState('search'),[query,setQuery]=useState(''),[searched,setSearched]=useState(''),[results,setResults]=useState(null),[candidate,setCandidate]=useState(null);
 const [name,setName]=useState(''),[address,setAddress]=useState(''),[lat,setLat]=useState(''),[lon,setLon]=useState(''),[file,setFile]=useState(null),[point,setPoint]=useState(false);
 const [busy,setBusy]=useState(false),[error,setError]=useState(''),[outcome,setOutcome]=useState(null);
 const flight=useRef(false), input=useRef(null);
 const submitOnce=async work=>{if(flight.current)return;flight.current=true;setBusy(true);setError('');try{await work();}catch(e){setError(e.message);}finally{flight.current=false;setBusy(false);}};
 const search=()=>submitOnce(async()=>{const q=query.trim();if(q.length<2)return;setResults(await previewHospitalSearch(profile,q));setSearched(q);});
 const reset=()=>{setCandidate(null);setFile(null);setPoint(false);setStep('search');setError('');};
 const choose=item=>{const action=candidateAction(item,profile.organization_id);if(action==='existing'){onOpenExisting(item);return;}if(action==='unavailable')return;setCandidate(item);setStep('evidence');};
 const submit=()=>submitOnce(async()=>{
   // Synthetic metadata only; no private document bytes leave the browser.
   if(!validEvidence(file))throw Error('Select a valid document.');
   const suffix=file.type==='application/pdf'?'pdf':file.type==='image/png'?'png':'jpg';
   const docs=[{storagePath:'onboarding/'+profile.id+'/'+crypto.randomUUID()+'.'+suffix,documentType:'registration',originalName:file.name,mimeType:file.type,sizeBytes:file.size}];
   const result=await previewHospitalSubmit(profile,buildHospitalCreateCommand({orgId:profile.organization_id,candidate,name,address,lat,lon,documents:docs}));
   setOutcome(result);setStep('done');onComplete?.();
 });
 const titles={search:'Add hospital',identity:'New hospital',evidence:'Verification evidence',review:'Review submission',done:'Hospital submitted'};
 return <Sheet open onOpenChange={open=>{if(!open&&!busy)onClose();}}>
   <SheetContent side={isPhone?'bottom':'right'} hideCloseButton data-modal-shell className={'flex flex-col gap-3 overflow-hidden p-4 '+(isPhone?'h-[90dvh]':'w-full sm:max-w-md')}>
    <SheetTitle className="sr-only">{titles[step]}</SheetTitle><SheetDescription className="sr-only">Isolated demo hospital registration</SheetDescription>
    <WorkflowSheetNavigationProvider onClose={onClose} closeDisabled={busy}>
     <WorkflowSheetHeader title={titles[step]} onBack={step==='search'||step==='done'?undefined:()=>{setError('');if(step==='review')setStep('evidence');else if(step==='evidence'&&!candidate)setStep('identity');else reset();}} backDisabled={busy}/>
    </WorkflowSheetNavigationProvider>
    <div className="min-h-0 flex-1 overflow-y-auto space-y-4">
     <p className="text-xs text-muted-foreground">Demo only · no real facility or document is submitted</p>
     {step==='search'&&<>
       <form onSubmit={e=>{e.preventDefault();search();}} className="space-y-3">
         <WorkflowInput label="Search hospitals" id="create-search" value={query} onChange={e=>{setQuery(e.target.value);setResults(null);setError('');}} disabled={busy} placeholder="Name or address"/>
         <Button type="submit" variant="outline" disabled={busy||query.trim().length<2} className="w-full">Search</Button>
       </form>
       {results!==null&&searched===query.trim()&&<><div className="space-y-2">{results.map(item=>{const action=candidateAction(item,profile.organization_id);return <WorkflowRow key={item.id} icon={Hospital} label={item.name} detail={item.address} trailingValue={action==='existing'?'In your organization':action==='claim'?'Claim':'Unavailable'} onClick={action==='unavailable'?undefined:()=>choose(item)} disabled={busy}/>;})}
       {!results.length&&<p className="text-sm text-muted-foreground">No matching hospitals.</p>}</div><Button variant="outline" className="w-full" onClick={()=>{setName(searched);setStep('identity');}}>Register a different hospital</Button></>}
     </>}
     {step==='identity'&&<div className="space-y-4">
       <WorkflowInput label="Legal hospital name" id="create-name" value={name} onChange={e=>setName(e.target.value)}/>
       <WorkflowInput label="Address" id="create-address" value={address} onChange={e=>{setAddress(e.target.value);setPoint(false);}}/>
       <div className="grid grid-cols-2 gap-3"><WorkflowInput label="Latitude" id="create-latitude" inputMode="decimal" value={lat} onChange={e=>{setLat(e.target.value);setPoint(false);}}/><WorkflowInput label="Longitude" id="create-longitude" inputMode="decimal" value={lon} onChange={e=>{setLon(e.target.value);setPoint(false);}}/></div>
       <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={point} onChange={e=>setPoint(e.target.checked)}/>I confirm the location coordinates for this demo.</label>
       <Button variant="outline" className="w-full" disabled={!name.trim()||!address.trim()||!validCoordinates(lat,lon)||!point} onClick={()=>setStep('evidence')}>Continue</Button>
     </div>}
     {step==='evidence'&&<div className="space-y-3"><p className="text-sm text-muted-foreground">Select facility registration evidence (PDF or image, up to 10 MB).</p><input ref={input} type="file" aria-label="Registration evidence" accept="application/pdf,image/jpeg,image/png" className="sr-only" onChange={e=>{const f=e.target.files?.[0];setFile(validEvidence(f)?f:null);setError(validEvidence(f)?'':'Choose a valid PDF or image up to 10 MB.');}}/><Button variant="outline" className="w-full" onClick={()=>input.current?.click()}><Upload size={17}/>{file?file.name:'Select document'}</Button><Button variant="outline" className="w-full" disabled={!file} onClick={()=>setStep('review')}>Review</Button></div>}
     {step==='review'&&<div className="space-y-3"><dl className="space-y-3 text-sm"><div className="flex justify-between gap-4"><dt>Hospital</dt><dd className="text-right">{candidate?.name||name}</dd></div><div className="flex justify-between gap-4"><dt>Address</dt><dd className="text-right">{candidate?.address||address}</dd></div><div className="flex justify-between gap-4"><dt>Submission</dt><dd>{candidate?'Ownership claim':'New registration'}</dd></div><div className="flex justify-between gap-4"><dt>Evidence</dt><dd className="text-right break-all">{file?.name}</dd></div></dl><p className="text-sm text-muted-foreground">Platform review is required. This does not activate a facility.</p><WorkflowPrimary disabled={busy} onClick={submit}>Submit for review</WorkflowPrimary></div>}
     {step==='done'&&<div className="space-y-4"><p role="status" className="text-lg font-semibold">{outcome?.outcome==='claim_review'?'Ownership claim pending':outcome?.outcome==='verification_pending'?'Verification pending':'Hospital already in your organization'}</p><p className="text-sm text-muted-foreground">The Demo submission is recorded for review. No operational activation occurred.</p><Button variant="outline" className="w-full" onClick={onClose}>Done</Button></div>}
     {error&&<p role="alert" className="text-sm text-destructive">{error}</p>}
    </div>
   </SheetContent>
 </Sheet>;
}
