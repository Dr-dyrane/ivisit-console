import React,{useEffect,useState} from 'react';
import {Bell} from 'lucide-react';
import {SettingsActionRow} from './MobileSettingsPrimitives';
import {webPushConfigured,pushScope,reconcileConsolePush,enableConsolePush,revokeConsolePush} from '../../../services/consoleWebPush';
export function ConsoleWebPushRow({profile}){
  const scope=pushScope(profile);
  const [state,setState]=useState('checking'),[pending,setPending]=useState(false);
  useEffect(()=>{
    if(!scope||!webPushConfigured)return;
    let active=true;
    const sync=async()=>{const next=await reconcileConsolePush(scope);if(active)setState(next)};
    void sync();window.addEventListener('focus',sync);
    return()=>{active=false;window.removeEventListener('focus',sync)};
  },[scope]);
  if(!webPushConfigured||!scope)return null;
  const detail={
    on:undefined,
    off:undefined,
    denied:'Allow notifications in browser settings.',
    unsupported:'This browser does not support notifications.',
    error:'Unable to verify. Try again.',
    checking:'Checking this browser.',
    unavailable:'Not available on this browser.'
  }[state];
  async function toggle(){
    setPending(true);
    try{
      if(state==='on'){await revokeConsolePush();setState('off')}
      else if(state==='error'){const next=await reconcileConsolePush(scope);setState(next)}
      else setState(await enableConsolePush(scope));
    }catch{setState('error')}finally{setPending(false)}
  }
  return <SettingsActionRow icon={Bell} title="Browser notifications" detail={detail} value={state==='on'?'On':state==='off'?'Off':undefined}
    onClick={toggle} pending={pending||state==='checking'} disabled={['unsupported','denied','unavailable'].includes(state)} disclosure={false}/>;
}
