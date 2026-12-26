import {useEffect,useState} from 'react';
import {driverManagementService} from '../../../services/driverManagementService';
import {readScopedUnit} from './useHospitalFleetUnit';
import {isScopedReadiness} from './useHospitalFleetOperations';
import {isValidUUID} from '../../../lib/utils';

// Read-only overview verdict. Never infer readiness from reported availability.
export function useFleetReadinessSummary(unit,enabled){
  const {record,actor,actorKey}=unit;
  const key=JSON.stringify([actorKey,record?.id,record?.hospital_id,record?.organization_id,record?.updated_at,record?.status,record?.profile_id,record?.current_call]);
  const [result,setResult]=useState(null);
  useEffect(()=>{
    if(!enabled||!record?.id)return;
    let stopped=false,sequence=0,pending=false,deadline;
    const refresh=async()=>{
      if(stopped||pending||document.visibilityState==='hidden')return;
      pending=true;const request=++sequence;
      deadline=window.setTimeout(()=>{
        if(stopped||sequence!==request)return;
        sequence++;pending=false;setResult({key,value:'unknown'});
      },8000);
      try{
        const {record:current,station}=await readScopedUnit(record,record.hospital_id??null,actor);
        const organizationId=current.organization_id||station?.organization_id;
        if(!isValidUUID(organizationId))throw new Error('Invalid scope');
        const snapshot=await driverManagementService.getDispatchReadiness(current.id,null);
        if(!isScopedReadiness(snapshot,current,organizationId))throw new Error('Invalid readiness');
        if(!stopped&&sequence===request)setResult({key,value:snapshot.ready?'ready':'not-ready'});
      }catch{
        if(!stopped&&sequence===request)setResult({key,value:'unknown'});
      }finally{
        if(sequence===request){window.clearTimeout(deadline);pending=false;}
      }
    };
    setResult(null);
    void refresh();
    const timer=window.setInterval(refresh,10000);
    window.addEventListener('focus',refresh);
    document.addEventListener('visibilitychange',refresh);
    return ()=>{stopped=true;window.clearInterval(timer);window.clearTimeout(deadline);window.removeEventListener('focus',refresh);document.removeEventListener('visibilitychange',refresh);};
    // The key captures every record and principal field that invalidates this verdict.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  },[enabled,key]);
  return !enabled?'unchecked':result?.key===key?result.value:'checking';
}
