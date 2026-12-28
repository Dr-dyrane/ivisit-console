import {supabase,demoPreviewEnabled} from '../../lib/supabase';
import {isValidUUID} from '../../lib/utils';
export const isExactPayoutReadiness=(receipt,actorId,organizationId,now=Date.now())=>{
 const time=Date.parse(receipt?.checkedAt);
 return receipt?.success===true&&receipt.ready===true&&receipt.mode==='live'&&receipt.actorId===actorId&&receipt.organizationId===organizationId&&Number.isFinite(time)&&time<=now+5000&&now-time<60_000;
};
export const getLivePayoutReadiness=async(actorId,organizationId)=>{
 if(demoPreviewEnabled||!isValidUUID(actorId)||!isValidUUID(organizationId))throw Error('Payout readiness unavailable');
 const {data:session,error:sessionError}=await supabase.auth.getUser();
 if(sessionError||session?.user?.id!==actorId)throw Error('Payout session unavailable');
 const {data,error}=await supabase.functions.invoke('create-payout',{body:{action:'readiness',organization_id:organizationId}});
 if(error||!isExactPayoutReadiness(data,actorId,organizationId))throw Error('Payout readiness unavailable');
 return data;
};
