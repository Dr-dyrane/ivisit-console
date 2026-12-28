import {useEffect,useRef} from 'react';
import {createSupportTicket} from '../services/supportTicketsService';
import {canSubmitSupportRequest,supportPrincipalKey,supportSubmissionActor,supportSubmissionError} from '../services/support-tickets/submission';
import {applyOptimisticUpsert,useSupportTicketsMutations} from './useSupportTicketsMutations';

export function useSupportTicketSubmission({profile,filter,onConvergenceError}) {
  const key=supportPrincipalKey(profile);
  const current=useRef(key);
  const alive=useRef(false);
  const lock=useRef(false);
  current.current=key;
  useEffect(()=>{alive.current=true;return()=>{alive.current=false;};},[]);
  const isCurrent=()=>alive.current&&current.current===key;
  const mutation=useSupportTicketsMutations({
    mutationFn:draft=> {
      if(!isCurrent()||!canSubmitSupportRequest(profile))throw supportSubmissionError('SUPPORT_NOT_SENT');
      return createSupportTicket(draft,{actor:supportSubmissionActor(profile),isCurrent});
    },
    filter,
    applyCommitted:filter?applyOptimisticUpsert:undefined,
    onConvergenceError,isCurrent,gcTime:0,
  });
  const mutateAsync=async draft=>{
    if(lock.current)throw supportSubmissionError('SUPPORT_NOT_SENT');
    lock.current=true;
    try{return await mutation.mutateAsync(draft);}
    finally {lock.current=false;mutation.reset();}
  };
  return {...mutation,mutateAsync};
}
