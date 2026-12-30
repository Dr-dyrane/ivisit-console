import React, {act} from 'react';
import {createRoot} from 'react-dom/client';
import {GroundedGuidePanel} from './GroundedGuidePanel';
import {getGuideTopics} from '../groundedGuide';
import {isIviBedRecommendationQuestion} from '../iviBedRecommendation';

test.each(['Find an available ICU bed','How many beds are available right now?','Which hospitals have available beds?','Check live bed availability'])('matches a bounded read question: %s',q=>{
  expect(isIviBedRecommendationQuestion(q)).toBe(true);
});
test.each(['How do I update available beds?','Set available beds to 4','Find a bed and reserve it','Accept a bed request','How many beds are available at an unknown hospital?'])('does not override other queries: %s',q=>{
  expect(isIviBedRecommendationQuestion(q)).toBe(false);
});
test.each([true,false])('verified manual route only for authorized Beds access (%s)',async allowed=>{
  const previous=globalThis.IS_REACT_ACT_ENVIRONMENT;globalThis.IS_REACT_ACT_ENVIRONMENT=true;
  const el=document.createElement('div');document.body.append(el);const root=createRoot(el);
  const profile=allowed?{id:'actor',role:'org_admin',organization_id:'own',organization_scope:{state:'ready',organizationId:'own',facilityIds:['site']}}:{id:'viewer',role:'viewer'};
  const onOpenWorkflow=jest.fn(),onFactualAsk=jest.fn(()=>false);
  const props={topics:getGuideTopics(profile,()=>true,false),profile,pathname:'/',onOpenWorkflow,onFactualAsk};
  try {
    await act(async()=>root.render(<GroundedGuidePanel {...props}/>));
    const input=el.querySelector('textarea');
    await act(async()=>{Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype,'value').set.call(input,'How many beds are available right now?');input.dispatchEvent(new Event('input',{bubbles:true}));});
    await act(async()=>el.querySelector('button[aria-label="Send message"]').click());
    expect(el.textContent).toContain('Bed availability unverified');
    expect(el.textContent).toContain('Unverified doesn’t mean zero.');
    expect(el.textContent.includes('Manage bed capacity')).toBe(allowed);
    expect(onOpenWorkflow).not.toHaveBeenCalled();
    await act(async()=>root.render(<GroundedGuidePanel key="initial" {...props} initialQuestion="Find an available ICU bed"/>));
    expect(el.textContent).toContain('Bed availability unverified');
    expect(el.textContent.includes('Manage bed capacity')).toBe(allowed);
    expect(onOpenWorkflow).not.toHaveBeenCalled();
  } finally {
    await act(async()=>root.unmount());el.remove();globalThis.IS_REACT_ACT_ENVIRONMENT=previous;
  }
});
