import { useEffect, useRef, useState } from 'react';
import { readScopedUnit } from './useHospitalFleetUnit';
import { driverManagementService as service } from '../../../services/driverManagementService';
import { isScopedReadiness, validStaffing } from './useHospitalFleetOperations';
import { isValidUUID } from '../../../lib/utils';

// Temporarily inspect a background disclosure without changing the active
// workflow, its input values or step. Every disclosure uses the existing
// exact authorized receiver. This controller never writes a record.
export function useFleetContextPeek({unit,stationId,allowed}){
  const {record,actor,actorKey}=unit;
  const [kind,setKind]=useState(null);
  const [data,setData]=useState(null);
  const [error,setError]=useState('');
  const [loading,setLoading]=useState(false);
  const version=useRef(0);
  const close=()=>{version.current++;setKind(null);setData(null);setError('');setLoading(false);};
  useEffect(()=>{version.current++;setKind(null);setData(null);setError('');setLoading(false);return ()=>{version.current++;};},[actorKey,record?.id]);
  const open=async(next)=>{
    if(!allowed||!record||!['unit','registration','responder','readiness'].includes(next))return;
    const seq=++version.current;
    setKind(next);setData(null);setError('');setLoading(true);
    try{
      const {record:current,station}=await readScopedUnit(record,stationId,actor);
      const organizationId=current.organization_id||station?.organization_id;
      if(!isValidUUID(organizationId))throw new Error('Scope not confirmed');
      let readiness=null,staffingConfirmed=false;
      if(next==='readiness'){
        readiness=await service.getDispatchReadiness(current.id,null);
        if(!isScopedReadiness(readiness,current,organizationId))throw new Error('Readiness not confirmed');
      }
      if(next==='responder'&&current.profile_id){
        const row=await service.getActiveStaffing(current.id,organizationId);
        staffingConfirmed=validStaffing(row,current,organizationId,current.profile_id);
      }
      if(seq===version.current)setData({record:current,readiness,staffingConfirmed});
    }catch{if(seq===version.current)setError('These details could not be checked. Return to your draft or try again.');}
    finally{if(seq===version.current)setLoading(false);}
  };
  return {kind,data,error,loading,open,close,retry:()=>open(kind)};
}
