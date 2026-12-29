import React,{act} from 'react';
import {createRoot} from 'react-dom/client';
import {useReviewConversation} from './useReviewConversation';
import {getCompletedRideEvidence} from '../../../services/emergencyService';
import {listIviOfferRequests, prepareIviResponderOffer} from '../../../services/emergencyResponseService';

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

test('conflicting completed-ride request does not start a read or navigate',()=>{
 const props=options();
 const {result}=renderHook(()=>useReviewConversation(props));
 act(()=>expect(result.current.start(null,"Don't show the latest completed ride")).toBe(false));
 act(()=>expect(result.current.start(null,'Which ride completed last and cancel it')).toBe(false));
 expect(getCompletedRideEvidence).not.toHaveBeenCalled();
 expect(props.navigateRecord).not.toHaveBeenCalled();
});

test('ambiguous dispatch follow-up keeps current choices without looking up a responder',async()=>{
 const props=options();
 const queue={availability:'available',count:2,rows:[{id:'one',label:'Ride A'},{id:'two',label:'Ride B'}]};
 listIviOfferRequests.mockResolvedValue(queue);
 const {result,rerender}=renderHook(p=>useReviewConversation(p),{initialProps:props});
 act(()=>expect(result.current.start(null,'Show dispatch queue')).toBe(true));
 await waitFor(()=>expect(result.current.review.turns.at(-1)?.answer.title).toBe('Dispatch queue'));
 act(()=>expect(result.current.ask('Open the first or second one')).toBe(true));
 expect(result.current.review.turns.at(-1)?.answer.title).toBe('Which ride?');
 expect(result.current.review.turns.at(-1)?.answer.rows.map(x=>x.id)).toEqual(['one','two']);
 expect(listIviOfferRequests).toHaveBeenCalledTimes(1);
 expect(prepareIviResponderOffer).not.toHaveBeenCalled();
 expect(props.navigateRecord).not.toHaveBeenCalled();
 rerender({...props,principalKey:'workspace-b'});
 expect(result.current.review).toBeNull();
});

test('revoked dispatch permissions erase visible choices on ambiguous follow-up',async()=>{
 const props=options(), canRead=jest.fn(()=>true);
 props.tools.canRead=canRead;
 listIviOfferRequests.mockResolvedValue({availability:'available',count:1,rows:[{id:'one',label:'Ride A'}]});
 const {result}=renderHook(()=>useReviewConversation(props));
 act(()=>expect(result.current.start(null,'Show dispatch queue')).toBe(true));
 await waitFor(()=>expect(result.current.review.turns.at(-1)?.answer.title).toBe('Dispatch queue'));
 canRead.mockReturnValue(false);
 act(()=>expect(result.current.ask('Open the first or second one')).toBe(true));
 expect(result.current.review.turns).toHaveLength(1);
 expect(result.current.review.turns[0].answer.title).toBe('Access unavailable');
 expect(result.current.review.refs).toEqual([]);
 expect(prepareIviResponderOffer).not.toHaveBeenCalled();
});

const cashId='00000000-1111-4000-8000-000000000105';
const mapAction={id:'emergency.map',availability:'available',command:{id:'workflow.open_live_map',requestId:cashId}};
const cashProposal={actionId:'emergency.explain_next_action',suggestedActions:[mapAction],evidence:[
 {label:'Payment',value:'Cash owed · 45.00 USD · Pending'},
 {label:'Lifecycle status',value:'Pending approval'},
]};

test('keeps the selected request across evidence and new phrasing, then uses its existing map command',()=>{
 const props={...options(),openRecordMap:jest.fn().mockResolvedValue(null)};
 const {result}=renderHook(p=>useReviewConversation(p),{initialProps:props});
 act(()=>expect(result.current.start(cashProposal,'What does this cash charge cover?')).toBe(true));
 act(()=>expect(result.current.ask('What does it include?')).toBe(true));
 expect(result.current.review.turns.at(-1).answer.body).toContain('45.00 USD');
 act(()=>expect(result.current.ask('What is the status of this request?')).toBe(true));
 expect(result.current.review.turns.at(-1).answer.body).toContain('Pending approval');
 act(()=>expect(result.current.ask('Show this ride on the map and dispatch')).toBe(true));
 expect(props.openRecordMap).not.toHaveBeenCalled();
 act(()=>expect(result.current.ask('Would you bring up the live map for the same ride?')).toBe(true));
 expect(props.openRecordMap).toHaveBeenCalledTimes(1);
 expect(props.openRecordMap).toHaveBeenCalledWith(mapAction);
});
test('a denied map stays in the scoped conversation; a changed principal drops the prior request',()=>{
 const props={...options(),canNavigate:path=>path!=='/map',openRecordMap:jest.fn()};
 const {result,rerender}=renderHook(p=>useReviewConversation(p),{initialProps:props});
 act(()=>expect(result.current.start(cashProposal,'What does the cash payment cover?')).toBe(true));
 act(()=>expect(result.current.ask('Show this ride on the map')).toBe(true));
 expect(result.current.review.turns.at(-1).answer.title).toBe('Live Map unavailable');
 expect(props.openRecordMap).not.toHaveBeenCalled();
 rerender({...props,principalKey:'workspace-b',canNavigate:()=>true});
 expect(result.current.review).toBeNull();
 act(()=>expect(result.current.ask('Show this ride on the map')).toBe(false));
 expect(props.openRecordMap).not.toHaveBeenCalled();
});

test('general readiness bypasses Today evidence and record review',()=>{
 const props=options();
 props.tools.canRead=jest.fn(()=>true);
 const {result}=renderHook(useReviewConversation,{initialProps:props});
 const today={actionId:'dashboard.explain',evidence:[{label:'Requests',value:'3 to review'}]};
 expect(result.current.start(today,'Explain emergency readiness')).toBe(false);
 expect(result.current.review).toBeFalsy();
 expect(props.tools.canRead).not.toHaveBeenCalled();
 expect(getCompletedRideEvidence).not.toHaveBeenCalled();
 expect(listIviOfferRequests).not.toHaveBeenCalled();
 expect(prepareIviResponderOffer).not.toHaveBeenCalled();
});
