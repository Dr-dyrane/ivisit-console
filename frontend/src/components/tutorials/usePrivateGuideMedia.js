import {useEffect,useState} from 'react';
import {downloadGuideAsset,readSupportGuideCatalog,supportGuidesEnabled} from '../../services/supportGuideMedia';
import {privateGuideGroup,isRoleGuide} from './guideSeries';

const scopeKey=scope=>JSON.stringify([scope?.actorId,scope?.organizationId,scope?.role]);
const remaining=row=>Date.parse(row?.expires_at)-Date.now();
export function usePrivateGuideCatalog(profile,enabled){
 const key=scopeKey({actorId:profile?.id,organizationId:profile?.organization_id,role:profile?.role});
 const [state,setState]=useState(null);
 const allowed=Boolean(enabled&&profile?.id&&profile?.organization_id&&['org_admin','dispatcher'].includes(profile?.role)&&profile?.is_active!==false&&!profile?.staff_departed_at&&supportGuidesEnabled());
 useEffect(()=>{
   if(!allowed)return;
   const [actorId,organizationId,role]=JSON.parse(key);
   const scope={actorId,organizationId,role};
   let active=true,timer;
   readSupportGuideCatalog(scope).then(rows=>{
     if(!active||!rows?.length)return;
     let media=rows.filter(row=>remaining(row)>0&&isRoleGuide(role,row.id)).map(row=>({id:row.id,group:privateGuideGroup(row.id),title:row.title,duration:Math.floor(row.duration_ms/60000)+':'+String(Math.floor(row.duration_ms/1000)%60).padStart(2,'0'),status:'Approved',privateGuide:{row,scope}}));
     const publish=()=>{
       if(!active)return;
       media=media.filter(item=>remaining(item.privateGuide.row)>0);
       setState(media.length?{key,media}:null);
       if(media.length)timer=setTimeout(publish,Math.min(...media.map(item=>remaining(item.privateGuide.row)),2147483647));
     };
     publish();
   }).catch(()=>{/* Optional help: retain the existing manual workflow. */});
   return()=>{active=false;clearTimeout(timer);setState(null);};
 },[key,allowed]);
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
