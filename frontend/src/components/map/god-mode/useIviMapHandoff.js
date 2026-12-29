import React,{useEffect,useState} from 'react';
import {useLocation} from 'react-router-dom';
import {isValidUUID} from '../../../lib/utils';

export function resolveIviMapRequest(controller,id) {
  if (!isValidUUID(id) || controller.privateLocationView || controller.isDriverMode)
    return {kind:'unavailable'};
  if (controller.loading || controller.isRefreshing) return {kind:'waiting'};
  if (controller.mapData?.sourceState?.emergencies?.ready !== true) return {kind:'unavailable'};
  const request=controller.mapData.emergencyRequests?.find(row=>row.id===id && row.service_type==='ambulance');
  // A history hint is never a query or an authorization grant.
  return request ? {kind:'select',request} : {kind:'unavailable'};
}
export function useIviMapHandoff(controller) {
  const {key,state}=useLocation();
  const id=state?.iviMapRequestId;
  const [result,setResult]=useState(null);
  useEffect(()=>{
    if (!id || result?.key === key) return;
    const target=resolveIviMapRequest(controller,id);
    if (target.kind==='waiting') return;
    if (target.kind==='select') controller.setSelectedMarker({type:'emergency',data:target.request});
    setResult({key,kind:target.kind});
  },[controller,id,key,result]);
  return id && result?.key===key && result.kind==='unavailable'
    ? 'That request isn’t available on this map. You can still browse.' : null;
}

export function IviMapHandoffNotice({controller}) {
  const notice=useIviMapHandoff(controller);
  return notice ? <div role="status" className="pointer-events-none absolute inset-x-16 top-16 z-[401] mx-auto max-w-fit rounded-pill chrome-glass px-4 py-2 text-center text-sm">{notice}</div> : null;
}
