import React,{act} from 'react';
import {createRoot} from 'react-dom/client';
import {FeedbackProvider} from '../../../contexts/FeedbackContext';
import {WorkflowTapButton} from './WorkflowTapButton';
import {ConfirmedActionCard} from '../../console/ConfirmedActionCard';

describe('workflow uses the existing iVisit feedback provider',()=>{
  let host,root;
  beforeEach(()=>{globalThis.IS_REACT_ACT_ENVIRONMENT=true;host=document.createElement('div');document.body.appendChild(host);root=createRoot(host);});
  afterEach(()=>{act(()=>root.unmount());host.remove();delete globalThis.IS_REACT_ACT_ENVIRONMENT;});
  const bursts=()=>document.querySelectorAll('[data-feedback-layer="sheet"] [data-feedback-burst]');
  it('acknowledges row pointerdown once, before navigation, and keyboard activation once',()=>{
    const onClick=jest.fn();
    act(()=>root.render(<FeedbackProvider><div data-modal-shell="true"><WorkflowTapButton row onClick={onClick}>Open record</WorkflowTapButton></div></FeedbackProvider>));
    const button=host.querySelector('button');
    act(()=>button.dispatchEvent(new MouseEvent('pointerdown',{bubbles:true,button:0,clientX:12,clientY:12})));
    expect(bursts()).toHaveLength(1);
    expect(onClick).not.toHaveBeenCalled();
    act(()=>button.dispatchEvent(new MouseEvent('click',{bubbles:true,detail:1,button:0})));
    expect(bursts()).toHaveLength(1);expect(onClick).toHaveBeenCalledTimes(1);
    act(()=>button.dispatchEvent(new MouseEvent('click',{bubbles:true,detail:0})));
    expect(bursts()).toHaveLength(2);expect(onClick).toHaveBeenCalledTimes(2);
  });
  it('acknowledges the control and only emits success for a confirmed animated receipt',()=>{
    const onClick=jest.fn();
    function Case({confirmed=false,disabled=false}){return <FeedbackProvider><div data-modal-shell="true"><WorkflowTapButton disabled={disabled} onClick={onClick}>Confirm</WorkflowTapButton>{confirmed&&<ConfirmedActionCard title="Saved" detail="Confirmed"/>}</div></FeedbackProvider>}
    act(()=>root.render(<Case disabled/>));act(()=>host.querySelector('button').click());expect(bursts()).toHaveLength(0);expect(onClick).not.toHaveBeenCalled();
    act(()=>root.render(<Case/>));act(()=>host.querySelector('button').click());expect(bursts()).toHaveLength(1);expect(bursts()[0].dataset.feedbackBurst).toBe('click');
    act(()=>root.render(<Case confirmed/>));expect(bursts()).toHaveLength(2);expect(bursts()[1].dataset.feedbackBurst).toBe('success');
    act(()=>root.render(<Case confirmed/>));expect(bursts()).toHaveLength(2);
  });
});
