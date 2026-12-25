import React,{act} from 'react';
import {createRoot} from 'react-dom/client';
import {HospitalBedActivityCard, projectRecentBedActivity} from './HospitalBedActivityCard';

const now=Date.parse('2026-12-24T03:00:00Z');
const row={id:'r1',hospital_id:'h1',service_type:'bed',status:'accepted',updated_at:'2026-12-24T02:55:00Z',patient_name:'Private person'};
test('reports only recent exact-facility bed updates, not invented admissions or patient details',()=>{
 const data=projectRecentBedActivity([row], 'h1',now);
 expect(data).toMatchObject({title:'Bed request updated',status:'Accepted'});
 expect(JSON.stringify(data)).not.toContain('Private person');
 expect(projectRecentBedActivity([row],'other',now)).toBeNull();
 expect(projectRecentBedActivity([{...row,updated_at:'2026-12-20'}],'h1',now)).toBeNull();
 expect(projectRecentBedActivity([{...row,status:'arrived',patient_acknowledged_arrival_at:'2026-12-24T02:59:00Z'}],'h1',now)).toMatchObject({title:'Arrival confirmed'});
});
test('dismisses one update without mutating reservations; later event can appear',async()=>{
 globalThis.IS_REACT_ACT_ENVIRONMENT=true;const host=document.createElement('div');document.body.appendChild(host);const root=createRoot(host);
 const view=jest.fn();const activity=projectRecentBedActivity([row],'h1',now);
 try{
   await act(async()=>root.render(<HospitalBedActivityCard activity={activity} onView={view}/>));
   await act(async()=>host.querySelector('button[aria-label="Dismiss update"]').click());
   expect(host.textContent).toBe('');
   await act(async()=>root.render(<HospitalBedActivityCard activity={{...activity,key:'another'}} onView={view}/>));
   expect(host.textContent).toContain('Bed request updated');
   await act(async()=>Array.from(host.querySelectorAll('button')).find(b=>b.textContent==='View reservations').click());
   expect(view).toHaveBeenCalledTimes(1);
 }finally{await act(async()=>root.unmount());host.remove();delete globalThis.IS_REACT_ACT_ENVIRONMENT;}
});
test('controlled dismissal survives a remount and only suppresses the same event',async()=>{
 globalThis.IS_REACT_ACT_ENVIRONMENT=true;const host=document.createElement('div');document.body.appendChild(host);const root=createRoot(host);
 const activity=projectRecentBedActivity([row],'h1',now);const onDismiss=jest.fn();
 try{
   await act(async()=>root.render(<HospitalBedActivityCard activity={activity} onDismiss={onDismiss}/>));
   await act(async()=>host.querySelector('button[aria-label="Dismiss update"]').click());
   expect(onDismiss).toHaveBeenCalledWith(activity.key);
   await act(async()=>root.render(null));
   await act(async()=>root.render(<HospitalBedActivityCard activity={activity} dismissedKey={activity.key} onDismiss={onDismiss}/>));
   expect(host.textContent).toBe('');
   await act(async()=>root.render(<HospitalBedActivityCard activity={{...activity,key:'new'}} dismissedKey={activity.key} onDismiss={onDismiss}/>));
   expect(host.textContent).toContain('Bed request updated');
 }finally{await act(async()=>root.unmount());host.remove();delete globalThis.IS_REACT_ACT_ENVIRONMENT;}
});

test('retains activity context but suppresses competing actions while a focused task is open',async()=>{
 globalThis.IS_REACT_ACT_ENVIRONMENT=true;const host=document.createElement('div');document.body.appendChild(host);const root=createRoot(host);
 const activity=projectRecentBedActivity([row],'h1',now);const view=jest.fn();
 try{
   await act(async()=>root.render(<HospitalBedActivityCard activity={activity} onView={view} contextOnly/>));
   expect(host.textContent).toContain('Bed request updated');expect(host.querySelector('button')).toBeNull();expect(host.querySelector('[data-bed-activity-card]').className).toContain('bg-emerald-500/10');expect(host.querySelector('[data-bed-activity-card] p:nth-of-type(2)').className).toContain('text-emerald-800');
   await act(async()=>root.render(<HospitalBedActivityCard activity={activity} onView={view}/>));
   expect(host.querySelectorAll('button')).toHaveLength(2);
 }finally{await act(async()=>root.unmount());host.remove();delete globalThis.IS_REACT_ACT_ENVIRONMENT;}
});

test('recent bed event carries the actual selected category and distinct identity orb',async()=>{
 globalThis.IS_REACT_ACT_ENVIRONMENT=true;const host=document.createElement('div');document.body.appendChild(host);const root=createRoot(host);
 try{
   const activity=projectRecentBedActivity([{...row,bed_type:'icu'}],'h1',now);
   expect(activity).toMatchObject({category:'icu',title:'ICU bed request'});
   await act(async()=>root.render(<HospitalBedActivityCard activity={activity}/>));
   expect(host.querySelector('[data-bed-request-identity="icu"] svg.lucide-heart-pulse')).toBeTruthy();
 }finally{await act(async()=>root.unmount());host.remove();delete globalThis.IS_REACT_ACT_ENVIRONMENT;}
});
