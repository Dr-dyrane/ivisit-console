import React,{act} from 'react';
import {createRoot} from 'react-dom/client';
import {InfoDisclosure} from './InfoDisclosure';
test('secondary information is initially collapsed and remains available',async()=>{
  globalThis.IS_REACT_ACT_ENVIRONMENT=true;
  const host=document.createElement('div');document.body.appendChild(host);const root=createRoot(host);
  await act(async()=>root.render(<InfoDisclosure label="More facility information"><button>Copy ID</button></InfoDisclosure>));
  const d=host.querySelector('details');expect(d.open).toBe(false);expect(d.querySelector('summary').textContent).toBe('More facility information');
  await act(async()=>d.querySelector('summary').click());expect(d.open).toBe(true);expect(d.querySelector('button').textContent).toBe('Copy ID');
  await act(async()=>root.unmount());host.remove();delete globalThis.IS_REACT_ACT_ENVIRONMENT;
});
