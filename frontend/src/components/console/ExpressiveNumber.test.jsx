import React,{act} from 'react';
import {createRoot} from 'react-dom/client';
import {ExpressiveNumber} from './ExpressiveNumber';
test('renders only real digits synchronously and preserves unchanged places',()=>{
  globalThis.IS_REACT_ACT_ENVIRONMENT=true;
  const host=document.createElement('div');const root=createRoot(host);
  try{
    act(()=>root.render(<ExpressiveNumber value="123"/>));
    const before=Array.from(host.querySelectorAll('[data-expressive-digit]'));
    expect(host.textContent).toBe('123');
    expect(host.firstChild.getAttribute('aria-label')).toBe('123');
    act(()=>root.render(<ExpressiveNumber value="124"/>));
    const after=Array.from(host.querySelectorAll('[data-expressive-digit]'));
    expect(host.textContent).toBe('124');
    expect(after[0]).toBe(before[0]);expect(after[1]).toBe(before[1]);expect(after[2]).not.toBe(before[2]);
  }finally{act(()=>root.unmount());delete globalThis.IS_REACT_ACT_ENVIRONMENT;}
});
