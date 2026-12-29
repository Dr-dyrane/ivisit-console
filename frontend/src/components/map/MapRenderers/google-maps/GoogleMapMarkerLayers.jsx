import React from 'react';
import { AdvancedMarker, AdvancedMarkerAnchorPoint } from '@vis.gl/react-google-maps';
import { GoogleMapsOverlayMarker } from './GoogleMapsOverlayMarker';
import {liveDispatchVehicleHtml} from '../replayVehicleArt';
import { markerLabel } from './presentation';
import { getMapMarkerHtml } from '../../MarkerIcons/createIcon';
import { markerGroupHtml } from '../../MarkerIcons/providerMarkerGroups';
import { getProviderMarkerHtml } from '../../MarkerIcons/providerMarker';
import { getStatusColor } from '../../god-mode/mapPresentation';

const getPosition = (item) => ({ lat: Number(item.lat), lng: Number(item.lng) });
const hasPosition = item => item?.lat != null && item?.lat !== '' && item?.lng != null && item?.lng !== ''
  && Number.isFinite(Number(item.lat)) && Math.abs(Number(item.lat)) <= 90
  && Number.isFinite(Number(item.lng)) && Math.abs(Number(item.lng)) <= 180;

// The same trusted service/state icon as the OpenStreetMap viewport. Raw entity
// text is never interpolated into the HTML; marker names remain accessible labels.
const markerHtml = (type, record, selected) => liveDispatchVehicleHtml(type==='ambulance'&&record?.liveDispatchVehicle) || getProviderMarkerHtml(type, record, selected) || getMapMarkerHtml(type, record, getStatusColor, selected);
const createNode = (type, record, selected, subdued=false) => {
  const node = document.createElement('div');
  if(subdued)node.className='provider-marker-receded';
  node.innerHTML = markerHtml(type, record, selected);
  return node;
};
const Glyph = ({ type, record, selected, subdued }) => <div className={subdued?'provider-marker-receded':undefined} aria-hidden="true" dangerouslySetInnerHTML={{__html:markerHtml(type,record,selected)}} />;

export function EmergencyMarkerLayer({canUseAdvancedMarkers,requests,selectedMarker,setSelectedMarker,isRelevant=()=>true}) {
  return requests.filter(hasPosition).map(request => canUseAdvancedMarkers ? (
    <AdvancedMarker key={`emergency-${request.id}`} title={markerLabel('emergency', request)} position={getPosition(request)}
      zIndex={80} anchorPoint={AdvancedMarkerAnchorPoint.CENTER} onClick={()=>setSelectedMarker({type:'emergency',data:request})}>
      <Glyph type="emergency" record={request} selected={selectedMarker?.type==='emergency'&&selectedMarker?.data?.id===request.id} subdued={!isRelevant('emergency',request)}/>
    </AdvancedMarker>
  ) : (
    <GoogleMapsOverlayMarker key={`emergency-${request.id}`} ariaLabel={markerLabel('emergency', request)} position={getPosition(request)}
      onClick={()=>setSelectedMarker({type:'emergency',data:request})} anchor="center" zIndex={80}
      renderNode={()=>createNode('emergency',request,selectedMarker?.type==='emergency'&&selectedMarker?.data?.id===request.id,!isRelevant('emergency',request))} renderKey={`${request.id}:${request.service_type}:${request.priority}:${request.status}:${selectedMarker?.type==='emergency'&&selectedMarker?.data?.id===request.id}:${isRelevant('emergency',request)}`}/>
  ));
}

export function AmbulanceMarkerLayer({ambulances,canUseAdvancedMarkers,selectedMarker,setSelectedMarker,isRelevant=()=>true}) {
  return ambulances.filter(hasPosition).map(ambulance => canUseAdvancedMarkers ? (
    <AdvancedMarker key={`ambulance-${ambulance.id}`} title={markerLabel('ambulance', ambulance)+(ambulance.liveDispatchVehicle?' · Live GPS':'')} position={getPosition(ambulance)}
      zIndex={ambulance.liveDispatchVehicle?500:200} anchorPoint={AdvancedMarkerAnchorPoint.CENTER} onClick={()=>setSelectedMarker({type:'ambulance',data:ambulance})}>
      <Glyph type="ambulance" record={ambulance} selected={selectedMarker?.type==='ambulance'&&selectedMarker?.data?.id===ambulance.id} subdued={!ambulance.liveDispatchVehicle&&!isRelevant('ambulance',ambulance)}/>
    </AdvancedMarker>
  ) : (
    <GoogleMapsOverlayMarker key={`ambulance-${ambulance.id}`} ariaLabel={markerLabel('ambulance', ambulance)+(ambulance.liveDispatchVehicle?' · Live GPS':'')} position={getPosition(ambulance)}
      onClick={()=>setSelectedMarker({type:'ambulance',data:ambulance})} animatePosition={!ambulance.liveDispatchVehicle} anchor="center" zIndex={ambulance.liveDispatchVehicle?500:200}
      renderNode={()=>createNode('ambulance',ambulance,selectedMarker?.type==='ambulance'&&selectedMarker?.data?.id===ambulance.id,!ambulance.liveDispatchVehicle&&!isRelevant('ambulance',ambulance))} renderKey={`${ambulance.id}:${Boolean(ambulance.liveDispatchVehicle)}:${ambulance.liveDispatchVehicle?.heading}:${ambulance.status}:${ambulance.heading ?? ambulance.bearing}:${selectedMarker?.type==='ambulance'&&selectedMarker?.data?.id===ambulance.id}:${isRelevant('ambulance',ambulance)}`}/>
  ));
}

export function HospitalMarkerLayer({canUseAdvancedMarkers,hospitals,selectedMarker,setSelectedMarker,isRelevant=()=>true}) {
  return hospitals.filter(hasPosition).map(hospital => canUseAdvancedMarkers ? (
    <AdvancedMarker key={`hospital-${hospital.id}`} title={markerLabel('hospital', hospital)} position={getPosition(hospital)}
      zIndex={selectedMarker?.type==='hospital'&&selectedMarker?.data?.id===hospital.id?300:1} anchorPoint={AdvancedMarkerAnchorPoint.CENTER} onClick={()=>setSelectedMarker({type:'hospital',data:hospital})}>
      <Glyph type="hospital" record={hospital} selected={selectedMarker?.type==='hospital'&&selectedMarker?.data?.id===hospital.id} subdued={!isRelevant('hospital',hospital)}/>
    </AdvancedMarker>
  ) : (
    <GoogleMapsOverlayMarker key={`hospital-${hospital.id}`} ariaLabel={markerLabel('hospital', hospital)} position={getPosition(hospital)}
      onClick={()=>setSelectedMarker({type:'hospital',data:hospital})} anchor="center" zIndex={selectedMarker?.type==='hospital'&&selectedMarker?.data?.id===hospital.id?300:1}
      renderNode={()=>createNode('hospital',hospital,selectedMarker?.type==='hospital'&&selectedMarker?.data?.id===hospital.id,!isRelevant('hospital',hospital))} renderKey={`${hospital.id}:${hospital.networkAttention}:${hospital.networkExact}:${selectedMarker?.type==='hospital'&&selectedMarker?.data?.id===hospital.id}:${isRelevant('hospital',hospital)}`}/>
  ));
}

export function UserLocationMarker({canUseAdvancedMarkers,userLocation}) {
  if(!userLocation)return null;
  return canUseAdvancedMarkers ? (
    <AdvancedMarker position={userLocation} zIndex={160} title={markerLabel('user')} anchorPoint={AdvancedMarkerAnchorPoint.CENTER}>
      <Glyph type="user"/>
    </AdvancedMarker>
  ) : (
    <GoogleMapsOverlayMarker position={userLocation} zIndex={160} anchor="center" ariaLabel={markerLabel('user')} renderNode={()=>createNode('user')} renderKey="user-location"/>
  );
}

export function ProviderGroupMarker({group,canUseAdvancedMarkers,selected,subdued,onClick}){
  const label=`${group.members.length} nearby points`,position={lat:group.lat,lng:group.lng},zIndex=selected?350:220;
  const html=markerGroupHtml(group.members.length,subdued);
  return canUseAdvancedMarkers?<AdvancedMarker title={label} position={position} zIndex={zIndex} anchorPoint={AdvancedMarkerAnchorPoint.CENTER} onClick={onClick}><div aria-hidden="true" dangerouslySetInnerHTML={{__html:html}}/></AdvancedMarker>
    :<GoogleMapsOverlayMarker ariaLabel={label} position={position} anchor="center" zIndex={zIndex} onClick={onClick} renderNode={()=>{const node=document.createElement('div');node.innerHTML=html;return node;}} renderKey={group.id+":"+subdued}/>;
}
