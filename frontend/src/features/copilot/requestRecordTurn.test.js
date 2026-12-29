import {resolveRequestRecordTurn} from './requestRecordTurn';
import {COPILOT_ACTION_IDS,COPILOT_COMMAND_IDS} from './model/copilotContracts';

const requestId='00000000-1111-4000-8000-000000000104';
const mapAction={id:'emergency.map',availability:'available',command:{id:COPILOT_COMMAND_IDS.OPEN_LIVE_MAP,requestId}};
const proposal={actionId:COPILOT_ACTION_IDS.EMERGENCY_EXPLAIN_NEXT_ACTION,suggestedActions:[mapAction],evidence:[
 {label:'Payment',value:'Cash owed · 45.00 USD · Pending'},
 {label:'Lifecycle status',value:'Pending approval'},
 {label:'Next available action',value:'Review payment'},
]};

test.each([
 'Show this ride on the map',
 'Would you open the live map for the current call?',
 'Please locate that trip on the map.',
 'Center the map on the selected request in map view',
 'Could you show me it on the map?',
 'Take me to the one we just discussed on the map',
 'Where is that one on the live map?',
])('maps explicit selected-record navigation to the scoped action: %s',question=>{
 expect(resolveRequestRecordTurn(question,proposal)).toEqual({mapAction});
});

test.each(['Open live map','Show other rides on the map','How does the live map work?','Open the map for a different request','Dispatch an ambulance','How can I see a different request?'])('allows independent intent without attaching the selected ID: %s',question=>{
 expect(resolveRequestRecordTurn(question,proposal)).toBeNull();
});

test.each(['Don’t show it on the map','Show this ride on the map and dispatch','Show this ride on the map without opening it','What is this ride’s map ID?','Show this ride on the map 00000000-1111-4000-8000-000000000099'])('never executes a conflicted, ambiguous, or foreign navigation: %s',question=>{
 expect(resolveRequestRecordTurn(question,proposal)?.mapAction).toBeUndefined();
});

test('missing or denied map actions do not degrade to a generic map action',()=>{
 for(const suggestedActions of [[],[{...mapAction,availability:'blocked'}],[{...mapAction,command:{...mapAction.command,requestId:undefined}}]]){
  expect(resolveRequestRecordTurn('Open the map for this ride',{...proposal,suggestedActions})).toHaveProperty('answer.title','No map view for this request');
 }
 expect(resolveRequestRecordTurn('Open the map for this ride',null)).toBeNull();
});

test('answers only from visible status, next action, and payment evidence',()=>{
 expect(resolveRequestRecordTurn('What is the status of this request?',proposal).answer.body).toContain('Pending approval');
 expect(resolveRequestRecordTurn('What’s next?',proposal).answer.body).toContain('Review payment');
 expect(resolveRequestRecordTurn('What is the destination for this ride?',proposal).answer.body).toContain('isn’t available');
 expect(resolveRequestRecordTurn('What does it include?',proposal)).toBeNull();
 const answer=resolveRequestRecordTurn('What does it include?',proposal,{previousPayment:true}).answer.body;
 expect(answer).toContain('45.00 USD');
 expect(answer).toContain('itemized breakdown isn’t available');
});
