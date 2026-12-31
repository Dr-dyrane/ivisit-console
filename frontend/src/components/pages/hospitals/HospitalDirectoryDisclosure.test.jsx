import React,{act} from 'react';
import {createRoot} from 'react-dom/client';
import {HospitalDirectoryDisclosure} from './HospitalDirectoryDisclosure';
describe('Hospital directory two-state presentation',()=>{
 let host,root;
 beforeEach(()=>{globalThis.IS_REACT_ACT_ENVIRONMENT=true;host=document.createElement('div');document.body.append(host);root=createRoot(host)});
 afterEach(async()=>{await act(async()=>root.unmount());host.remove();delete globalThis.IS_REACT_ACT_ENVIRONMENT});
 it('keeps the tools inert when closed, preserves draft, and returns focus after Escape',async()=>{
  await act(async()=>root.render(<HospitalDirectoryDisclosure headline="2 of 5 facilities marked available" lead={{label:'1 hospital full',tone:'danger'}} hasFilter>
   <input aria-label="Search hospitals" defaultValue="Hemet"/><button>Filter</button>
  </HospitalDirectoryDisclosure>));
  const tools=host.querySelector('.hospital-tools-layer'),summary=host.querySelector('.hospital-summary-layer'),toggle=host.querySelector('.hospital-disclosure-toggle');
  expect(tools.hasAttribute('inert')).toBe(true);expect(summary.querySelector('.hospital-expressive-number').textContent).toBe('2');
  expect(summary.querySelector('.hospital-expressive-label').textContent).toBe('of 5 facilities marked available');
  await act(async()=>toggle.click());expect(tools.hasAttribute('inert')).toBe(false);expect(summary.hasAttribute('inert')).toBe(true);
  const input=tools.querySelector('input');input.value='Cedar';
  await act(async()=>input.dispatchEvent(new KeyboardEvent('keydown',{key:'Escape',bubbles:true})));
  expect(tools.hasAttribute('inert')).toBe(true);expect(document.activeElement).toBe(toggle);
  await act(async()=>toggle.click());expect(input.value).toBe('Cedar');
 });
 it('does not invent a zero when availability is unknown',async()=>{
  await act(async()=>root.render(<HospitalDirectoryDisclosure headline="Review facility availability" lead={{label:'Availability unknown',tone:'muted'}}/>));
  expect(host.querySelector('.hospital-expressive-number')).toBeNull();
  expect(host.querySelector('.hospital-summary-layer h1').textContent).toBe('Review facility availability');
 });
});

describe('Focused Find navigation',()=>{
 it('keeps Stats and Add independent, places filter by Done and preserves draft',async()=>{
  globalThis.IS_REACT_ACT_ENVIRONMENT=true;const host=document.createElement('div');document.body.append(host);const root=createRoot(host);
  const filter=jest.fn(),stats=jest.fn(),add=jest.fn();
  try{
   await act(async()=>root.render(<HospitalDirectoryDisclosure headline="2 of 5 facilities marked available" lead={{label:'1 hospital full',tone:'danger'}} onOpenFilters={filter} filtersActive onOpenStats={stats} addControl={<button onClick={add}>Add hospital</button>}>
    <input aria-label="Search hospitals" defaultValue="Cedar"/><div data-kpi-strip/>
   </HospitalDirectoryDisclosure>));
   const get=label=>host.querySelector('[aria-label="'+label+'"]');
   expect(get('Filter hospitals')).toBeNull();await act(async()=>get('Hospital stats').click());expect(stats).toHaveBeenCalledTimes(1);
   await act(async()=>host.querySelector('.hospital-disclosure-toggle').click());
   expect(get('Hospital stats')).toBeNull();expect(get('Filter hospitals').parentElement.contains(host.querySelector('.hospital-disclosure-toggle'))).toBe(true);
   expect(get('Filter hospitals').dataset.state).toBe('filtered');await act(async()=>get('Filter hospitals').click());expect(filter).toHaveBeenCalledTimes(1);
   expect(host.querySelector('input').nextElementSibling.hasAttribute('data-kpi-strip')).toBe(true);
   await act(async()=>host.querySelector('.hospital-disclosure-toggle').click());await act(async()=>host.querySelector('.hospital-disclosure-toggle').click());
   expect(host.querySelector('input').value).toBe('Cedar');
  }finally{await act(async()=>root.unmount());host.remove();delete globalThis.IS_REACT_ACT_ENVIRONMENT;}
 });
});
