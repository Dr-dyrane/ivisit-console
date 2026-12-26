import React,{act} from 'react';
import {createRoot} from 'react-dom/client';
import {HospitalOverview} from './HospitalOverview';
test('management entry exposes independent read and authorized edit categories',async()=>{
  globalThis.IS_REACT_ACT_ENVIRONMENT=true;
  const host=document.createElement('div');document.body.appendChild(host);const root=createRoot(host);const select=jest.fn(),fleet=jest.fn();
  await act(async()=>root.render(<HospitalOverview availability={{available:4,total:12}} fleet={3} hospital={{verified:true,address:'Long address, not an overview subtitle'}} canManage onSelect={select} onFleet={fleet}/>));
  expect([...host.querySelectorAll('[data-visual-role="workflow-row-label"]')].map(e=>e.textContent)).toEqual(['Bed availability','Ambulances','Services and pricing','Facility details','Location and contacts','Record and verification']);
  expect([...host.querySelectorAll('[data-row-trailing-value]')].map(e=>e.textContent)).toEqual(['4 available','3','Verified']);
  expect(host.querySelectorAll('[data-visual-role="workflow-row-detail"]')).toHaveLength(0);
  expect(host.textContent).not.toContain('Long address');
  const button = label=>Array.from(host.querySelectorAll('button')).find(b=>b.textContent.includes(label));
  for(const [label,id] of [['Bed availability','beds'],['Services and pricing','pricing'],['Facility details','information'],['Location and contacts','location'],['Record and verification','system']]){await act(async()=>button(label).click());expect(select).toHaveBeenLastCalledWith(id);}
  await act(async()=>button('Ambulances').click());expect(fleet).toHaveBeenCalledTimes(1);
  await act(async()=>root.render(<HospitalOverview availability={{available:4,total:12}} fleet={3} canManage={false} onSelect={select} onFleet={fleet}/>));expect(button('Services and pricing')).toBeUndefined();expect(button('Ambulances')).toBeUndefined();expect(button('Location and contacts')).toBeTruthy();
  await act(async()=>root.unmount());host.remove();delete globalThis.IS_REACT_ACT_ENVIRONMENT;
});

test('retired overview stays historical even when passed management authority',async()=>{
  globalThis.IS_REACT_ACT_ENVIRONMENT=true;
  const host=document.createElement('div');document.body.appendChild(host);const root=createRoot(host);
  await act(async()=>root.render(<HospitalOverview availability={{available:4,total:12}} fleet={3} hospital={{retired_at:'2026-12-26T00:00:00Z'}} canManage onSelect={()=>{}} onFleet={()=>{}}/>));
  expect(host.textContent).toContain('Retired');
  expect(host.textContent).toContain('Historical record');
  expect(host.textContent).not.toContain('Bed availability');
  expect(host.textContent).not.toContain('Ambulances');
  expect(host.textContent).not.toContain('Services and pricing');
  expect(host.textContent).toContain('Facility details');
  await act(async()=>root.unmount());host.remove();delete globalThis.IS_REACT_ACT_ENVIRONMENT;
});
