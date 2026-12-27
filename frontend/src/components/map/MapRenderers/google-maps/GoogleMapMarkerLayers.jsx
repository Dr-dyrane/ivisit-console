import React from 'react';
import { AdvancedMarker, AdvancedMarkerAnchorPoint } from '@vis.gl/react-google-maps';
import { GoogleMapsOverlayMarker } from './GoogleMapsOverlayMarker';
import { markerLabel } from './presentation';
import { getMapMarkerHtml } from '../../MarkerIcons/createIcon';
import { getProviderMarkerHtml } from '../../MarkerIcons/providerMarker';
import { getStatusColor } from '../../god-mode/mapPresentation';

const getPosition = (item) => ({ lat: Number(item.lat), lng: Number(item.lng) });
const hasPosition = item => item?.lat != null && item?.lat !== '' && item?.lng != null && item?.lng !== ''
  && Number.isFinite(Number(item.lat)) && Math.abs(Number(item.lat)) <= 90
  && Number.isFinite(Number(item.lng)) && Math.abs(Number(item.lng)) <= 180;

// The same trusted service/state icon as the OpenStreetMap viewport. Raw entity
// text is never interpolated into the HTML; marker names remain accessible labels.
const markerHtml = (type, record, selected) => getProviderMarkerHtml(type, record, selected) || getMapMarkerHtml(type, record, getStatusColor, selected);
const createNode = (type, record, selected) => {
  const node = document.createElement('div');
  node.innerHTML = markerHtml(type, record, selected);
  return node;
};
const Glyph = ({ type, record, selected }) => <div aria-hidden="true" dangerouslySetInnerHTML={{__html:markerHtml(type,record,selected)}} />;

export function EmergencyMarkerLayer({canUseAdvancedMarkers,requests,selectedMarker,setSelectedMarker}) {
  return requests.filter(hasPosition).map(request => canUseAdvancedMarkers ? (
    <AdvancedMarker key={`emergency-${request.id}`} title={markerLabel('emergency', request)} position={getPosition(request)}
      zIndex={80} anchorPoint={AdvancedMarkerAnchorPoint.CENTER} onClick={()=>setSelectedMarker({type:'emergency',data:request})}>
      <Glyph type="emergency" record={request} selected={selectedMarker?.type==='emergency'&&selectedMarker?.data?.id===request.id}/>
    </AdvancedMarker>
  ) : (
    <GoogleMapsOverlayMarker key={`emergency-${request.id}`} ariaLabel={markerLabel('emergency', request)} position={getPosition(request)}
      onClick={()=>setSelectedMarker({type:'emergency',data:request})} anchor="center" zIndex={80}
      renderNode={()=>createNode('emergency',request,selectedMarker?.type==='emergency'&&selectedMarker?.data?.id===request.id)} renderKey={`${request.id}:${request.service_type}:${request.priority}:${request.status}:${selectedMarker?.type==='emergency'&&selectedMarker?.data?.id===request.id}`}/>
  ));
}

export function AmbulanceMarkerLayer({ambulances,canUseAdvancedMarkers,selectedMarker,setSelectedMarker}) {
  return ambulances.filter(hasPosition).map(ambulance => canUseAdvancedMarkers ? (
    <AdvancedMarker key={`ambulance-${ambulance.id}`} title={markerLabel('ambulance', ambulance)} position={getPosition(ambulance)}
      zIndex={200} anchorPoint={AdvancedMarkerAnchorPoint.CENTER} onClick={()=>setSelectedMarker({type:'ambulance',data:ambulance})}>
      <Glyph type="ambulance" record={ambulance} selected={selectedMarker?.type==='ambulance'&&selectedMarker?.data?.id===ambulance.id}/>
    </AdvancedMarker>
  ) : (
    <GoogleMapsOverlayMarker key={`ambulance-${ambulance.id}`} ariaLabel={markerLabel('ambulance', ambulance)} position={getPosition(ambulance)}
      onClick={()=>setSelectedMarker({type:'ambulance',data:ambulance})} animatePosition anchor="center" zIndex={200}
      renderNode={()=>createNode('ambulance',ambulance,selectedMarker?.type==='ambulance'&&selectedMarker?.data?.id===ambulance.id)} renderKey={`${ambulance.id}:${ambulance.status}:${ambulance.heading ?? ambulance.bearing}:${selectedMarker?.type==='ambulance'&&selectedMarker?.data?.id===ambulance.id}`}/>
  ));
}

export function HospitalMarkerLayer({canUseAdvancedMarkers,hospitals,selectedMarker,setSelectedMarker}) {
  return hospitals.filter(hasPosition).map(hospital => canUseAdvancedMarkers ? (
    <AdvancedMarker key={`hospital-${hospital.id}`} title={markerLabel('hospital', hospital)} position={getPosition(hospital)}
      zIndex={selectedMarker?.type==='hospital'&&selectedMarker?.data?.id===hospital.id?300:1} anchorPoint={AdvancedMarkerAnchorPoint.CENTER} onClick={()=>setSelectedMarker({type:'hospital',data:hospital})}>
      <Glyph type="hospital" record={hospital} selected={selectedMarker?.type==='hospital'&&selectedMarker?.data?.id===hospital.id}/>
    </AdvancedMarker>
  ) : (
    <GoogleMapsOverlayMarker key={`hospital-${hospital.id}`} ariaLabel={markerLabel('hospital', hospital)} position={getPosition(hospital)}
      onClick={()=>setSelectedMarker({type:'hospital',data:hospital})} anchor="center" zIndex={selectedMarker?.type==='hospital'&&selectedMarker?.data?.id===hospital.id?300:1}
      renderNode={()=>createNode('hospital',hospital,selectedMarker?.type==='hospital'&&selectedMarker?.data?.id===hospital.id)} renderKey={`${hospital.id}:${hospital.networkAttention}:${hospital.networkExact}:${selectedMarker?.type==='hospital'&&selectedMarker?.data?.id===hospital.id}`}/>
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
