import React,{act} from 'react';
import {createRoot} from 'react-dom/client';
import {useReviewConversation} from './useReviewConversation';
import {getCompletedRideEvidence} from '../../../services/emergencyService';

jest.mock('../../../services/emergencyService',()=>({
 getReviewRequestEvidence:jest.fn(),getCompletedRideEvidence:jest.fn(),
}));
jest.mock('../../../services/emergencyResponseService',()=>({
 listIviOfferRequests:jest.fn(),prepareIviResponderOffer:jest.fn(),
}));
jest.mock('../services/iviIntentService',()=>({iviLanguagePreview:false}));

const row={id:'one',displayId:'Ride A',completedAt:'2026-12-28T08:00:00Z'};
const evidence={availability:'available',count:1,rows:[row],observedAt:'2026-12-28T09:00:00Z'};
const options=()=>({
 tools:{command:()=>true,canRead:()=>true},principalKey:'workspace-a',
 profile:{id:'actor',role:'admin'},canNavigate:()=>true,navigateRecord:jest.fn(),navigateQueue:jest.fn(),
});
let root,container;
beforeEach(()=>{
 globalThis.IS_REACT_ACT_ENVIRONMENT=true;
 jest.clearAllMocks();
 container=document.createElement('div');document.body.appendChild(container);root=createRoot(container);
});
afterEach(()=>{act(()=>root.unmount());container.remove();delete globalThis.IS_REACT_ACT_ENVIRONMENT;});
function renderHook(callback,{initialProps}={}){
 const result={current:null};
 function Harness(props){result.current=callback(props);return null;}
 const rerender=props=>act(()=>root.render(<Harness {...props}/>));
 rerender(initialProps);
 return {result,rerender};
}
async function waitFor(assertion){
 for(let i=0;i<10;i++){
  await act(async()=>{await Promise.resolve()});
  try{assertion();return;}catch(error){if(i===9)throw error;}
 }
}

async function start(result){
 act(()=>{expect(result.current.start(null,'Which ride just completed?')).toBe(true);});
 await waitFor(()=>expect(result.current.review.turns.at(-1)?.answer.title).toBe('Latest completed ride'));
}
test('completed follow-through reauthorizes before opening exact record',async()=>{
 getCompletedRideEvidence.mockResolvedValue(evidence);
 const props=options();
 const {result}=renderHook(()=>useReviewConversation(props));
 await start(result);
 act(()=>{expect(result.current.ask('Open it')).toBe(true);});
 await waitFor(()=>expect(props.navigateRecord).toHaveBeenCalledWith('one'));
 expect(getCompletedRideEvidence).toHaveBeenCalledTimes(2);
});
test('changed latest record replaces displayed result without navigating',async()=>{
 const other={...row,id:'two',displayId:'Ride B'};
 getCompletedRideEvidence.mockResolvedValueOnce(evidence).mockResolvedValueOnce({...evidence,rows:[other]});
 const props=options();
 const {result}=renderHook(()=>useReviewConversation(props));
 await start(result);
 act(()=>result.current.open('one'));
 await waitFor(()=>expect(result.current.review.turns.at(-1)?.answer.title).toBe('Completed rides changed'));
 expect(props.navigateRecord).not.toHaveBeenCalled();
 expect(result.current.review.turns.at(-1).answer.rows).toEqual([other]);
});
test('revoked backend authority after initial result does not navigate',async()=>{
 getCompletedRideEvidence.mockResolvedValueOnce(evidence).mockResolvedValueOnce({availability:'denied'});
 const props=options();
 const {result}=renderHook(()=>useReviewConversation(props));
 await start(result);
 act(()=>result.current.open('one'));
 await waitFor(()=>expect(result.current.review.turns.at(-1)?.answer.title).toBe('Access unavailable'));
 expect(props.navigateRecord).not.toHaveBeenCalled();
});
test('principal change during an in-flight check discards result and clears conversation',async()=>{
 let resolve;
 getCompletedRideEvidence.mockResolvedValueOnce(evidence).mockImplementationOnce(()=>new Promise(r=>{resolve=r;}));
 const props=options();
 const {result,rerender}=renderHook(p=>useReviewConversation(p),{initialProps:props});
 await start(result);
 act(()=>result.current.open('one'));
 await waitFor(()=>expect(getCompletedRideEvidence).toHaveBeenCalledTimes(2));
 rerender({...props,principalKey:'workspace-b'});
 await act(async()=>resolve(evidence));
 expect(result.current.review).toBeNull();
 expect(props.navigateRecord).not.toHaveBeenCalled();
});
