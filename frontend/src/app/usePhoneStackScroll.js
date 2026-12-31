import {useLayoutEffect,useRef} from 'react';
import {useNavigationType} from 'react-router-dom';

// Session-local phone stack scroll. Route-key identity prevents one detail or
// filter view's offset from replacing another. No persistent history or data.
export const resolvePhoneScrollOffset = (type,location,history,roots,retainRoot) => type==='POP' ? history.get(location.key)||0 : retainRoot ? roots.get(location.pathname)||0 : 0;

export function usePhoneStackScroll(enabled,location,principalKey,retainRoot=false){
 const history=useRef(new Map());
 const roots=useRef(new Map());
 const scope=useRef(principalKey);
 const port=useRef(null);
 const type=useNavigationType();
 useLayoutEffect(()=>{
   if(scope.current!==principalKey){scope.current=principalKey;history.current.clear();roots.current.clear();}
   const element=port.current;
   if(!enabled||!element)return;
   const saved=resolvePhoneScrollOffset(type,location,history.current,roots.current,retainRoot);
   let restoring=saved>0;
   const save=()=>{
     if(restoring)return;
     history.current.set(location.key,element.scrollTop);
     if(retainRoot)roots.current.set(location.pathname,element.scrollTop);
     if(history.current.size>24)history.current.delete(history.current.keys().next().value);
   };
   const apply=()=>{
     element.scrollTo({top:saved,behavior:'instant'});
     if(element.scrollTop>=saved-1)restoring=false;
   };
   apply();
   element.addEventListener('scroll',save,{passive:true});
   // Lists may render after navigation; retry only while the desired offset
   // is beyond current content, stop on user interaction or after one second.
   const content=element.firstElementChild;
   const observer=restoring&&content&&typeof ResizeObserver!=='undefined'?new ResizeObserver(()=>{if(restoring)apply();}):null;
   observer?.observe(content);
   const stop=()=>{restoring=false;observer?.disconnect();save();};
   element.addEventListener('pointerdown',stop,{passive:true});
   element.addEventListener('wheel',stop,{passive:true});
   const timer=setTimeout(stop,1000);
   return ()=>{
     clearTimeout(timer);observer?.disconnect();
     element.removeEventListener('pointerdown',stop);
     element.removeEventListener('wheel',stop);
     element.removeEventListener('scroll',save);
   };
 },[enabled,location.key,location.pathname,principalKey,type,retainRoot]);
 return port;
}
