import {useEffect,useRef} from 'react';
import {useFeedback} from './useFeedback';
import {FEEDBACK_TYPES} from '../contexts/FeedbackContext';

// An exact confirmed readback is a separate semantic event from the press.
// Retained/read-only receipts do not replay it. No pending/uncertain success.
export function useConfirmedFeedback(confirmed,key=true){
  const anchor=useRef(null);
  const emitted=useRef(null);
  const {triggerFromEvent}=useFeedback({optional:true});
  useEffect(()=>{
    if(!confirmed){emitted.current=null;return;}
    if(emitted.current===key||!anchor.current)return;
    emitted.current=key;
    triggerFromEvent({currentTarget:anchor.current},{variant:FEEDBACK_TYPES.SUCCESS,haptic:true,sound:true});
  },[confirmed,key,triggerFromEvent]);
  return anchor;
}
