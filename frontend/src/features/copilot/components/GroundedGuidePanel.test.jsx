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
  const click=label=>{const button=[...element.querySelectorAll('button')].find(node=>node.textContent.trim()===label);expect(button).toBeDefined();button.click();};
  try{
    await act(async()=>root.render(<GroundedGuidePanel topics={getGuideTopics({id:'actor',role:'org_admin'},()=>true,true)} pathname="/hospitals" onOpenWorkflow={onOpenWorkflow}/>));
    expect(element.textContent).not.toContain('Review payments');
    await act(async()=>click('All guides'));
    expect(element.textContent).toContain('Review payments');
    await act(async()=>click('Show fewer guides'));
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
