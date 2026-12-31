import React, {act} from 'react';
import {createRoot} from 'react-dom/client';
import {GroundedGuidePanel} from './GroundedGuidePanel';
import {getGuideTopics} from '../groundedGuide';

test('guide reveals one step at a time and opens only on explicit action',async()=>{
  const previous=globalThis.IS_REACT_ACT_ENVIRONMENT;
  globalThis.IS_REACT_ACT_ENVIRONMENT=true;
  const element=document.createElement('div');document.body.appendChild(element);
  const root=createRoot(element);
  const onOpenWorkflow=jest.fn().mockResolvedValue({ok:true}),onPresentationChange=jest.fn();
  const click=label=>{const button=[...element.querySelectorAll('button')].find(node=>label instanceof RegExp?label.test(node.textContent.trim()):node.textContent.trim()===label);expect(button).toBeDefined();button.click();};
  try{
    await act(async()=>root.render(<GroundedGuidePanel topics={getGuideTopics({id:'actor',role:'org_admin'},()=>true,true)} pathname="/hospitals" onOpenWorkflow={onOpenWorkflow} onPresentationChange={onPresentationChange}/>));
    expect(element.textContent).not.toContain('Review payments');
    expect(onPresentationChange).toHaveBeenLastCalledWith(false);
    await act(async()=>click('Browse guides')); await act(async()=>click(/^See more/));
    expect(element.textContent).toContain('Review payments');
    expect(onPresentationChange).toHaveBeenLastCalledWith(false);
    await act(async()=>click('Show fewer'));
    await act(async()=>click('Add a hospital'));
    expect(element.textContent).toContain('Step 1 of 3');
    expect(onPresentationChange).toHaveBeenLastCalledWith(true);
    expect(element.textContent).not.toContain('Identify the hospital');
    await act(async()=>click('Continue'));
    expect(element.textContent).toContain('Identify the hospital');
    expect(onOpenWorkflow).not.toHaveBeenCalled();
    await act(async()=>click('Open facilities'));
    expect(onOpenWorkflow).toHaveBeenCalledWith('add-hospital');
  }finally{
    await act(async()=>root.unmount());element.remove();globalThis.IS_REACT_ACT_ENVIRONMENT=previous;
  }
});

test('a contextual initial question lands directly on role-scoped guide or safe unmatched response',async()=>{
 const previous=globalThis.IS_REACT_ACT_ENVIRONMENT;globalThis.IS_REACT_ACT_ENVIRONMENT=true;
 const el=document.createElement('div');document.body.appendChild(el);const root=createRoot(el);
 const onOpenWorkflow=jest.fn();
 try{
   await act(async()=>root.render(<GroundedGuidePanel key="howto" topics={getGuideTopics({id:'actor',role:'org_admin'},()=>true,true)} canCreateHospital initialQuestion="How do I add a hospital?" pathname="/" onOpenWorkflow={onOpenWorkflow}/>));
   expect(el.textContent).toContain('Step 1 of 3');
   expect(el.textContent).toContain('Start here');
   expect(el.querySelectorAll('[data-visual-role=workflow-primary]')).toHaveLength(1);
   expect(el.querySelector('[data-visual-role=workflow-secondary]').textContent).toContain('Open facilities');
   expect(onOpenWorkflow).not.toHaveBeenCalled();
   await act(async()=>root.render(<GroundedGuidePanel key="denied" profile={{id:'dispatcher',role:'dispatcher'}} topics={getGuideTopics({id:'dispatcher',role:'dispatcher'},()=>true,false)} initialQuestion="I want to add a hospital" pathname="/" onOpenWorkflow={onOpenWorkflow}/>));
   expect(el.textContent).toContain('Your current role cannot submit on their behalf.');
   expect(el.textContent).not.toContain('No verified guide matched.');
   expect(el.textContent).not.toContain('Start here');
   expect(onOpenWorkflow).not.toHaveBeenCalled();
 }finally{await act(async()=>root.unmount());el.remove();globalThis.IS_REACT_ACT_ENVIRONMENT=previous;}
});

test('authorized setup how-tos retain explicit handoffs without opening a form on send',async()=>{
 const previous=globalThis.IS_REACT_ACT_ENVIRONMENT;globalThis.IS_REACT_ACT_ENVIRONMENT=true;
 const el=document.createElement('div');document.body.appendChild(el);const root=createRoot(el);
 const profile={id:'actor',role:'org_admin',organization_id:'own',organization_scope:{state:'ready',organizationId:'own',facilityIds:['site']}};
 const topics=getGuideTopics(profile,()=>true,false),onOpenWorkflow=jest.fn();
 try{
   await act(async()=>root.render(<GroundedGuidePanel profile={profile} topics={topics} initialQuestion="How do I register an ambulance?" pathname="/" onOpenWorkflow={onOpenWorkflow}/>));
   expect(el.textContent).toContain('Open unit registration');
   const input=el.querySelector('textarea');
   await act(async()=>{Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype,'value').set.call(input,'How do I invite staff?');input.dispatchEvent(new Event('input',{bubbles:true}));});
   await act(async()=>el.querySelector('button[aria-label="Send message"]').click());
   expect(el.textContent).toContain('Prepare invitation here');
   expect(el.querySelector('#invite-email')).toBeNull();
   expect(el.textContent).not.toContain('Access unavailable');
   expect(onOpenWorkflow).not.toHaveBeenCalled();
 }finally{await act(async()=>root.unmount());el.remove();globalThis.IS_REACT_ACT_ENVIRONMENT=previous;}
});

test('restored action receipts remain inert and safe guides resume at their recorded step',async()=>{
 const previous=globalThis.IS_REACT_ACT_ENVIRONMENT;globalThis.IS_REACT_ACT_ENVIRONMENT=true;
 const el=document.createElement('div');document.body.appendChild(el);const root=createRoot(el);
 const profile={id:'actor',role:'org_admin'},topics=getGuideTopics(profile,()=>true,true),onSnapshot=jest.fn(),onOpenWorkflow=jest.fn();
 const props={topics,profile,canCreateHospital:true,pathname:'/',sessionId:2,archiveId:1,onSnapshot,onOpenWorkflow};
 try{
   await act(async()=>root.render(<GroundedGuidePanel key="receipt" {...props} restoredSnapshot={{turns:[{question:'I want to add a hospital',response:{title:'Hospital registration workflow',body:'Submission confirmed.'}}]}}/>));
   expect(el.textContent).toContain('Submission confirmed.');
   expect(el.querySelector('[aria-label="Ivi conversation"]')).not.toBeNull();
   expect(el.querySelector('[aria-label="Search hospitals"]')).toBeNull();
   expect(onOpenWorkflow).not.toHaveBeenCalled();
   expect(onSnapshot).toHaveBeenLastCalledWith(1,expect.objectContaining({turns:expect.any(Array)}));
   const guide={turns:[{question:'How do I add a hospital?',response:{title:'Identify the hospital'}}],guideState:{topicId:'add-hospital',step:1}};
   await act(async()=>root.render(<GroundedGuidePanel key="read-guide" {...props} restoredSnapshot={guide}/>));
   expect(el.textContent).toContain('Step 2 of 3');
   expect(el.textContent).toContain('Identify the hospital');
   expect(onOpenWorkflow).not.toHaveBeenCalled();
   await act(async()=>root.render(<GroundedGuidePanel key="wrong-role" {...props} profile={{id:'dispatcher',role:'dispatcher'}} topics={getGuideTopics({id:'dispatcher',role:'dispatcher'},()=>true,false)} canCreateHospital={false} restoredSnapshot={guide}/>));
   expect(el.textContent).not.toContain('Start here');
   expect(el.querySelector('[aria-label="Search hospitals"]')).toBeNull();
   expect(onOpenWorkflow).not.toHaveBeenCalled();
 }finally{await act(async()=>root.unmount());el.remove();globalThis.IS_REACT_ACT_ENVIRONMENT=previous;}
});

test('after ambulance access denial, broad followup displays only role-scoped related workflows',async()=>{
 const previous=globalThis.IS_REACT_ACT_ENVIRONMENT;globalThis.IS_REACT_ACT_ENVIRONMENT=true;
 const el=document.createElement('div');document.body.appendChild(el);const root=createRoot(el);
 const profile={id:'dispatcher',role:'dispatcher',organization_id:'org'},topics=getGuideTopics(profile,()=>true,false),onOpenWorkflow=jest.fn();
 try{
   await act(async()=>root.render(<GroundedGuidePanel profile={profile} topics={topics} initialQuestion="I need to add an ambulance" pathname="/" onOpenWorkflow={onOpenWorkflow}/>));
   expect(el.textContent).toContain('organization administrators');
   const input=el.querySelector('textarea');
   await act(async()=>{Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype,'value').set.call(input,'what can i do?');input.dispatchEvent(new Event('input',{bubbles:true}));});
   await act(async()=>el.querySelector('button[aria-label="Send message"]').click());
   expect(el.textContent).toContain('What you can do');
   expect(el.textContent).toContain('ambulance operations');
   expect(el.textContent).toContain('Dispatch an ambulance');
   expect(el.textContent).toContain('Track a live ride');
   expect(el.textContent).not.toContain('Create a support request');
   expect(onOpenWorkflow).not.toHaveBeenCalled();
 }finally{await act(async()=>root.unmount());el.remove();globalThis.IS_REACT_ACT_ENVIRONMENT=previous;}
});

test('conversational dispatch steps and a handoff do not imply a dispatch',async()=>{
 const previous=globalThis.IS_REACT_ACT_ENVIRONMENT;globalThis.IS_REACT_ACT_ENVIRONMENT=true;
 const el=document.createElement('div');document.body.appendChild(el);const root=createRoot(el);
 const profile={id:'dispatcher',role:'dispatcher',organization_id:'org'},topics=getGuideTopics(profile,()=>true,false),onOpenWorkflow=jest.fn();
 const ask=async question=>{
   const input=el.querySelector('textarea');
   await act(async()=>{Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype,'value').set.call(input,question);input.dispatchEvent(new Event('input',{bubbles:true}));});
   await act(async()=>el.querySelector('button[aria-label="Send message"]').click());
 };
 try{
   await act(async()=>root.render(<GroundedGuidePanel profile={profile} topics={topics} initialQuestion="How do I dispatch an ambulance?" pathname="/" onOpenWorkflow={onOpenWorkflow}/>));
   expect(el.textContent).toContain('Choose the request');
   await ask('What should I do next?');
   expect(el.querySelector('[aria-label="Workflow guide"]').textContent).toContain('Check readiness');
   await ask('What if there’s no driver?');
   expect(el.querySelector('[aria-label="Workflow guide"]').textContent).toContain('Check readiness');
   expect(el.querySelector('[aria-label="Workflow guide"]').textContent).toContain('ask your organization’s fleet administrator');
   await ask('And what if no units are available?');
   expect(el.querySelector('[aria-label="Workflow guide"]').textContent).toContain('Check readiness');
   expect(el.querySelector('[aria-label="Workflow guide"]').textContent).toContain('check availability and staffing');
   expect([...el.querySelectorAll('[aria-label="Workflow guide"] button')].some(button=>button.textContent==='Open requests')).toBe(true);
   await ask('Go back a step');
   expect(el.querySelector('[aria-label="Workflow guide"]').textContent).toContain('Choose the request');
   await ask('Can you do it for me?');
   expect(el.querySelector('[aria-label="Workflow guide"]').textContent).toContain('Confirm the dispatch');
   expect(onOpenWorkflow).not.toHaveBeenCalled();
 }finally{await act(async()=>root.unmount());el.remove();globalThis.IS_REACT_ACT_ENVIRONMENT=previous;}
});

test('Hi Ivi is answered naturally on initial and subsequent turns, with no auto navigation or visual clutter',async()=>{
 const previous=globalThis.IS_REACT_ACT_ENVIRONMENT;globalThis.IS_REACT_ACT_ENVIRONMENT=true;
 const el=document.createElement('div');document.body.appendChild(el);const root=createRoot(el);
 const profile={id:'actor',role:'viewer'},topics=getGuideTopics(profile,()=>true,false),onOpenWorkflow=jest.fn();
 try{
   await act(async()=>root.render(<GroundedGuidePanel profile={profile} topics={topics} initialQuestion="hi ivi" pathname="/" onOpenWorkflow={onOpenWorkflow}/>));
   expect(el.textContent).toContain('What can I help you with today?');
   expect(el.textContent).not.toMatch(/No verified guide|Language assistance is unavailable|Suggested guides/);
   const input=el.querySelector('textarea');
   await act(async()=>{Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype,'value').set.call(input,'thanks ivi');input.dispatchEvent(new Event('input',{bubbles:true}));});
   await act(async()=>el.querySelector('button[aria-label="Send message"]').click());
   expect(el.textContent).toContain('You’re welcome.');
   expect(el.textContent).toContain('hi ivi');
   expect(onOpenWorkflow).not.toHaveBeenCalled();
 }finally{await act(async()=>root.unmount());el.remove();globalThis.IS_REACT_ACT_ENVIRONMENT=previous;}
});

test('reopened operational review has no stale result, requires deliberate fresh check, denies revoked route',async()=>{
 const previous=globalThis.IS_REACT_ACT_ENVIRONMENT;globalThis.IS_REACT_ACT_ENVIRONMENT=true;
 const el=document.createElement('div');document.body.appendChild(el);const root=createRoot(el);
 const profile={id:'actor',role:'org_admin',organization_id:'org'},topics=getGuideTopics(profile,()=>true,false);
 const onFactualAsk=jest.fn(()=>true),onOpenWorkflow=jest.fn(),onSnapshot=jest.fn();
 const restoredSnapshot={reviewKind:'completed',turns:[{question:'Completed rides',response:{title:'Previous check',body:'Open a fresh check to see the current information.'}}]};
 try{
   await act(async()=>root.render(<GroundedGuidePanel key="resume" profile={profile} topics={topics} restoredSnapshot={restoredSnapshot} archiveId={4} onSnapshot={onSnapshot} onFactualAsk={onFactualAsk} onOpenWorkflow={onOpenWorkflow} pathname="/"/>));
   expect(el.textContent).toContain('Previous check');expect(onSnapshot).toHaveBeenLastCalledWith(4,restoredSnapshot);
   expect(onFactualAsk).not.toHaveBeenCalled();expect(onOpenWorkflow).not.toHaveBeenCalled();
   const button=[...el.querySelectorAll('button')].find(b=>b.textContent.includes('Check now'));expect(button).toBeDefined();
   await act(async()=>button.click());expect(onFactualAsk).toHaveBeenCalledWith('Which ride completed most recently?');
   onFactualAsk.mockClear();
   const denied={id:'viewer',role:'viewer'};
   await act(async()=>root.render(<GroundedGuidePanel key="denied" profile={denied} topics={getGuideTopics(denied,()=>true,false)} restoredSnapshot={restoredSnapshot} onFactualAsk={onFactualAsk} onOpenWorkflow={onOpenWorkflow} pathname="/"/>));
   expect(el.textContent).toContain('This check is unavailable');
   expect(el.textContent).not.toContain('Check now');expect(onFactualAsk).not.toHaveBeenCalled();
 }finally{await act(async()=>root.unmount());el.remove();globalThis.IS_REACT_ACT_ENVIRONMENT=previous;}
});

test('specific workflow guidance precedes a generic guide on entry and follow-up without opening a draft',async()=>{
 const previous=globalThis.IS_REACT_ACT_ENVIRONMENT;globalThis.IS_REACT_ACT_ENVIRONMENT=true;
 const el=document.createElement('div');document.body.appendChild(el);const root=createRoot(el);
 const profile={id:'actor',role:'org_admin',organization_id:'org',organization_scope:{state:'ready',organizationId:'org',facilityIds:['hospital']}};
 const topics=getGuideTopics(profile,()=>true,false),onOpenWorkflow=jest.fn();
 try{
   await act(async()=>root.render(<GroundedGuidePanel key="specific" profile={profile} topics={topics} initialQuestion="How do I reconcile bed availability?" pathname="/" onOpenWorkflow={onOpenWorkflow}/>));
   expect(el.textContent).toContain('Do not overwrite counters');
   expect(el.querySelector('[aria-label="Workflow guide"]')).toBeNull();
   expect(el.textContent).toContain('Continue to guide');
   const input=el.querySelector('textarea');
   await act(async()=>{Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype,'value').set.call(input,'How do I cancel emergency request?');input.dispatchEvent(new Event('input',{bubbles:true}));});
   await act(async()=>el.querySelector('button[aria-label="Send message"]').click());
   expect(el.textContent).toContain('review status, payment and assignment obligations');
   expect(onOpenWorkflow).not.toHaveBeenCalled();
   const viewer={id:'viewer',role:'viewer'};
   await act(async()=>root.render(<GroundedGuidePanel key="denied" profile={viewer} topics={getGuideTopics(viewer,()=>true,false)} initialQuestion="How do I reconcile bed availability?" pathname="/" onOpenWorkflow={onOpenWorkflow}/>));
   expect(el.textContent).toContain('Access unavailable');
   expect(el.textContent).not.toContain('Continue to guide');
   expect(onOpenWorkflow).not.toHaveBeenCalled();
 }finally{await act(async()=>root.unmount());el.remove();globalThis.IS_REACT_ACT_ENVIRONMENT=previous;}
});

test.each(['admin','org_admin','dispatcher','viewer','provider','sponsor'])('public readiness stays local for %s',async role=>{
 const previous=globalThis.IS_REACT_ACT_ENVIRONMENT;
 globalThis.IS_REACT_ACT_ENVIRONMENT=true;
 const el=document.createElement('div');document.body.appendChild(el);
 const root=createRoot(el),effect=jest.fn(),profile={id:'actor',role,organization_id:'CANARY'};
 const ask=async question=>act(async()=>{
   const input=el.querySelector('textarea');
   Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype,'value').set.call(input,question);
   input.dispatchEvent(new Event('input',{bubbles:true}));
 });
 try{
   await act(async()=>root.render(<GroundedGuidePanel profile={profile} topics={getGuideTopics(profile,()=>true,false)}
     pathname="/map" initialQuestion="Explain emergency readiness" onFactualAsk={effect} onLocalMapAsk={effect} onOpenWorkflow={effect}/>));
   const reply=()=>el.querySelector('[role=status]').textContent;
   expect(reply()).toContain('Step 1 of 6');
   for(const [question,expected] of [['Next','Facility'],['Back','Organization'],['ambulance','linked eligible driver'],['Why?','unknown'],['Are we ready?','General guidance only'],['bed','category'],['Next','payment'],['Next','release']]){
     await ask(question);
     await act(async()=>el.querySelector('form').dispatchEvent(new Event('submit',{bubbles:true,cancelable:true})));
     expect(reply()).toContain(expected);
     expect(reply()).not.toContain('CANARY');
   }
   expect(effect).not.toHaveBeenCalled();
 }finally{await act(async()=>root.unmount());el.remove();globalThis.IS_REACT_ACT_ENVIRONMENT=previous;}
});

test('scoped Map text is not a bed-management command and does not grant that workflow',async()=>{
 const previous=globalThis.IS_REACT_ACT_ENVIRONMENT;
 globalThis.IS_REACT_ACT_ENVIRONMENT=true;
 const el=document.createElement('div');document.body.appendChild(el);
 const root=createRoot(el),profile={id:'demo',role:'admin'},open=jest.fn(),snapshot=jest.fn();
 const question='Is this ambulance ride ready for dispatch with 0 available beds?';
 const local=jest.fn(q=>q===question?'Scoped reply CANARY':null);
 const send=async text=>{
   const input=el.querySelector('textarea');
   await act(async()=>{
     Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype,'value').set.call(input,text);
     input.dispatchEvent(new Event('input',{bubbles:true}));
   });
   await act(async()=>el.querySelector('button[aria-label="Send message"]').click());
 };
 try{
   await act(async()=>root.render(<GroundedGuidePanel profile={profile} topics={getGuideTopics(profile,()=>true,false)}
     pathname="/map" onSnapshot={snapshot} onLocalMapAsk={local} onOpenWorkflow={open}/>));
   await send(question);
   expect(el.querySelector('[role=status]').textContent).toContain('Scoped reply CANARY');
   expect(JSON.stringify(snapshot.mock.calls)).not.toContain('CANARY');
   expect(local).toHaveBeenLastCalledWith(question,false);
   await send('Manage bed capacity');
   expect(local).toHaveBeenLastCalledWith('Manage bed capacity',true);
   expect(el.textContent).toContain('Access unavailable');
   await send(question);
   expect(local).toHaveBeenLastCalledWith(question,false);
   await send('What is emergency readiness?');
   await send('Is it ready for dispatch?');
   expect(local).toHaveBeenLastCalledWith('Is it ready for dispatch?',false);
   expect(JSON.stringify(snapshot.mock.calls)).not.toContain('CANARY');
   expect(open).not.toHaveBeenCalled();
 }finally{await act(async()=>root.unmount());el.remove();globalThis.IS_REACT_ACT_ENVIRONMENT=previous;}
});
