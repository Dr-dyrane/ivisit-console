import { useLayoutEffect, useState } from 'react';
import { readMapDirectoryPage, readMapDirectoryRecord } from '../../../services/mapDirectoryReads';

export function useMapDirectoryRead({stage, search='', offset=0, id, actorId, scopeKey, enabled, retry=0}) {
  const key = enabled && actorId ? JSON.stringify([stage, search, offset, id, actorId, scopeKey, retry]) : null;
  const [settled,setSettled] = useState(null);
  useLayoutEffect(()=>{
    setSettled(null);
    if(!key)return;
    const controller=new AbortController();
    let current=true;
    const context={stage, actorId, signal:controller.signal, isCurrent:()=>current};
    const read=id?readMapDirectoryRecord({...context,id}):readMapDirectoryPage({...context,search,offset});
    read.then(data=>{if(current)setSettled({key,data});},()=>{if(current)setSettled({key,error:true});});
    return ()=>{current=false;controller.abort();};
  },[key,stage,actorId,id,search,offset]);
  return key ? settled?.key===key ? settled : {loading:true} : null;
}
