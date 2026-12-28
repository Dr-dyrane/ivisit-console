import React, {act} from 'react';
import {createRoot} from 'react-dom/client';
import {GroundedGuidePanel} from './GroundedGuidePanel';
import {getGuideTopics} from '../groundedGuide';

test('guide reveals one step at a time and opens only on explicit action',async()=>{
  const previous=globalThis.IS_REACT_ACT_ENVIRONMENT;
  globalThis.IS_REACT_ACT_ENVIRONMENT=true;
  const element=document.createElement('div');document.body.appendChild(element);
  const root=createRoot(element);
  const onOpenWorkflow=jest.fn().mockResolvedValue({ok:true});
  const click=label=>{const button=[...element.querySelectorAll('button')].find(node=>label instanceof RegExp?label.test(node.textContent.trim()):node.textContent.trim()===label);expect(button).toBeDefined();button.click();};
  try{
    await act(async()=>root.render(<GroundedGuidePanel topics={getGuideTopics({id:'actor',role:'org_admin'},()=>true,true)} pathname="/hospitals" onOpenWorkflow={onOpenWorkflow}/>));
    expect(element.textContent).not.toContain('Review payments');
    await act(async()=>click('Browse guides')); await act(async()=>click(/^See more/));
    expect(element.textContent).toContain('Review payments');
    await act(async()=>click('Show fewer'));
    await act(async()=>click('Add a hospital'));
    expect(element.textContent).toContain('Step 1 of 3');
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
   await ask('Go back a step');
   expect(el.querySelector('[aria-label="Workflow guide"]').textContent).toContain('Choose the request');
   await ask('Can you do it for me?');
   expect(el.querySelector('[aria-label="Workflow guide"]').textContent).toContain('Confirm the dispatch');
   expect(onOpenWorkflow).not.toHaveBeenCalled();
 }finally{await act(async()=>root.unmount());el.remove();globalThis.IS_REACT_ACT_ENVIRONMENT=previous;}
});
