import React from 'react';
import {createRoot} from 'react-dom/client';
import {act} from 'react-dom/test-utils';
import {HospitalBedWorkspace} from './HospitalBedWorkspace';

let host,root;
const props={ hospital:{id:'hospital-a',name:'Northside',icu_beds_available:1}, availability:{total:10,available:4,unavailable:6,inconsistent:false},activeReservations:[{id:'a',hospital_id:'hospital-a',service_type:'bed',status:'accepted',specialty:'ICU',display_id:'BED-A'} ,{id:'b',hospital_id:'hospital-b',service_type:'bed',status:'arrived',display_id:'OTHER'}],loadingReservations:false,embedded:true,wide:false,onConfigure:jest.fn(),onConfigureWait:jest.fn() };
beforeEach(async()=>{globalThis.IS_REACT_ACT_ENVIRONMENT=true;host=document.createElement('div');document.body.appendChild(host);root=createRoot(host);await act(async()=>root.render(<HospitalBedWorkspace {...props}/>));});
afterEach(async()=>{await act(async()=>root.unmount());host.remove();delete globalThis.IS_REACT_ACT_ENVIRONMENT;});
const button=(text)=>Array.from(host.querySelectorAll('button')).find(b=>b.textContent.includes(text));
const click=async(text)=>{expect(button(text)).toBeTruthy();await act(async()=>button(text).click());};
test('one tap opens category detail and Back restores Beds without invoking a write',async()=>{
 await click('ICU beds');
 expect(host.querySelector('h2').textContent).toBe('ICU beds');
 expect(host.textContent).toContain('Total capacityNot reported');
 expect(host.textContent).not.toContain('Choose another category');
 expect(button('Next')).toBeUndefined();
 expect(button('Reservations')).toBeTruthy();
 expect(props.onConfigure).not.toHaveBeenCalled();
 await click('Back');
 expect(host.querySelector('h2').textContent).toBe('Beds');
 expect(button('Configure capacity')).toBeTruthy();
});
test('all-bed reservations are scoped and Back restores the category, then Beds',async()=>{
 await click('All beds');
 await click('Reservations');
 expect(host.querySelector('h2').textContent).toBe('Reservations');
 expect(host.textContent).toContain('BED-A');
 expect(host.textContent).not.toContain('OTHER');
 await click('Back');
 expect(host.querySelector('h2').textContent).toBe('All beds');
 await click('Back');
 expect(host.querySelector('h2').textContent).toBe('Beds');
});

test('category-specific reservations stay scoped and return to the same category',async()=>{
 await click('ICU beds');await click('Reservations');
 expect(host.textContent).toContain('BED-A');expect(host.textContent).not.toContain('OTHER');
 await click('Back');expect(host.querySelector('h2').textContent).toBe('ICU beds');await click('Back');
 await click('Standard beds');await click('Reservations');expect(host.textContent).not.toContain('BED-A');expect(host.textContent).toContain('No active bed reservations');
});
