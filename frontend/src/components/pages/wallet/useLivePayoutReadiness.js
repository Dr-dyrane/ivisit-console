import {useEffect,useState} from 'react';
import {getLivePayoutReadiness,isExactPayoutReadiness} from '../../../services/wallet/payoutReadiness';
import {isValidUUID} from '../../../lib/utils';
export const useLivePayoutReadiness=({demo,admin,orgAdmin,actorId,organizationId,profile})=>{
 const eligible=demo===false&&admin===false&&orgAdmin===true&&profile?.id===actorId&&profile?.role==='org_admin'&&profile?.organization_id===organizationId&&isValidUUID(actorId)&&isValidUUID(organizationId);
 const [receipt,setReceipt]=useState(null);
 useEffect(()=>{
   let active=true,sequence=0;
   const refresh=async()=>{const seq=++sequence;if(!eligible)return;try{const result=await getLivePayoutReadiness(actorId,organizationId);if(active&&seq===sequence)setReceipt(result);}catch{if(active&&seq===sequence)setReceipt(null);}};
   setReceipt(null);refresh();
   if(!eligible)return ()=>{active=false;};
   const timer=setInterval(refresh,45_000);
   window.addEventListener('focus',refresh);
   return ()=>{active=false;clearInterval(timer);window.removeEventListener('focus',refresh);};
 },[eligible,actorId,organizationId]);
 return eligible&&isExactPayoutReadiness(receipt,actorId,organizationId)?receipt:null;
};
