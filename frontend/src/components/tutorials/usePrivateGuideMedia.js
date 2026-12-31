import {useEffect,useState} from 'react';
import {downloadGuideAsset,readSupportGuideCatalog,supportGuidesEnabled} from '../../services/supportGuideMedia';
import {privateGuideGroup,isPrivateGuideAudience,isRoleGuide} from './guideSeries';

const scopeKey=scope=>JSON.stringify([scope?.actorId,scope?.organizationId,scope?.role,scope?.providerType]);
const remaining=row=>Date.parse(row?.expires_at)-Date.now();
const DRIVER_GUIDE_RECHECK_MS=10000;
export function usePrivateGuideCatalog(profile,enabled,guideOpen=false){
 const key=scopeKey({actorId:profile?.id,organizationId:profile?.organization_id,role:profile?.role,providerType:profile?.role==='provider'?profile?.provider_type:undefined});
 const [state,setState]=useState(null);
 const monitorDriver=profile?.role==='provider'&&profile?.provider_type==='driver';
 const monitorWhileOpen=monitorDriver&&guideOpen;
 const allowed=Boolean(enabled&&profile?.id&&profile?.organization_id&&isPrivateGuideAudience(profile?.role,profile?.provider_type)&&profile?.is_active!==false&&!profile?.staff_departed_at&&supportGuidesEnabled());
 useEffect(()=>{setState(null);},[key,allowed]);
 useEffect(()=>{
   if(!allowed)return;
   const [actorId,organizationId,role,providerType]=JSON.parse(key);
   const scope={actorId,organizationId,role,...(role==='provider'?{providerType}:{})};
   let active=true,timer,interval,inFlight=false;
   const verify=()=>{
     if(!active||inFlight)return;
     inFlight=true;
     readSupportGuideCatalog(scope).then(rows=>{
       if(!active)return;
       clearTimeout(timer);
       let media=(rows||[]).filter(row=>remaining(row)>0&&isRoleGuide(role,row.id,providerType)).map(row=>({id:row.id,group:privateGuideGroup(row.id),title:row.title,duration:Math.floor(row.duration_ms/60000)+':'+String(Math.floor(row.duration_ms/1000)%60).padStart(2,'0'),status:'Approved',privateGuide:{row,scope}}));
       const publish=()=>{
         if(!active)return;
         media=media.filter(item=>remaining(item.privateGuide.row)>0);
         setState(media.length?{key,media}:null);
         if(media.length)timer=setTimeout(publish,Math.min(...media.map(item=>remaining(item.privateGuide.row)),2147483647));
       };
       publish();
     }).catch(()=>{
       if(active){clearTimeout(timer);setState(null);}
     }).finally(()=>{inFlight=false;});
   };
   const verifyVisible=()=>{if(document.visibilityState!=='hidden')verify();};
   verify();
   if(monitorDriver){
     window.addEventListener('focus',verifyVisible);
     document.addEventListener('visibilitychange',verifyVisible);
     if(monitorWhileOpen)interval=setInterval(verifyVisible,DRIVER_GUIDE_RECHECK_MS);
   }
   return()=>{
     active=false;clearTimeout(timer);clearInterval(interval);
     if(monitorDriver){
       window.removeEventListener('focus',verifyVisible);
       document.removeEventListener('visibilitychange',verifyVisible);
     }
   };
 },[key,allowed,monitorDriver,monitorWhileOpen]);
 return allowed&&state?.key===key?state.media:null;
}

// Component-owned object URLs, never persisted or handed to React Query.
// If Back, close, expiry or a scope change invalidates a download, late bytes
// are discarded without creating an object URL. Each mounted consumer owns
// every URL it creates and revokes it on cleanup or expiry.
export function usePrivateGuideAssets(privateGuide,kinds,enabled=true){
 const key=privateGuide?scopeKey(privateGuide.scope)+':'+privateGuide.row.id+':'+privateGuide.row.version+':'+privateGuide.row.video_sha256+':'+privateGuide.row.expires_at+':'+kinds.join(','):null;
 const [state,setState]=useState(null);
 const allowed=Boolean(enabled&&key&&remaining(privateGuide?.row)>0);
 useEffect(()=>{
   if(!allowed)return;
   let active=true,timer;
   const urls={};
   const revoke=()=>{Object.values(urls).forEach(url=>URL.revokeObjectURL(url));Object.keys(urls).forEach(kind=>delete urls[kind]);};
   const load=async()=>{
     try{
       const blobs=await Promise.all(kinds.map(kind=>downloadGuideAsset(privateGuide.scope,privateGuide.row,kind)));
       if(!active||remaining(privateGuide.row)<=0)return;
       kinds.forEach((kind,i)=>{urls[kind]=URL.createObjectURL(blobs[i]);});
       if(active)setState({key,urls:{...urls}});
     }catch{
       revoke();if(active)setState({key,error:true});
     }
   };
   timer=setTimeout(()=>{active=false;revoke();setState({key,error:true});},Math.min(remaining(privateGuide.row),2147483647));
   load();
   return()=>{active=false;clearTimeout(timer);revoke();setState(null);};
 // key fingerprints exact actor/version/expiry/assets.
 // eslint-disable-next-line react-hooks/exhaustive-deps
 },[allowed,key]);
 return allowed&&state?.key===key?state:{loading:allowed,error:!allowed};
}
