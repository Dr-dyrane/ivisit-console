import React,{useEffect,useRef,useState} from 'react';
import {useQueryClient} from '@tanstack/react-query';
import {ArrowRight,Building2,Check} from 'lucide-react';
import {WorkflowGroup,WorkflowRow,WorkflowPrimary,WorkflowBack} from '../../../components/modals/hospital/HospitalWorkflowLayout';
import {TapButton} from '../../../components/mobile/canon/Tap';
import {bedIdentity} from '../../../constants/recordIdentity';
import {bedCategoryLabel} from '../../../components/modals/hospital/hospitalBedWorkspaceModel';
import {isInitialBedInventory,readBedCategoryCounts,parseCapacity} from '../../../services/hospitals/recoveredBedInventory';
import {canOfferIviBedCapacity,bedScopeKey,loadIviBedFacilities,loadIviBedSnapshot,validateIviBedDraft,confirmIviBedChange} from '../../../services/hospitals/iviBedCapacity';
import {CopilotComposer} from './CopilotComposer';

const clean=value=>String(value||'').trim().toLowerCase().replace(/\s+/g,' ');
export function IviBedCapacityPanel(props){
  if(!canOfferIviBedCapacity(props.profile))return <p role="alert">Bed changes are unavailable here. Use the authorized Hospitals workspace.</p>;
  return <BedDraft key={bedScopeKey(props.profile)} {...props}/>;
}
function BedDraft({profile,onCancel,onOpenBeds,onBusy,onSettlement}){
  const queryClient=useQueryClient();
  const [phase,setPhase]=useState('loading'),[facilities,setFacilities]=useState([]),[snapshot,setSnapshot]=useState(null);
  const [draft,setDraft]=useState(null),[error,setError]=useState(null),[expanded,setExpanded]=useState(false);
  const [receipt,setReceipt]=useState(null),[attested,setAttested]=useState(false),[reply,setReply]=useState('');
  const live=useRef(false),lock=useRef(false),profileRef=useRef(profile);profileRef.current=profile;
  useEffect(()=>{let active=true;live.current=true;loadIviBedFacilities(profile).then(rows=>{if(active){setFacilities(rows);setPhase('facility');}}).catch(()=>{if(active){setError('Authorized hospitals could not be loaded.');setPhase('facility');}});
    return()=>{active=false;live.current=false;};
    // The keyed wrapper discards the draft on scope changes.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  },[]);
  const load=async id=>{
    if(lock.current)return;lock.current=true;setError(null);setPhase('loading');
    try{const fresh=await loadIviBedSnapshot(profileRef.current,id);if(live.current){setSnapshot(fresh);setDraft(null);setAttested(false);setReply('');setExpanded(false);setPhase('type');}}
    catch(e){if(live.current){setError(e?.outcome==='blocked'?e.message:'Current bed inventory could not be loaded.');setPhase('facility');}}
    finally{lock.current=false;}
  };
  const chooseType=category=>{
    setError(null);setReply('');setAttested(false);
    setDraft(category==='total'?{kind:'total'}:{kind:'category',category});setPhase('value');
  };
  const reduce=draft?.kind==='total'&&parseCapacity(draft.next)!==null&&parseCapacity(draft.next)<snapshot?.total;
  const initial=draft?.kind==='total'&&isInitialBedInventory(snapshot);
  const valueLabel=phase==='initialAvailable'?'How many of the new total are available?':phase==='initialIcu'?'How many available beds are ICU?':draft?.kind==='total'?'What is the new total capacity?':`How many ${bedCategoryLabel(draft?.category)} are available?`;
  const counts=readBedCategoryCounts(snapshot);
  const categoryChoices=snapshot?.categoryInventorySupported===true&&!isInitialBedInventory(snapshot)?[...(counts||[])]:[];
  const enterValue=value=>{
    const count=parseCapacity(value);
    if(count===null){setError('Enter a whole number of zero or more.');return;}
    const next={...draft,[phase==='value'?'next':phase]:String(count)};
    if(initial&&phase==='value'){if(count===0){setError('Enter a different total.');return;}setDraft(next);setPhase('initialAvailable');return;}
    if(initial&&phase==='initialAvailable'){if(count>parseCapacity(draft.next)){setError('Available beds cannot exceed total capacity.');return;}setDraft(next);setPhase('initialIcu');return;}
    const problem=validateIviBedDraft(snapshot,next);
    if(problem){setError(problem);return;}
    setDraft(next);setPhase('review');
  };
  const ask=question=>{
    if(lock.current)return;
    setError(null);
    if(phase==='facility'){
      const exact=facilities.filter(row=>[row.name,row.display_id].filter(Boolean).some(v=>clean(v)===clean(question)));
      if(exact.length===1)void load(exact[0].id);else setError('Choose one of your authorized hospitals. Use its exact name or listed reference.');
    }else if(phase==='type'){
      if(['total','total capacity','total beds','all beds'].includes(clean(question)))chooseType('total');
      else {const matches=categoryChoices.filter(([key])=>[key,bedCategoryLabel(key)].some(v=>clean(v)===clean(question)));
        if(matches.length===1)chooseType(matches[0][0]);else setError('Choose an existing bed type from this hospital, or total capacity.');}
    }else if(['value','initialAvailable','initialIcu'].includes(phase)){
      const input=String(question).trim().match(/^(\d{1,10})(?:\s+beds?)?[.!]?$/i);
      if(!input){setError('Enter the absolute count, for example 4.');return;}
      setReply(question);enterValue(input[1]);
    }
  };
  const submit=async()=>{
    if(lock.current||phase!=='review'||!canOfferIviBedCapacity(profileRef.current)||reduce&&!attested)return;
    lock.current=true;setPhase('saving');setError(null);onBusy?.(true);
    try{
      const latest=await confirmIviBedChange({profile:profileRef.current,snapshot,draft,confirmed:true,confirmedInventory:attested,isCurrent:()=>live.current});
      if(live.current){setReceipt(latest);setPhase('success');onSettlement?.('confirmed');}
      await Promise.allSettled([queryClient.invalidateQueries({queryKey:['hospitals']}),queryClient.invalidateQueries({queryKey:['hospital']}),queryClient.invalidateQueries({queryKey:['map']})]);
    }catch(e){if(live.current){if(e?.outcome==='blocked'){setError(e.message);setPhase('blocked');}else{setPhase('uncertain');onSettlement?.('uncertain');}}}
    finally{lock.current=false;onBusy?.(false);}
  };
  const busy=phase==='saving';
  const before=draft?.kind==='total'?snapshot?.total:counts?.get(draft?.category);
  const typeLabel=draft?.kind==='total'?'Total capacity':bedCategoryLabel(draft?.category);
  const delta=parseCapacity(draft?.next)-before;
  const projectedAvailable=draft?.kind==='category'?snapshot?.available+delta:initial?draft.initialAvailable:snapshot?.available;
  if(['success','uncertain'].includes(phase))return <section aria-label="Bed change result" className="space-y-3">
    <div className="surface-card rounded-card p-5 space-y-2">{phase==='success'?<><Check className="text-green-600" aria-hidden="true"/><h3 className="text-xl font-semibold">Demo capacity updated</h3><p className="text-sm">{receipt.name} · {typeLabel}: {draft.kind==='total'?receipt.total:readBedCategoryCounts(receipt)?.get(draft.category)}</p><p className="text-xs text-muted-foreground">Verified against the isolated Demo inventory. No real capacity was changed.</p></>:<><h3 className="text-xl font-semibold">Check current capacity</h3><p role="alert">The change could not be verified. Check Beds before making another change.</p></>}</div>
    <WorkflowPrimary onClick={onOpenBeds}>Open Beds <ArrowRight size={16}/></WorkflowPrimary>
  </section>;
  return <section aria-label="Bed capacity conversation" aria-busy={busy||phase==='loading'} className="space-y-3">
    <p className="text-xs text-muted-foreground px-1">Demo · changes affect synthetic inventory only</p>
    <TapButton className="min-h-11 px-2 text-sm text-muted-foreground" disabled={busy} onClick={onCancel}>Cancel bed change</TapButton>
    {phase==='loading'&&<p role="status">Checking authorized bed inventory…</p>}
    {phase==='facility'&&<><h3 className="text-xl font-semibold">Which hospital?</h3>{!facilities.length&&!error&&<p>No authorized hospitals are available.</p>}
      <WorkflowGroup family="filter" iconRows>{(expanded?facilities:facilities.slice(0,4)).map(row=><WorkflowRow key={row.id} icon={Building2} label={row.name} detail={row.display_id||undefined} onClick={()=>load(row.id)}/>)}</WorkflowGroup>
      {facilities.length>4&&<WorkflowBack onClick={()=>setExpanded(!expanded)}>{expanded?'Show fewer':'See more ('+(facilities.length-4)+')'}</WorkflowBack>}
    </>}
    {phase==='type'&&<><h3 className="text-xl font-semibold">What would you like to configure?</h3><p className="text-sm text-muted-foreground">{snapshot.name}</p><WorkflowGroup family="filter" iconRows><WorkflowRow label="Total capacity" {...bedIdentity('all')} trailingValue={snapshot.total} onClick={()=>chooseType('total')}/>
      {(expanded?categoryChoices:categoryChoices.slice(0,3)).map(([key,count])=><WorkflowRow key={key} label={bedCategoryLabel(key)} {...bedIdentity(key)} trailingValue={count+' available'} onClick={()=>chooseType(key)}/>)}</WorkflowGroup>
      {categoryChoices.length>3&&<WorkflowBack onClick={()=>setExpanded(!expanded)}>{expanded?'Show fewer':'See more ('+(categoryChoices.length-3)+')'}</WorkflowBack>}
      {!categoryChoices.length&&!isInitialBedInventory(snapshot)&&<p className="text-sm text-muted-foreground">Category editing is unavailable until current inventory can be verified.</p>}
    </>}
    {['value','initialAvailable','initialIcu'].includes(phase)&&<><p className="text-xs text-muted-foreground">{snapshot.name} · {typeLabel}</p><h3 className="text-xl font-semibold">{valueLabel}</h3><p className="text-sm text-muted-foreground">Current {phase==='value'?(draft.kind==='total'?'total':'available'):phase==='initialAvailable'?'available':'ICU available'}: {phase==='value'?before:phase==='initialAvailable'?snapshot.available:snapshot.icu}</p>{reply&&error&&<p className="ml-auto w-fit rounded-card surface-card px-3 py-2 text-sm">{reply}</p>}</>}
    {(phase==='review'||busy)&&<><h3 className="text-xl font-semibold">Review the bed change</h3><WorkflowGroup family="field"><WorkflowRow label="Hospital" detail={snapshot.name}/><WorkflowRow label={typeLabel} trailingValue={before+' → '+draft.next}/>{draft.kind==='category'&&<WorkflowRow label="Total beds" trailingValue={snapshot.total}/>}<WorkflowRow label="Available beds after" trailingValue={projectedAvailable}/><WorkflowRow label="Beds committed" detail={`Across ${snapshot.commitmentCount} active reservation${snapshot.commitmentCount===1?'':'s'} at this hospital`} trailingValue={snapshot.activeCommitments}/>{initial&&<WorkflowRow label="ICU available included" trailingValue={draft.initialIcu}/>}</WorkflowGroup>
      {reduce&&<label className="text-sm flex gap-2 items-start"><input type="checkbox" checked={attested} disabled={busy} onChange={e=>setAttested(e.target.checked)}/>I confirm that no occupied, reserved or committed bed is removed.</label>}
      <WorkflowPrimary disabled={busy||reduce&&!attested} onClick={submit}>{busy?'Verifying change…':'Confirm Demo bed change'}</WorkflowPrimary><WorkflowBack disabled={busy} onClick={()=>{setAttested(false);setPhase('type');}}>Change selection</WorkflowBack>
    </>}
    {phase==='blocked'&&<WorkflowPrimary onClick={()=>load(snapshot.hospitalId)}>Reload inventory</WorkflowPrimary>}
    {error&&<p role="alert" className="text-sm text-destructive px-1">{error}</p>}
    {['facility','type','value','initialAvailable','initialIcu'].includes(phase)&&<CopilotComposer onAsk={ask}/>}
  </section>;
}
