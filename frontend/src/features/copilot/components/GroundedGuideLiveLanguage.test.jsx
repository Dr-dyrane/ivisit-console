import React,{act} from 'react';
import {createRoot} from 'react-dom/client';
import {GroundedGuidePanel} from './GroundedGuidePanel';
import {getGuideTopics} from '../groundedGuide';
import {interpretIviQuestion} from '../services/iviIntentService';
jest.mock('../services/iviIntentService',()=>({iviLanguagePreview:false,iviGuideLanguageEnabled:true,interpretIviQuestion:jest.fn()}));
const guide={kind:'guide',topic:'add-hospital',action:'none',group:'auto',ordinal:-1};
test('live model suggestion requires explicit selection, and role denial never shows a draft or opens a route',async()=>{
 const previous=globalThis.IS_REACT_ACT_ENVIRONMENT;globalThis.IS_REACT_ACT_ENVIRONMENT=true;
 const el=document.createElement('div');document.body.appendChild(el);const root=createRoot(el);
 const onOpenWorkflow=jest.fn();interpretIviQuestion.mockResolvedValue(guide);
 const admin={id:'actor',role:'org_admin',organization_id:'org'};
 const dispatcher={id:'actor2',role:'dispatcher',organization_id:'org'};
 try{
  await act(async()=>root.render(<GroundedGuidePanel key="admin" profile={admin} topics={getGuideTopics(admin,()=>true,true)} canCreateHospital initialQuestion="A curious unfamiliar phrase" pathname="/" onOpenWorkflow={onOpenWorkflow}/>));
  expect(interpretIviQuestion).toHaveBeenCalled();
  expect(el.textContent).toContain('Choose the workflow you meant.');
  expect(el.textContent).not.toContain('Step 1 of');
  expect(onOpenWorkflow).not.toHaveBeenCalled();
  const button=[...el.querySelectorAll('button')].find(node=>node.textContent.trim()==='Add a hospital');expect(button).toBeDefined();
  await act(async()=>button.click());
  expect(el.textContent).toContain('Step 1 of 3');
  expect(onOpenWorkflow).not.toHaveBeenCalled();
  await act(async()=>root.render(<GroundedGuidePanel key="dispatcher" profile={dispatcher} topics={getGuideTopics(dispatcher,()=>true,false)} initialQuestion="A curious unfamiliar phrase" pathname="/" onOpenWorkflow={onOpenWorkflow}/>));
  expect(el.textContent).toContain('Your current role cannot submit on their behalf.');
  expect(el.textContent).not.toContain('Step 1 of');
  expect(onOpenWorkflow).not.toHaveBeenCalled();
 }finally{await act(async()=>root.unmount());el.remove();globalThis.IS_REACT_ACT_ENVIRONMENT=previous;}
});
