import {useEffect,useState} from 'react';
import {isValidUUID} from '../../../lib/utils';
import {getAmbulances} from '../../../services/ambulancesService';
import {driverManagementService as service} from '../../../services/driverManagementService';
import {readScopedUnit} from '../ambulances/useHospitalFleetUnit';
import {isScopedReadiness} from '../ambulances/useHospitalFleetOperations';

// Read current staffing, never infer a team-wide shortage or claim bed
// freshness from generic hospital/availability timestamps.
export const READINESS_WINDOW_MS=15000;
export function readinessActor(profile, enabled) {
  if(!enabled||!isValidUUID(profile?.id)||profile.is_active!==true||
     !['admin','org_admin'].includes(profile.role)||
     (profile.role==='org_admin'&&!isValidUUID(profile.organization_id)))return null;
  return {id:profile.id,role:profile.role,organization_id:profile.organization_id||null,
    hospital_ids:Array.isArray(profile.hospital_ids)?profile.hospital_ids:[],
    organization_scope:profile.organization_scope||null};
}
const candidate=(row)=>isValidUUID(row?.id)&&row.retired_at===null&&row.current_call===null&&row.profile_id===null&&String(row.status).toLowerCase()==='available';
export async function readTodayStaffing(actor, deps={list:getAmbulances,read:readScopedUnit,staffing:(...args)=>service.getActiveStaffing(...args),readiness:(...args)=>service.getDispatchReadiness(...args)}, now=Date.now) {
  const startedAt=now();
  const rows=await deps.list({...(actor.role==='org_admin'?{organization_id:actor.organization_id}:{}),limit:8,quiet:true});
  if(!Array.isArray(rows)||rows.length>8)return null;
  // A bounded sample can establish one positive instance, never a fleet total.
  const selected=rows.find(candidate);
  if(!selected)return null;
  const {record,station}=await deps.read(selected,selected.hospital_id??null,actor);
  const organizationId=record?.organization_id||station?.organization_id;
  if(!candidate(record)||!isValidUUID(organizationId)||record.id!==selected.id||
     (actor.role==='org_admin'&&organizationId!==actor.organization_id))return null;
  const active=await deps.staffing(record.id,organizationId);
  if(active!==null)return null;
  const check=await deps.readiness(record.id,null);
  if(!isScopedReadiness(check,record,organizationId)||check.staffed!==false||
     check.responder_id!==null||check.ready!==false||check.status_ready!==true||
     check.organization_ready!==true||check.facility_ready!==true||check.no_conflicting_call!==true||
     !Array.isArray(check.reasons)||!check.reasons.includes('responder_not_linked'))return null;
  const checkedAt=now();
  if(checkedAt<startedAt||checkedAt-startedAt>=READINESS_WINDOW_MS)return null;
  return {checkedAt,row:{id:'ivi-staffing',label:'An ambulance needs a driver',meta:'Staffing',detail:'One available vehicle has no current driver assignment. Review the fleet before assigning a responder.',actionLabel:'Review fleet',path:'/ambulances',tone:'warning'}};
}
export function useTodayReadiness(profile, enabled) {
  const actor=readinessActor(profile,enabled), key=JSON.stringify(actor);
  const [result,setResult]=useState(null);
  useEffect(()=>{
    const scoped=JSON.parse(key);
    if(!scoped)return undefined;
    let disposed=false,sequence=0,timer,expiry;
    const refresh=async(event)=>{
      const current=++sequence;
      if(event||document.visibilityState==='hidden'){clearTimeout(expiry);setResult(null);}
      if(document.visibilityState==='hidden')return;
      try{
        const next=await readTodayStaffing(scoped);
        if(!disposed&&sequence===current){
          clearTimeout(expiry);
          if(next&&document.visibilityState!=='hidden'){
            setResult({key,...next});
            expiry=setTimeout(()=>setResult(null),READINESS_WINDOW_MS);
          }else setResult(null);
        }
      }catch{if(!disposed&&sequence===current){clearTimeout(expiry);setResult(null);}}
    };
    void refresh();
    timer=setInterval(refresh,10000);
    window.addEventListener('focus',refresh);
    document.addEventListener('visibilitychange',refresh);
    return ()=>{disposed=true;clearInterval(timer);clearTimeout(expiry);window.removeEventListener('focus',refresh);document.removeEventListener('visibilitychange',refresh);};
  },[key]);
  return actor&&result?.key===key&&Date.now()-result.checkedAt>=0&&Date.now()-result.checkedAt<READINESS_WINDOW_MS?result.row:null;
}
