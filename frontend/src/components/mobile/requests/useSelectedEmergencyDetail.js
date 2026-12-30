import { useEffect, useMemo, useRef, useState } from 'react';
import { canonicalizeEmergencyStatus } from '../../../utils/emergencyStatus';
import { useFeedback } from '../../../hooks/useFeedback';
import { useEmergencyRequestQuery } from '../../../hooks/useEmergencyQuery';
import { useReadableLocation } from '../../../hooks/useReadableLocation';
import { fetchRequestVisitIdentity } from '../../../utils/visitContextUtils';
import { buildEmergencyRenderProjection } from '../../../utils/emergencyRequestMapper';
import { exactCashFulfillmentReceipt, cashReceiptReadback, cashReceiptMessage } from './inlineCashFeedback';

const reconcileCashReadback=(previous,snapshot)=>{
    if(previous?.phase!=='uncertain' || !previous.receipt) return previous;
    const state=cashReceiptReadback(previous.receipt,snapshot);
    if(state==='confirmed')return {...previous,phase:'confirmed',receipt:null,message:null};
    if(state==='changed')return {...previous,phase:'notice',receipt:null,message:'The cash action was confirmed. The request has since changed; review its current status.'};
    return previous;
  };

export function useSelectedEmergencyDetail(activeRequestId, fallbackRequest = null, { requireFreshScope = false } = {}) {
  const [inlineDispatch, setInlineDispatch] = useState(null);
  const dispatchLock = useRef(null);
  const activeIdRef = useRef(activeRequestId);
  activeIdRef.current = activeRequestId;
  useEffect(()=>{setInlineDispatch(previous=>previous?.id===activeRequestId ? previous : null);},[activeRequestId]);
  const { triggerFromEvent } = useFeedback();
  const activeRequestQuery = useEmergencyRequestQuery(activeRequestId);
  const authorized = activeRequestQuery.isSuccess && (!requireFreshScope || (activeRequestQuery.fetchedAfterMount && !activeRequestQuery.error));
  const serverActiveRequest = activeRequestQuery.request?.id === activeRequestId
    ? activeRequestQuery.request
    : null;
  const activeRequest = activeRequestQuery.isSuccess
    ? serverActiveRequest
    : fallbackRequest;
  // The selected record remains mounted while the real command and scoped
  // readback settle. Never move the lifecycle from an optimistic UI guess.
  const runInlineDispatch = async (request, command, kind = request?.service_type==='bed' ? 'accept' : 'offer', paymentId = null) => {
    if (!request?.id || dispatchLock.current || ['pending','uncertain'].includes(inlineDispatch?.phase) || typeof command !== 'function') return;
    const id=request.id;
    const isBed=request.service_type==='bed';
    dispatchLock.current=id;
    setInlineDispatch({id,phase:'pending',isBed,kind});
    let result;
    try {
      result=await command(request,{inlineFeedback:true});
    } catch(error) {
      result={success:false,message:error?.message || 'Request could not be confirmed.'};
    }
    const receipt=exactCashFulfillmentReceipt(result,request,kind,paymentId);
    const readScopedSnapshot=async()=>{
      try {
        const readback=await activeRequestQuery.refetch({throwOnError:true});
        return readback.data?.id===id ? readback.data : null;
      } catch { return null; }
    };
    let snapshot=await readScopedSnapshot();
    // One extra read only after a known commit. Never retry the mutation.
    if(receipt && !cashReceiptReadback(receipt,snapshot) && activeIdRef.current===id) snapshot=await readScopedSnapshot();
    if(activeIdRef.current===id){
      const status=canonicalizeEmergencyStatus(snapshot?.status,null);
      const paid = ['paid','completed'].includes(snapshot?.payment_status);
      const reached = kind==='approve_accept' ? paid && ['accepted','arrived','completed'].includes(status)
        : kind==='approve_offer' ? paid && Boolean(snapshot?.current_responder_assignment_id) && ['in_progress','accepted','arrived','completed'].includes(status)
        : kind==='accept' ? ['accepted','arrived','completed'].includes(status)
        : kind==='offer' ? Boolean(snapshot?.current_responder_assignment_id) && status!=='cancelled'
        : kind==='approve' ? ['paid','completed'].includes(snapshot?.payment_status) && ['in_progress','accepted','arrived','completed'].includes(status)
        : kind==='decline' ? status==='payment_declined'
        : kind==='complete' ? status==='completed'
        : kind==='cancel' ? status==='cancelled' : false;
      const reconciled=cashReceiptReadback(receipt,snapshot);
      if(receipt && reconciled==='changed'){
        setInlineDispatch({id,phase:'notice',isBed,kind,message:'The cash action was confirmed. The request has since changed; review its current status.'});
      } else if(receipt && !reconciled){
        setInlineDispatch({id,phase:'uncertain',isBed,kind,receipt,message:cashReceiptMessage(receipt)});
      } else if(reconciled==='confirmed' || (result?.success && reached)){
        setInlineDispatch({id,phase:'confirmed',isBed,kind});
      } else if(!snapshot || (result?.success && !reached)){
        setInlineDispatch({id,phase:'uncertain',isBed,kind,message:'The request could not be verified. Refresh before taking another action.'});
      } else if(reached){
        setInlineDispatch({id,phase:'notice',isBed,kind,message:'The request has changed. Review its current status.'});
      } else {
        setInlineDispatch({id,phase:'error',isBed,kind,message:result?.message || 'The action was not confirmed. Try again when ready.'});
      }
    }
    dispatchLock.current=null;
  };
  useEffect(()=>{
    if(authorized && !activeRequestQuery.error && serverActiveRequest) {
      setInlineDispatch(previous=>reconcileCashReadback(previous,serverActiveRequest));
    }
  },[authorized,activeRequestQuery.error,serverActiveRequest,inlineDispatch?.receipt]);
  const refreshInlineDispatch=async()=>{
    const id=activeRequestId;
    if(dispatchLock.current)return;
    dispatchLock.current=id;
    try{
      const readback=await activeRequestQuery.refetch({throwOnError:true});
      if(activeIdRef.current===id && readback.data?.id===id)setInlineDispatch(previous=>previous?.receipt ? reconcileCashReadback(previous,readback.data) : null);
    }catch{/* Keep the uncertainty visible instead of enabling another write. */}
    finally{dispatchLock.current=null;}
  };
  const [identityContext, setIdentityContext] = useState(null);
  // Only resolve a linked profile after the scoped request query authorizes this record.
  useEffect(() => {
    if (!authorized || !serverActiveRequest?.user_id) return undefined;
    let current = true;
    fetchRequestVisitIdentity({ request: serverActiveRequest }).then(context => {
      if (current) setIdentityContext({ request: serverActiveRequest, identity: context.identity });
    }).catch(() => {
      if (current) setIdentityContext(null);
    });
    return () => { current = false; };
  }, [authorized, serverActiveRequest]);
  const identityProjection = authorized && identityContext?.request === serverActiveRequest
    ? identityContext.identity : null;
  const activeProjection=useMemo(()=>activeRequest ? buildEmergencyRenderProjection(activeRequest) : null,[activeRequest]);
  const activeLocationLabel=useReadableLocation(activeProjection?.locationDisplay);
  const activeDestinationLabel=useReadableLocation(activeProjection?.destinationDisplay);
  return {
    activeRequestQuery, authorized, serverActiveRequest, activeRequest, identityProjection,
    activeLocationLabel, activeDestinationLabel, triggerFromEvent,
    inlineDispatch: inlineDispatch?.id===activeRequestId ? inlineDispatch : null,
    runInlineDispatch, refreshInlineDispatch, dismissInlineDispatch:()=>setInlineDispatch(null),
  };
}
