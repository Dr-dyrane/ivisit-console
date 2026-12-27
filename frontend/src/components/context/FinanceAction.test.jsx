import React, { act } from 'react';
import {createRoot} from 'react-dom/client';
import { Mail } from 'lucide-react';
import {FinanceAction} from './FinanceAction';

jest.mock('../../hooks/useFeedback',()=>({useFeedback:()=>({triggerFromEvent:jest.fn()})}));
test('gated command rows are inert while authorized rows retain a caret and handler',()=>{
 globalThis.IS_REACT_ACT_ENVIRONMENT=true;
 const host=document.createElement('div');document.body.appendChild(host);const root=createRoot(host);const gated=jest.fn(),open=jest.fn();
 try{
  act(()=>root.render(<><FinanceAction icon={Mail} label="Email" unavailable reason="Not available" onClick={gated}/><FinanceAction icon={Mail} label="Stats" onClick={open}/></>));
  const disabled=host.querySelector('[aria-label=Email]'),available=host.querySelector('[aria-label=Stats]');
  expect(disabled.disabled).toBe(true);expect(disabled.querySelector('.lucide-chevron-right')).toBeNull();
  expect(available.querySelector('.lucide-chevron-right')).not.toBeNull();
  act(()=>disabled.click());expect(gated).not.toHaveBeenCalled();
  act(()=>available.click());expect(open).toHaveBeenCalledTimes(1);
 }finally{act(()=>root.unmount());host.remove();delete globalThis.IS_REACT_ACT_ENVIRONMENT;}
});

test('inline map controls retain their chooser, selected meta and no navigation caret',()=>{
 globalThis.IS_REACT_ACT_ENVIRONMENT=true;
 const host=document.createElement('div');host.setAttribute('role','dialog');document.body.appendChild(host);const root=createRoot(host);
 const handler=jest.fn(),close=jest.fn();window.addEventListener('closeMobileMenu',close);
 try{
  act(()=>root.render(<FinanceAction icon={Mail} label="All" handoff={false} chevron={false} selected meta={0} onClick={handler}/>));
  const row=host.querySelector('[data-quick-action-row]');
  expect(row.getAttribute('aria-pressed')).toBe('true');expect(row.textContent).toContain('0');expect(row.querySelector('.lucide-chevron-right')).toBeNull();
  act(()=>row.click());expect(handler).toHaveBeenCalledTimes(1);expect(close).not.toHaveBeenCalled();
 }finally{window.removeEventListener('closeMobileMenu',close);act(()=>root.unmount());host.remove();delete globalThis.IS_REACT_ACT_ENVIRONMENT;}
});
