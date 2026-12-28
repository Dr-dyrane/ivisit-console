import React,{useEffect,useMemo,useRef,useState} from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { Building2, Check, ChevronLeft, ArrowRight } from 'lucide-react';
import { WorkflowGroup, WorkflowRow, WorkflowPrimary } from '../../../components/modals/hospital/HospitalWorkflowLayout';
import { TapButton } from '../../../components/mobile/canon/Tap';
import { useWorkflowSheetNavigation } from '../../../components/mobile/canon/WorkflowSheetNavigation';
import { StaffScheduleForm } from '../../../components/modals/staff-scheduling/StaffScheduleForm';
import { createScheduleDraft } from '../../../components/modals/staff-scheduling/schedulePresentation';
import { staffSchedulingKeys } from '../../../hooks/staff-scheduling/staffScheduling.queryKeys';
import { canOfferIviSchedule, confirmIviSchedule, loadIviScheduleFacilities, loadIviScheduleRoster, facilityScheduleBounds } from '../../../services/staff-scheduling/iviSchedule';

const scopeKey=profile=>[profile?.id,profile?.role,profile?.organization_id].join(':');
export function IviSchedulePanel(props) {
  if(!canOfferIviSchedule(props.profile))return <p role="alert">Your role cannot create clinician shifts here. Use Staff schedules with an authorized account.</p>;
  return <ScheduleDraft key={scopeKey(props.profile)} {...props}/>;
}
function ScheduleDraft({profile,onCancel,onOpenSchedules,onBusy,onSettlement}){
  const queryClient=useQueryClient();
  const sheetNavigation=useWorkflowSheetNavigation();
  const [facilities,setFacilities]=useState([]),[facility,setFacility]=useState(null),[roster,setRoster]=useState([]);
  const [draft,setDraft]=useState(null),[phase,setPhase]=useState('loading'),[error,setError]=useState(null),[expanded,setExpanded]=useState(false);
  const [receipt,setReceipt]=useState(null);
  const alive=useRef(false),lock=useRef(false),cancelled=useRef(false);
  const profileRef=useRef(profile);profileRef.current=profile;
  const window=useMemo(()=>facilityScheduleBounds(facility),[facility]);
  useEffect(()=>{
    alive.current=true;
    let active=true;
    loadIviScheduleFacilities(profileRef.current).then(rows=>{if(active&&!cancelled.current){setFacilities(rows);setPhase('facility');}}).catch(()=>{if(active&&!cancelled.current){setError('Could not load your authorized facilities.');setPhase('facility');}});
    return()=>{active=false;alive.current=false;};
  },[]);
  const chooseFacility=async id=>{
    if(lock.current)return;
    lock.current=true;setPhase('loading');setError(null);
    try {
      const selected=await loadIviScheduleRoster(profileRef.current,id);
      if(!alive.current||cancelled.current)return;
      setFacility(selected.facility);setRoster(selected.roster);
      setDraft(createScheduleDraft({hospitalId:id,timezone:selected.facility.timezone}));
      setPhase('draft');
    } catch(error) {if(alive.current&&!cancelled.current){setError(error?.outcome==='blocked'?error.message:'Could not load the clinician roster.');setPhase('facility');}}
    finally{lock.current=false;}
  };
  const submit=async()=>{
    if(lock.current||phase!=='draft'||!draft||!canOfferIviSchedule(profileRef.current))return;
    lock.current=true;setPhase('sending');setError(null);onBusy?.(true);
    try {
      const result=await confirmIviSchedule({profile:profileRef.current,draft,facilitySnapshot:facility,confirmed:true});
      if(!alive.current||cancelled.current)return;
      setReceipt(result.id);setDraft(null);setPhase('success');onSettlement?.('confirmed');
      // The required readback already succeeded. Cache refresh failure is not
      // a reason to retry the committed action.
      await Promise.allSettled([
        queryClient.invalidateQueries({queryKey:staffSchedulingKeys.root}),
        queryClient.invalidateQueries({queryKey:['hospitals']}),
      ]);
    } catch(error) {
      if(alive.current){
        if(error?.outcome==='blocked'){setError(error.message);setPhase('draft');}
        else {setDraft(null);setPhase('uncertain');onSettlement?.('uncertain');}
      }
    } finally {lock.current=false;onBusy?.(false);}
  };
  const busy=phase==='sending';
  const cancel=()=>{if(phase!=='sending'){cancelled.current=true;setPhase('cancelled');setDraft(null);onCancel?.();}};
  if(phase==='cancelled')return null;
  if(phase==='success'||phase==='uncertain')return <section aria-label="Shift creation result" className="space-y-4">
    <div className="surface-card rounded-card p-5 space-y-3">
      {phase==='success'?<><Check className="text-green-600" aria-hidden="true"/><h3 className="text-xl font-semibold">Shift added</h3><p className="text-sm text-muted-foreground">Verified in Staff schedules · {receipt?.slice(0,8)}</p></>:<><h3 className="text-xl font-semibold">Check Staff schedules</h3><p role="alert" className="text-sm text-muted-foreground">The change could not be verified. Check Staff schedules before trying again.</p></>}
    </div><WorkflowPrimary onClick={onOpenSchedules}>Open Staff schedules <ArrowRight size={16}/></WorkflowPrimary>
  </section>;
  if(phase==='draft'||busy)return <section aria-label="Create clinician shift" className="space-y-3" aria-busy={busy}>
    {!sheetNavigation&&<TapButton className="flex items-center gap-1 min-h-[44px] text-sm text-muted-foreground" disabled={busy} onClick={cancel}><ChevronLeft size={18}/>Cancel shift</TapButton>}
    <StaffScheduleForm controller={{activeTab:'add',cancelForm:()=>{setDraft(null);setError(null);setPhase('facility');},canMutate:true, draft, formErrors:{}, mutationPending:busy,selectedFacility:facility,setDraft,staffList:roster,submit,window}}/>
    {error&&<p role="alert" className="px-2 text-sm text-destructive">{error}</p>}
  </section>;
  return <section aria-label="Create clinician shift" className="space-y-3">
    <TapButton className="flex items-center gap-1 min-h-[44px] text-sm text-muted-foreground" onClick={cancel}><ChevronLeft size={18}/>Cancel shift</TapButton>
    <div className="surface-card rounded-card p-5 space-y-3">
      <h3 className="text-xl font-semibold">Which facility?</h3>
      {phase==='loading'?<p role="status" className="text-sm text-muted-foreground">Loading authorized schedule information…</p>:<>
        {facilities.length?<WorkflowGroup family="filter" iconRows>{(expanded?facilities:facilities.slice(0,4)).map(row=><WorkflowRow key={row.id} icon={Building2} label={row.name} detail={row.timezone||undefined} onClick={()=>chooseFacility(row.id)}/>)}</WorkflowGroup>:!error&&<p className="text-sm text-muted-foreground">No authorized facilities are available.</p>}
        {facilities.length>4&&<TapButton className="min-h-11 text-sm" onClick={()=>setExpanded(!expanded)}>{expanded?'Show fewer':'See more ('+(facilities.length-4)+')'}</TapButton>}
        {error&&<p role="alert" className="text-sm text-destructive">{error}</p>}
      </>}
    </div>
  </section>;
}
