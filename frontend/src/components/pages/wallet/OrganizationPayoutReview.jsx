import React, { useState } from 'react';
import { ArrowUpRight, Check, Clock, Hash, Landmark, Wallet, X } from 'lucide-react';
import { MobileDetailSheet } from '../../mobile/MobileDetailSheet';
import { WorkflowHeading, WorkflowGroup, WorkflowRow, WorkflowInput, WorkflowPrimary } from '../../modals/hospital/HospitalWorkflowLayout';
import { createDemoPayoutReceipt, getDemoAvailableCents, parsePayoutCents, resolveDemoPayoutReceipt } from './payoutReviewModel';

export const PayoutReviewEntry = ({ onOpen, detail="Demo preview" }) => onOpen ? (
  <div className="px-3">
    <WorkflowGroup family="navigation" iconRows>
      <WorkflowRow icon={ArrowUpRight} label={detail==="Check withdrawal"?"Check withdrawal":"Withdraw"} detail={detail==="Check withdrawal"?undefined:detail} onClick={onOpen}/>
    </WorkflowGroup>
  </div>
) : null;

export const OrganizationPayoutReview = ({ open, onClose, organizationId, wallet, readState, formatCurrency }) => {
  const [stage,setStage]=useState('amount');
  const [amount,setAmount]=useState('');
  const [draft,setDraft]=useState(null);
  const [receipt,setReceipt]=useState(null);
  const available=getDemoAvailableCents(wallet,readState);
  const cents=parsePayoutCents(amount);
  const valid=available!==null && cents!==null && cents<=available;
  const format=c=>formatCurrency(c/100,'USD');
  const review=()=>{
    if(!valid)return;
    // Keep the same ID through back/continue and repeated confirmation.
    const id=draft?.amountCents===cents?draft.requestId:globalThis.crypto?.randomUUID?.();
    if(!id)return;
    setDraft({amountCents:cents,requestId:id});setStage('review');
  };
  const submit=()=>{
    if(!draft || !valid || draft.amountCents!==cents || receipt)return;
    const result=createDemoPayoutReceipt({...draft,organizationId});
    if(result){setReceipt(result);setStage('receipt');}
  };
  const startAgain=()=>{setAmount('');setDraft(null);setReceipt(null);setStage('amount');};
  const status=receipt?.status;
  const heading=stage==='amount'?'Withdraw':stage==='review'?'Review withdrawal':'Payout receipt';
  const workflow=<section className="space-y-3" data-demo-payout-stage={stage}>
    <WorkflowHeading title={heading} onBack={stage==='review'?()=>setStage('amount'):undefined}/>
    <p className="px-2 text-xs font-medium text-muted-foreground" role="note">Demo only · No money moves.</p>
    {stage==='amount'&&<>
      <WorkflowGroup iconRows family="metric">
        <WorkflowRow icon={Wallet} label="Sample balance" detail={available===null?'Unavailable':format(available)} valueOnRight summary/>
      </WorkflowGroup>
      <form className="space-y-3" onSubmit={e=>{e.preventDefault();review();}}>
        <WorkflowInput label="Amount (USD)" inputMode="decimal" autoComplete="off" focusOnEntry={open} value={amount} onChange={e=>setAmount(e.target.value)} placeholder="0.00"/>
        {amount && !valid && <p role="status" className="px-2 text-xs text-muted-foreground">{available===null?'Balance unavailable.':cents===null?'Enter a positive amount with up to two decimal places.':'Amount exceeds the sample balance.'}</p>}
        <WorkflowPrimary type="submit" disabled={!valid}>Continue</WorkflowPrimary>
      </form>
    </>}
    {stage==='review'&&<>
      <WorkflowGroup iconRows family="metric">
        <WorkflowRow icon={Wallet} label="Amount" detail={format(draft.amountCents)} valueOnRight summary/>
        <WorkflowRow icon={Landmark} label="Destination" detail="Sample payout account" summary/>
      </WorkflowGroup>
      <WorkflowPrimary disabled={!valid} onClick={submit}>Simulate withdrawal</WorkflowPrimary>
    </>}
    {stage==='receipt'&&receipt&&<>
      <div className="flex flex-col items-center gap-1 py-3 text-center" role="status">
        {status==='paid'?<Check className="h-8 w-8 text-emerald-600"/>:status==='failed'?<X className="h-8 w-8 text-muted-foreground"/>:<Clock className="h-8 w-8 text-muted-foreground"/>}
        <p className="text-3xl font-semibold tabular-nums">{formatCurrency(receipt.amount,'USD')}</p>
        <p className="text-sm font-medium">{status==='paid'?'Simulated paid':status==='failed'?'Simulated failed':'Simulated pending'}</p>
      </div>
      <WorkflowGroup family="metric" iconRows>
        <WorkflowRow icon={Hash} label="Demo request ID" copyValue={receipt.request_id}/>
      </WorkflowGroup>
      {status==='pending'?<WorkflowGroup family="navigation" iconRows>
        <WorkflowRow icon={Check} label="Simulate payout paid" onClick={()=>setReceipt(previous=>resolveDemoPayoutReceipt(previous,'paid'))}/>
        <WorkflowRow icon={X} label="Simulate payout failed" onClick={()=>setReceipt(previous=>resolveDemoPayoutReceipt(previous,'failed'))}/>
      </WorkflowGroup>:<WorkflowPrimary onClick={startAgain}>New demo withdrawal</WorkflowPrimary>}
    </>}
  </section>;
  return <MobileDetailSheet isOpen={open} onClose={onClose} title="Withdraw" workflowActive workflow={workflow} onWorkflowClose={onClose}/>;
};
