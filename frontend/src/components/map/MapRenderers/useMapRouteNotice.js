import {useEffect,useRef} from 'react';
import {toast} from 'sonner';

// Geometry remains dotted when unverified. A transient notice explains the
// limitation once per state, rather than covering the map on every GPS update.
export function useMapRouteNotice(message,onRetry){
  const last=useRef(null),retry=useRef(onRetry);
  retry.current=onRetry;
  useEffect(()=>{
    if(!message||last.current===message)return;
    const timer=setTimeout(()=>{
      last.current=message;
      toast.info(message,{id:'map-route-notice',className:'map-route-notice',duration:3500,
        // A short status message must not trap the back button on mobile Safari.
        style:{pointerEvents:'none'},actionButtonStyle:{pointerEvents:'auto'},
        ...(retry.current?{action:{label:'Retry Google',onClick:()=>retry.current?.()}}:{})});
    },500);
    return()=>clearTimeout(timer);
  },[message]);
}
