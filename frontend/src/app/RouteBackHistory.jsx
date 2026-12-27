import React,{createContext,useContext,useLayoutEffect,useState} from 'react';
import {useLocation,useNavigationType} from 'react-router-dom';

const BackHistoryContext=createContext(null);
export function advanceBackHistory(history,entry,type) {
  if(history.entries[history.index]?.key===entry.key)return history;
  if(type==='POP'){
    const index=history.entries.findIndex(item=>item.key===entry.key);
    return index>=0?{...history,index}:{entries:[entry],index:0};
  }
  if(type==='REPLACE'&&history.index>=0){
    return {...history,entries:history.entries.map((old,index)=>index===history.index?entry:old)};
  }
  const entries=[...history.entries.slice(0,history.index+1),entry].slice(-24);
  return {entries,index:entries.length-1};
}
export function RouteBackHistoryProvider({children}){
  const location=useLocation(),type=useNavigationType();
  const [history,setHistory]=useState({entries:[],index:-1});
  const next=advanceBackHistory(history,{key:location.key,path:location.pathname},type);
  useLayoutEffect(()=>{if(next!==history)setHistory(next);},[next,history]);
  return <BackHistoryContext.Provider value={next.entries[next.index-1]?.path||null}>{children}</BackHistoryContext.Provider>;
}
export const useRouteBackHistory=()=>useContext(BackHistoryContext);
