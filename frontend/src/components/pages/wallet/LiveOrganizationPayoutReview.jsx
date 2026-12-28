import React,{useEffect,useRef,useState} from 'react';
import {Wallet,Landmark,Clock,Hash,Check,X} from 'lucide-react';
import {MobileDetailSheet} from '../../mobile/MobileDetailSheet';
import {WorkflowHeading,WorkflowGroup,WorkflowRow,WorkflowInput,WorkflowPrimary,WorkflowBack} from '../../modals/hospital/HospitalWorkflowLayout';
import {getLivePayoutReadiness,isExactPayoutReadiness} from '../../../services/wallet/payoutReadiness';
import {withdrawFunds,getOrganizationPayoutReceipt} from '../../../services/walletService';
import {parsePayoutCents,getDemoAvailableCents} from './payoutReviewModel';
import {isValidUUID} from '../../../lib/utils';
export const draftKey=(actorId,organizationId)=>'ivisit:payout:pending:'+actorId+':'+organizationId;
export const validDraft=(value,actorId,organizationId)=>value?.actorId===actorId&&value.organizationId===organizationId&&isValidUUID(value.requestId)&&Number.isSafeInteger(value.amountCents)&&value.amountCents>0&&value.amountCents<=99_999_999;
export function readPayoutDraft(actorId,organizationId){
 const raw=localStorage.getItem(draftKey(actorId,organizationId));if(!raw)return null;
 const draft=JSON.parse(raw);if(!validDraft(draft,actorId,organizationId))throw Error('Saved withdrawal cannot be restored');return draft;
}
export const exactPayoutReceipt=(receipt,draft)=>receipt?.success===true&&receipt.request_id===draft.requestId&&parsePayoutCents(receipt.amount)===draft.amountCents&&receipt.currency?.toUpperCase()==='USD'&&['pending','paid','failed','canceled'].includes(receipt.status);
export function LiveOrganizationPayoutReview({open,onClose,actorId,organizationId,wallet,readState,formatCurrency,onReceipt,readiness}){
 const [stage,setStage]=useState('amount'),[amount,setAmount]=useState(''),[draft,setDraft]=useState(null),[receipt,setReceipt]=useState(null),[busy,setBusy]=useState(false),[error,setError]=useState(''),[storageReady,setStorageReady]=useState(false);
 const flight=useRef(false);
 const format=c=>formatCurrency(c/100,'USD'),available=getDemoAvailableCents(wallet,readState),cents=parsePayoutCents(amount);
 const valid=available!==null&&cents!==null&&cents<=available&&cents<=99_999_999;
 const allowed=isExactPayoutReadiness(readiness,actorId,organizationId);
 useEffect(()=>{try{const existing=readPayoutDraft(actorId,organizationId);if(existing){setDraft(existing);setStage('recover');}setStorageReady(true);}catch{setError('Saved withdrawal could not be restored. Contact support.');}},[actorId,organizationId]);
 const run=async(mode)=>{
  if(flight.current||!storageReady||!draft)return;
  flight.current=true;setBusy(true);setError('');
  const perform=async()=>{
   const persisted=readPayoutDraft(actorId,organizationId);
   if(persisted&&persisted.requestId!==draft.requestId){setDraft(persisted);setStage('recover');throw Error('Another withdrawal awaits reconciliation');}
   if(mode==='submit'){
    if(!allowed||(!persisted&&!valid))throw Error('Withdrawal unavailable');
    await getLivePayoutReadiness(actorId,organizationId);
    // Durable request identity precedes any mutation. Repeated or uncertain submit retains it.
    localStorage.setItem(draftKey(actorId,organizationId),JSON.stringify(draft));
    setStage('recover');
    await withdrawFunds(draft.amountCents/100,'Organization withdrawal',organizationId,draft.requestId,actorId);
   }
   const result=await getOrganizationPayoutReceipt(organizationId,draft.requestId,actorId);
   if(!exactPayoutReceipt(result,draft))throw Error('Payout receipt could not be verified');
   setReceipt(result);setStage('receipt');onReceipt?.();
  };
  try{
    // Serialize same-origin tabs where Web Locks is available; backend independently locks the wallet.
    if(navigator.locks?.request)await navigator.locks.request(draftKey(actorId,organizationId),perform);else await perform();
  }catch{setError('Withdrawal could not be confirmed. Check its status before requesting another.');}
  finally{flight.current=false;setBusy(false);}
 };
 const review=()=>{if(!valid||!allowed||!storageReady)return;const requestId=draft?.amountCents===cents?draft.requestId:crypto.randomUUID();setDraft({actorId,organizationId,amountCents:cents,requestId});setStage('review');};
 const clear=()=>{if(!receipt||receipt.status==='pending')return;try{const saved=readPayoutDraft(actorId,organizationId);if(saved?.requestId===draft.requestId)localStorage.removeItem(draftKey(actorId,organizationId));setDraft(null);setReceipt(null);setAmount('');setStage('amount');}catch{setError('Receipt could not be cleared. Contact support.');}};
 const close=()=>{if(!flight.current)onClose();};
 const content=<section className="space-y-3" data-live-payout-stage={stage}>
  <WorkflowHeading title={stage==='amount'?'Withdraw':stage==='review'?'Review withdrawal':stage==='recover'?'Check withdrawal':'Payout receipt'} onBack={stage==='review'&&!busy?()=>setStage('amount'):undefined}/>
  {stage==='amount'&&<><WorkflowGroup iconRows family="metric"><WorkflowRow icon={Wallet} label="Available balance" detail={available===null?'Unavailable':format(available)} valueOnRight summary/></WorkflowGroup><form className="space-y-3" onSubmit={e=>{e.preventDefault();review();}}><WorkflowInput label="Amount (USD)" inputMode="decimal" autoComplete="off" focusOnEntry={open} value={amount} onChange={e=>setAmount(e.target.value)} placeholder="0.00"/><WorkflowPrimary type="submit" disabled={!valid||!allowed||!storageReady}>Continue</WorkflowPrimary></form></>}
  {stage==='review'&&draft&&<><WorkflowGroup iconRows family="metric"><WorkflowRow icon={Wallet} label="Amount" detail={format(draft.amountCents)} valueOnRight summary/><WorkflowRow icon={Landmark} label="Destination" detail="Connected payout account" summary/></WorkflowGroup><p className="text-xs text-muted-foreground">Confirming requests a real bank payout. Bank completion is confirmed separately.</p><WorkflowPrimary disabled={!valid||!allowed||busy} onClick={()=>run('submit')}>{busy?'Checking.':'Confirm withdrawal'}</WorkflowPrimary></>}
  {stage==='recover'&&draft&&<><WorkflowGroup iconRows family="metric"><WorkflowRow icon={Wallet} label="Amount" detail={format(draft.amountCents)} valueOnRight/><WorkflowRow icon={Hash} label="Request ID" copyValue={draft.requestId}/></WorkflowGroup><WorkflowPrimary disabled={busy} onClick={()=>run('read')}>Check status</WorkflowPrimary><WorkflowBack disabled={busy||!allowed} onClick={()=>run('submit')}>Retry same withdrawal</WorkflowBack></>}
  {stage==='receipt'&&receipt&&<><div className="flex flex-col items-center gap-1 py-3 text-center" role="status">{receipt.status==='paid'?<Check className="h-8 w-8 text-emerald-600"/>:receipt.status==='pending'?<Clock className="h-8 w-8 text-muted-foreground"/>:<X className="h-8 w-8 text-muted-foreground"/>}<p className="text-3xl font-semibold tabular-nums">{format(draft.amountCents)}</p><p className="text-sm font-medium">{receipt.status==='paid'?'Paid':receipt.status==='pending'?'Pending':receipt.status}</p></div><WorkflowGroup iconRows family="metric"><WorkflowRow icon={Hash} label="Request ID" copyValue={draft.requestId}/>{receipt.payout_id&&<WorkflowRow icon={Hash} label="Payout ID" copyValue={receipt.payout_id}/>}</WorkflowGroup>{receipt.status==='pending'?<WorkflowPrimary disabled={busy} onClick={()=>run('read')}>Refresh status</WorkflowPrimary>:<WorkflowPrimary onClick={clear}>Done</WorkflowPrimary>}</>}
  {error&&<p role="alert" className="text-sm text-destructive">{error}</p>}
 </section>;
 return <MobileDetailSheet isOpen={open} onClose={close} title="Withdraw" workflowActive workflow={content} onWorkflowClose={close} workflowCloseDisabled={busy}/>;
}

