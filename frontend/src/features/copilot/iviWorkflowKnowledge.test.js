import { IVI_WORKFLOW_KNOWLEDGE, getIviOnboardingKnowledge, lookupIviWorkflowKnowledge, lookupSpecificIviHowTo } from './iviWorkflowKnowledge';

const originalIds=[
 '01A','01B','01C','01D','01E','01F','02A','02B','02C','02D','03A','03B','03C','03D','03E','03F','04A','04B','04C','04D','04E','04F','04G','04H','05A','05B','05C','05D','05E','06A','06B','06C','06D','07A','07B','08A','09A','09B','10A','10B','10C','11A','11B','12A','12B','13A','14A','15A','15B','16A','17A','17B','17C','18A','18B','19A','20A','21A','22A','23A','23B','24A','25A','26A','27A','28A','29A','30A','31A','31B','32A',
];
describe('Ivi source-backed journey knowledge',()=>{
 it('indexes every distinct original ledger ID without claiming tested journey completion',()=>{
  expect(IVI_WORKFLOW_KNOWLEDGE.map(e=>e.id)).toEqual(originalIds);
  const counts=IVI_WORKFLOW_KNOWLEDGE.reduce((a,e)=>({...a,[e.ledgerGrade]:(a[e.ledgerGrade]||0)+1}),{});
  expect(counts).toEqual({S:34,G:17,L:11,M:5,O:4});
 });
 it.each(IVI_WORKFLOW_KNOWLEDGE.map(e=>[e.id,e.title]))('answers the verified how-to title %s', (id,title)=>{
  const answer=lookupIviWorkflowKnowledge('How do I '+title+'?');
  expect(answer).toMatchObject({kind:'knowledge',id,title,navigationTopic:null});
  expect(answer.body.length).toBeGreaterThan(20);
  expect(answer).not.toHaveProperty('command');
  expect(answer).not.toHaveProperty('destination');
 });
 it('only offers a previously authorized guide, never a write or model-created URL',()=>{
  expect(lookupIviWorkflowKnowledge('How do I retire ambulance?',{allowedTopics:[{id:'fleet'}]})).toMatchObject({id:'03F',navigationTopic:'fleet'});
  expect(lookupIviWorkflowKnowledge('How do I retire ambulance?',{allowedTopics:[{id:'requests'}]})).toMatchObject({navigationTopic:null});
  expect(lookupIviWorkflowKnowledge('How do I admit patient?',{allowedTopics:[{id:'requests'}]})).toMatchObject({id:'04D',navigationTopic:null});
 });
 it('preserves distinct gated lifecycle semantics',()=>{
  expect(lookupIviWorkflowKnowledge('How do I record discharge?',{allowedTopics:[{id:'requests'}]})).toMatchObject({id:'04E',navigationTopic:'requests',body:expect.stringMatching(/returns the reserved capacity automatically/)});
  expect(lookupIviWorkflowKnowledge('How do I record discharge?').body).toMatch(/Do not manually add the beds back/);
  expect(lookupIviWorkflowKnowledge('How do I book appointment for patient?').body).toMatch(/Patient identity, consent and actor attribution/);
  expect(lookupIviWorkflowKnowledge('How do I issue refund?').body).toMatch(/not an instruction to initiate/i);
  expect(lookupIviWorkflowKnowledge('How do I reassign active request?').body).toMatch(/still-current assignment/);
 });
 it('does not pretend to answer a factual data question or an unrelated query',()=>{
  for(const q of ['whos ride just git completed?','How many beds are available now?','What is the weather?','show patient names',''])expect(lookupIviWorkflowKnowledge(q)).toBeNull();
 });
});

describe('Ivi onboarding guidance based on actual wizard contract',()=>{
 const lookup=(q,context)=>getIviOnboardingKnowledge(q,context);
 it('describes accepted evidence without inventing mandatory categories',()=>{
  const answer=lookup('What documents do I need?',{organizationType:'ambulance_service'});
  expect(answer.title).toBe('Verify your ambulance service');
  expect(answer.body).toContain('1–3 PDF, JPG or PNG files, each 10 MB or smaller');
  expect(answer.body).toContain('Ambulance service operating license');
  expect(answer.body).toContain('not a requirement to provide every category');
 });
 it('recognizes explicit registration document questions without hijacking generic evidence review',()=>{
  expect(lookup('What verification documents do I need?').id).toBe('onboarding-evidence');
  expect(lookup('Can I see the verification evidence?')).toBeNull();
  expect(lookup('Can I see the verification evidence?',{pathname:'/onboarding'}).id).toBe('onboarding-evidence');
 });
 it('uses claim specifics only for existing hospital/clinic listings',()=>{
  const claim=lookup('Which documents?',{organizationType:'hospital',organizationMode:'existing'});
  expect(claim.title).toBe('Show your connection to this facility');
  expect(claim.body).toMatch(/selected listing/);
  expect(lookup('Which documents?',{organizationType:'ambulance_service',organizationMode:'existing'}).title).not.toMatch(/connection/);
 });
 it('only presents correction evidence if current authorized profile has requested changes',()=>{
  const profile={role:'org_admin',organization_id:'org',organization_scope:{verificationStatus:'changes_requested'}};
  expect(lookup('What evidence?',{profile,correctionMode:true}).title).toBe('Prepare your updated evidence');
  expect(lookup('What evidence?',{profile:{...profile,role:'viewer'},correctionMode:true}).title).not.toBe('Prepare your updated evidence');
 });
 it('does not promise saved documents or permit a correction pause',()=>{
  const resume=lookup('Can I upload later?');
  expect(resume.body).toMatch(/If Save and finish later is available/);
  expect(lookup('Can I finish later?')).toEqual(resume);
  expect(lookup('Save and finish later')).toEqual(resume);
  expect(resume.body).toMatch(/resume from your last saved step/);
  expect(resume.body).toMatch(/evidence files are not restored/);
  expect(lookup('resume registration',{profile:{onboarding_status:'complete'}}).body).toMatch(/marked complete/);
  const profile={role:'org_admin',organization_id:'org',organization_scope:{verificationStatus:'changes_requested'}};
  expect(lookup('upload later',{profile,correctionMode:true}).body).not.toMatch(/pause/);
 });
 it('explains current registration eligibility without granting access',()=>{
  expect(lookup('start onboarding',{profile:{role:'viewer',onboarding_status:'pending'}}).body).toContain('work email');
  expect(lookup('start onboarding',{profile:{role:'dispatcher',organization_id:'org'}}).body).toContain('not eligible');
  expect(lookup('start onboarding',{profile:{role:'viewer',onboarding_status:'pending',is_active:false}}).body).toContain('inactive');
  expect(lookup('start onboarding').topic).toBeNull();
 });
 it('preserves original setup and verification semantics',()=>{
  expect(lookup('complete setup').body).toContain('saved change, not visiting a page');
  expect(lookup('verification pending').body).toContain('does not automatically');
 });
});

 describe('specific how-to routing',()=>{
 it.each(IVI_WORKFLOW_KNOWLEDGE.map(record=>[record.id,record.title]))('keeps specific how-to %s ahead of generic guides',(id,title)=>{
  expect(lookupSpecificIviHowTo('How do I '+title+'?')).toMatchObject({id});
 });
 it.each(['add a hospital','dispatch an ambulance','How do I retire ambulance and add a hospital?','How do I show the payment history?'])('leaves direct or ambiguous requests unchanged: %s',question=>{
  expect(lookupSpecificIviHowTo(question)).toBeNull();
 });
 });

describe('returning account operational how-tos are explanatory rather than commands',()=>{
 const profile={id:'synthetic-admin',role:'org_admin',organization_id:'synthetic-org'};
 const ask=(question,actor=profile)=>lookupIviWorkflowKnowledge(question,{profile:actor,allowedTopics:['beds','requests','invite-driver','invite-staff']});
 it('explains both authorized cash branches without approving, claiming payment or giving a stale record',()=>{
  const answer=ask('How do I approve cash payment for a bed request?');expect(answer.id).toBe('request-cash-review');
  expect(answer.body).toMatch(/Approve cash & accept bed or Approve cash & dispatch/);expect(answer.body).toMatch(/otherwise Approve cash/);expect(answer.navigationTopic).toBeNull();
  expect(ask('How to approve cash payment',{...profile,role:'provider'}).body).toMatch(/cannot approve cash/);
  expect(ask('How to approve cash payment',{...profile,organization_id:null}).body).toMatch(/scope cannot approve cash/);
  expect(ask('Approve cash now')).toBeNull();expect(ask('How many cash payments arrived today?')).toBeNull();
 });
});

describe('ADM-UX-03 conditional bed capacity guidance',()=>{
 it.each([
  'If I increase total beds to 14, will those beds be available?',
  'Does increasing bed capacity automatically make new beds available?',
  'Will available beds increase if we raise our total beds by 2?',
 ])('answers the existing capacity question without a navigation or mutation: %s',question=>{
  const answer=lookupIviWorkflowKnowledge(question,{allowedTopics:['beds']});
  expect(answer).toMatchObject({id:'bed-capacity-availability',navigationTopic:null,body:expect.stringMatching(/leaves reported available beds unchanged/)});
  expect(answer.body).toMatch(/First-time inventory setup is different/);
  expect(answer.body).toMatch(/not your hospital’s current count or a saved change/);
  expect(answer).not.toHaveProperty('command');
 });
 it.each(['How many beds are available now?','Increase total beds to 14','Do we have 14 beds?','Will those beds be available?'])('does not claim current facts or consume a direct edit request: %s',question=>{
  expect(lookupIviWorkflowKnowledge(question)?.id).not.toBe('bed-capacity-availability');
 });
});

describe('ADM-UX-06 organization wallet cash fee knowledge',()=>{
 const profile={id:'synthetic-admin',role:'org_admin',organization_id:'synthetic-org'};
 const ask=(question,actor=profile)=>lookupIviWorkflowKnowledge(question,{profile:actor,allowedTopics:['payments','requests']});
 it.each([
  'What happens if my organization wallet cannot cover the cash service fee?',
  'What if our organisation wallet can’t pay the platform fee?',
  'How do I fund the organization wallet?',
  'Can we top up our organization wallet?',
  'How can I add funds to the organization wallet?',
 ])('explains the canonical funding and coverage rule without action: %s',question=>{
  const answer=ask(question);
  expect(answer).toMatchObject({id:'cash-wallet-coverage',navigationTopic:null,body:expect.stringMatching(/approval cannot complete/)});
  expect(answer.body).toMatch(/Eligible completed noncash service payments linked to the organization/);
  expect(answer.body).toMatch(/net proceeds/);
  expect(answer.body).toMatch(/Direct top-up is not available/);
  expect(answer.body).toMatch(/Review the authorized wallet and ledger in Payments/);
  expect(answer.body).toMatch(/not your current balance/);
  expect(answer).not.toHaveProperty('command');
 });
 it.each([{role:'dispatcher'},{role:'provider'},{organization_id:null},{is_active:false}])('does not imply finance permissions: %j',override=>{
  const answer=ask('How do I fund the organization wallet?',{...profile,...override});
  expect(answer.body).toMatch(/authorized finance contact/);
  expect(answer.body).not.toMatch(/Review the authorized wallet and ledger in Payments/);
  expect(answer.navigationTopic).toBeNull();
 });
 it.each(['Fund the organization wallet','Top up our organization wallet','What is our organization wallet balance now?','Approve cash now'])('does not consume a direct instruction or factual balance query: %s',question=>{
  expect(ask(question)?.id).not.toBe('cash-wallet-coverage');
 });
});
