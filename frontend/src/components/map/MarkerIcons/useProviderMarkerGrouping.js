import {useCallback,useState} from 'react';
import {distanceKm} from '../mapViewModel';
import {visibleProviderMarkers,groupProviderMarkers} from './providerMarkerGroups';
export function useProviderMarkerGrouping({requests,ambulances,hospitals,showLayers,replay}){
  const [zoom,setZoom]=useState(12),[groupIds,setGroupIds]=useState(null);
  const closeGroup=useCallback(()=>setGroupIds(null),[]);
  const visible=visibleProviderMarkers({requests,ambulances,hospitals,showLayers});
  const vehicle=replay&&!replay.preview?visible.find(point=>point.type==='ambulance'&&point.data.id===replay.unitId):null;
  const groups=groupProviderMarkers(visible.filter(point=>point!==vehicle),zoom);
  const arrivalGroup=vehicle&&replay.arrived?groups.find(group=>group.members.some(point=>
    point.type==='hospital'&&point.data.id===replay.facilityId&&distanceKm(vehicle,point)<=.020
  )):null;
  const singles=groups.filter(group=>group.members.length===1).map(group=>group.members[0]);
  const onIdle=event=>{const next=event.map.getZoom();if(Number.isFinite(next)&&next!==zoom){setZoom(next);}};
  return {visible,groupIds,groups,singles,setGroupIds,closeGroup,onIdle,vehicle,arrivalGroup};
}
