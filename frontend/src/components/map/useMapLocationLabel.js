import {useReverseGeocode} from '../../hooks/useReverseGeocode';

// PX's map chrome reads resolvedPlace.primaryText: street/name first, then
// a known locality. Keep the generic fallback honest, not an invented address.
export function abbreviatedMapAddress(address){
  if(typeof address!=='string')return null;
  return address.split(',').find(part=>part.trim())?.trim()||null;
}
const availablePoint=(point,status)=>status==='available'&&Number.isFinite(point?.lat)&&Number.isFinite(point?.lng)&&Math.abs(point.lat)<=90&&Math.abs(point.lng)<=180;
export function useMapLocationLabel({demo,operatorLocation,operatorStatus,manualPin,enabled=true}){
  const hasManual=Boolean(manualPin?.point);
  // Controller exposes only one-shot, permission-authorized operator GPS, not
  // camera/subject location. No provider request from Demo, private demo view,
  // manual pins, idle/denied/loading GPS, or repeated chip reveals.
  const coordinates=enabled&&!demo&&!hasManual&&availablePoint(operatorLocation,operatorStatus)?operatorLocation:null;
  const {place,status}=useReverseGeocode(coordinates);
  if(hasManual)return abbreviatedMapAddress(manualPin.address)||'Pinned location';
  if(demo)return 'Demo area';
  if(operatorStatus==='locating'||coordinates&&status==='loading')return 'Finding location…';
  if(operatorStatus==='denied')return 'Location access denied';
  if(!coordinates)return 'Set location';
  return abbreviatedMapAddress(place?.primaryText||place?.shortLabel||place?.formattedAddress)||'Current location';
}
