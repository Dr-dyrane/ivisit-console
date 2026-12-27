import {useCallback} from 'react';
import {useLocation,useNavigate} from 'react-router-dom';

const RECORD_ROUTES=new Set(['/emergencies','/hospitals','/ambulances']);
const mapPath=path=>path==='/map'||path==='/map/';
export function createMapRecordState(location,destination,index) {
  if(!mapPath(location.pathname)||!RECORD_ROUTES.has(destination.split('?')[0]))return undefined;
  return {mapRecordReturn:{location:{pathname:location.pathname,search:location.search||'',hash:location.hash||'',key:location.key,state:null},destination,index:Number.isInteger(index)?index:null}};
}
export function getMapRecordReturn(location) {
  const origin=location.state?.mapRecordReturn;
  if(!origin||!mapPath(origin.location?.pathname)||!RECORD_ROUTES.has(location.pathname))return null;
  if(origin.destination!==location.pathname+location.search||!new URLSearchParams(location.search).get('id'))return null;
  return origin;
}
export function useMapRecordReturn() {
  const location=useLocation(),navigate=useNavigate();
  const origin=getMapRecordReturn(location);
  const close=useCallback(()=>{
    if(!origin)return false;
    if(Number.isInteger(origin.index)&&window.history.state?.idx===origin.index+1)navigate(-1);
    else navigate('/map',{replace:true});
    return true;
  },[navigate,origin]);
  return origin?close:undefined;
}
