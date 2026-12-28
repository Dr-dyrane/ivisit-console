import React,{useState} from 'react';
import {OrganizationPayoutReview} from './OrganizationPayoutReview';
import {canReviewOrganizationPayout} from './payoutReviewModel';
import {LiveOrganizationPayoutReview,readPayoutDraft} from './LiveOrganizationPayoutReview';
import {useLivePayoutReadiness} from './useLivePayoutReadiness';
import {isValidUUID} from '../../../lib/utils';
export function usePayoutReview({demo,admin,orgAdmin,user,profile}){
 const [open,setOpen]=useState(false),actorId=user.id,organizationId=profile?.organization_id;
 const demoReview=canReviewOrganizationPayout({demo,admin,orgAdmin,actorId,organizationId});
 const readiness=useLivePayoutReadiness({demo,admin,orgAdmin,actorId,organizationId,profile});
 const liveScope=demo===false&&!admin&&orgAdmin&&profile?.id===actorId&&profile?.role==='org_admin'&&isValidUUID(actorId)&&isValidUUID(organizationId);
 let recovering=false;
 if(liveScope){try{recovering=!!readPayoutDraft(actorId,organizationId);}catch{/* Storage failure does not enable recovery. */}}
 const onOpenPayout=demoReview||readiness||recovering?()=>setOpen(true):undefined;
 return {open,onClose:()=>setOpen(false),demoReview,readiness,liveScope,actorId,organizationId,onOpenPayout,payoutEntryLabel:demoReview?'Demo preview':readiness?'Connected account':recovering?'Check withdrawal':undefined};
}
export function PayoutReviewDialogs({payout,controller}){
 const {open,onClose,demoReview,readiness,liveScope,actorId,organizationId}=payout;
 const common={open,onClose,organizationId,wallet:controller.wallet,readState:controller.readState,formatCurrency:controller.formatCurrency};
 return <>{demoReview&&<OrganizationPayoutReview {...common}/>}
 {liveScope&&<LiveOrganizationPayoutReview {...common} actorId={actorId} readiness={readiness} onReceipt={controller.fetchData}/>}</>;
}
