import React, {act} from 'react';
import {createRoot} from 'react-dom/client';
import {MobileRequestRow, MobileEmergencyList} from './MobileEmergencyList';
import {formatRequestListTimestamp} from '../../../utils/requestDisplay';
jest.mock('../../../hooks/useFeedback',()=>({useFeedback:()=>({triggerFromEvent:jest.fn()})}));

test.each([['cash','pending','pending_approval'],['cash','paid','accepted'],['card','paid','completed'],['wallet','paid','cancelled']])('compact request row carries %s identity and lifecycle marker (%s)',(method,paymentStatus,status)=>{
  globalThis.IS_REACT_ACT_ENVIRONMENT=true;
  const host=document.createElement('div');document.body.appendChild(host);const root=createRoot(host);
  const request={id:'r1',patient_name:'Demo Patient',hospital_name:'Northside Hospital',service_type:'ambulance',payment_method:method,payment_status:paymentStatus,status,created_at:'2026-12-24T05:00:00Z'};
  const open=jest.fn();
  try {
    act(()=>root.render(<MobileRequestRow request={request} onOpen={open}/>));
    const row=host.querySelector('[data-mobile-request-row]');
    expect(row.querySelector('[data-spatial-record-glyph=request]')).not.toBeNull();
    expect(row.querySelector('.spatial-identity').style.background).toBe('transparent');
    const marker=row.querySelector(`[data-orb-status="${status}"]`);
    expect(marker).not.toBeNull();
    expect(marker.className).toContain('bg-inherit');
    expect(marker.parentElement.className).toContain(status==='pending_approval'?'text-destructive':status==='accepted'?'text-cyan-700':status==='completed'?'text-emerald-700':'text-muted-foreground');
    expect(marker.className).toContain(status==='pending_approval'?'text-destructive':status==='accepted'?'text-cyan-700':status==='completed'?'text-emerald-700':'text-muted-foreground');
    const glyph=row.querySelector(`[data-request-payment="${method}"]`);
    expect(glyph).not.toBeNull();
    expect(row.querySelector('[data-request-timestamp]').contains(glyph)).toBe(false);
    expect(glyph.getAttribute("class")).toContain(method==="cash"?"text-emerald-600":"text-muted-foreground");
    expect(row.querySelector('[data-request-time]').textContent).toMatch(/\d{2}:\d{2}/);
    expect(row.querySelector('[data-request-day]').textContent).toBeTruthy();
    expect(row.querySelector('[data-clc-subtext]').contains(row.querySelector('[data-request-time]'))).toBe(true);
    expect(row.querySelector('[data-clc-subtext]').contains(row.querySelector('[data-request-day]'))).toBe(true);
    expect(row.querySelector('[data-request-status]')).toBeNull();
    expect(row.querySelector('[data-row-trailing-value]')).toBeNull();
    expect(row.querySelector('[data-clc-subtext]').className).toContain('text-muted-foreground');
    expect(row.querySelector('.lucide-chevron-right')).toBeNull();
    expect(row.querySelectorAll('p')).toHaveLength(2);
    expect(row.querySelectorAll('.fading-text')).toHaveLength(2);
    expect(row.querySelector('.truncate')).toBeNull();
    expect(row.textContent).not.toContain('Northside Hospital');
    expect(row.textContent).not.toContain('Needs attention');
    if(status==='pending_approval')expect(row.getAttribute('aria-label')).toContain('Needs attention');
    expect(row.getAttribute('aria-label')).toContain('Northside Hospital');
    expect(row.getAttribute('aria-label')).toContain('Ambulance');
    act(()=>row.dispatchEvent(new MouseEvent('click',{bubbles:true})));expect(open).toHaveBeenCalledWith(request);
  } finally {act(()=>root.unmount());host.remove();delete globalThis.IS_REACT_ACT_ENVIRONMENT;}
});

test('date and time remain distinct, local and day aware',()=>{
  const now=new Date(2026,11,25,12);const yesterday=new Date(2026,11,24,5);
  expect(formatRequestListTimestamp(yesterday,now)).toEqual({time:'05:00',day:'Yesterday'});
  expect(formatRequestListTimestamp(null,now)).toEqual({time:'—',day:'No date'});
  expect(formatRequestListTimestamp(now,now)).toEqual({time:'12:00',day:'Today'});
});

test('recorded urgency remains accessible without repetitive scan subtext',()=>{
  globalThis.IS_REACT_ACT_ENVIRONMENT=true;
  const host=document.createElement('div');document.body.appendChild(host);const root=createRoot(host);
  const request={id:'r1',patient_name:'Demo Patient',hospital_name:'Northside Hospital',service_type:'ambulance',status:'in_progress',patient_snapshot:{triage:{progress:{severityBand:'urgent'}}}};
  try{
    act(()=>root.render(<MobileRequestRow request={request} onOpen={()=>{}}/>));
    expect(host.textContent).not.toMatch(/reported urgent/i);
    expect(host.querySelector('[data-mobile-request-row]').getAttribute('aria-label')).toContain('reported Urgent');
    act(()=>root.render(<MobileRequestRow request={{...request,status:'completed'}} onOpen={()=>{}}/>));
    expect(host.textContent).not.toContain('Reported urgent');
  }finally{act(()=>root.unmount());host.remove();delete globalThis.IS_REACT_ACT_ENVIRONMENT;}
});

test('a long patient identity and older date remain intact in accessible values while the timestamp is subordinate to the identity',()=>{
  globalThis.IS_REACT_ACT_ENVIRONMENT=true;const host=document.createElement('div');document.body.appendChild(host);const root=createRoot(host);
  const request={id:'long',patient_name:'Synthetic Alexandria Theodora Montgomery-Wellington',hospital_name:'Northside Hospital',service_type:'bed',payment_method:'cash',payment_status:'pending',status:'pending_approval',created_at:'2023-12-31T12:00:00Z'};
  try{act(()=>root.render(<MobileRequestRow request={request} onOpen={()=>{}}/>));const row=host.querySelector('[data-mobile-request-row]');expect(row.getAttribute('aria-label')).toContain(request.patient_name);expect(row.querySelector('.fading-text').textContent).toBe(request.patient_name);expect(row.querySelector('[data-request-time]').textContent).toMatch(/\d{2}:\d{2}/);expect(row.querySelector('[data-request-day]').textContent).toMatch(/(?:20)?23/);expect(row.querySelectorAll('p')).toHaveLength(2);}finally{act(()=>root.unmount());host.remove();delete globalThis.IS_REACT_ACT_ENVIRONMENT;}
});

test('the shared request CLC uses latest activity instead of original creation',()=>{
  globalThis.IS_REACT_ACT_ENVIRONMENT=true;
  const host=document.createElement('div');document.body.appendChild(host);const root=createRoot(host);
  const today=new Date();today.setHours(13,32,0,0);
  const request={id:'activity',patient_name:'Synthetic Patient',status:'accepted',service_type:'bed',created_at:'2023-12-31T12:00:00Z',updated_at:today.toISOString()};
  try{
    act(()=>root.render(<MobileRequestRow request={request} onOpen={()=>{}}/>));
    const row=host.querySelector('[data-mobile-request-row]');
    expect(row.querySelector('[data-request-time]').textContent).toBe('13:32');
    expect(row.querySelector('[data-request-day]').textContent).toBe('Today');
    expect(request.created_at).toBe('2023-12-31T12:00:00Z');
  }finally{act(()=>root.unmount());host.remove();delete globalThis.IS_REACT_ACT_ENVIRONMENT;}
});

test('a supplied patient photo takes precedence over the decorative glyph and retains the lifecycle marker',()=>{
  globalThis.IS_REACT_ACT_ENVIRONMENT=true;
  const host=document.createElement('div'); document.body.appendChild(host); const root=createRoot(host);
  const request={id:'photo',patient_name:'Photo Patient',patient_snapshot:{avatar:'https://example.invalid/demo.png'},status:'accepted',service_type:'bed'};
  try {
    act(()=>root.render(<MobileRequestRow request={request} onOpen={()=>{}}/>));
    const row=host.querySelector('[data-mobile-request-row]');
    expect(row.querySelector('[data-spatial-record-glyph=request]')).toBeNull();
    expect(row.querySelector('.identity-orb')).not.toBeNull();
    expect(row.querySelector('[data-orb-status=accepted]')).not.toBeNull();
  } finally {act(()=>root.unmount());host.remove();delete globalThis.IS_REACT_ACT_ENVIRONMENT;}
});

test('only the same actual local-day group suppresses the repeated day, with full accessible timestamp',()=>{
  globalThis.IS_REACT_ACT_ENVIRONMENT=true;
  const host=document.createElement('div');document.body.appendChild(host);const root=createRoot(host);
  const today=new Date();today.setHours(13,32,0,0);
  const request={id:'grouped',patient_name:'Grouped Patient',status:'completed',service_type:'bed',created_at:today.toISOString()};
  try{
    act(()=>root.render(<MobileRequestRow request={request} groupDay="Today" onOpen={()=>{}}/>));
    const row=host.querySelector('[data-mobile-request-row]');
    expect(row.querySelector('[data-request-day]')).toBeNull();
    expect(row.querySelector('[data-request-timestamp]').textContent).toBe('13:32');
    expect(row.getAttribute('aria-label')).toContain(today.toLocaleString());
    act(()=>root.render(<MobileRequestRow request={request} groupDay="Yesterday" onOpen={()=>{}}/>));
    expect(row.querySelector('[data-request-day]').textContent).toBe('Today');
    act(()=>root.render(<MobileRequestRow request={request} onOpen={()=>{}}/>));
    expect(row.querySelector('[data-request-day]').textContent).toBe('Today');
  }finally{act(()=>root.unmount());host.remove();delete globalThis.IS_REACT_ACT_ENVIRONMENT;}
});

test('successful empty requests distinguish absence from a load failure and filter exclusion',()=>{
  globalThis.IS_REACT_ACT_ENVIRONMENT=true;
  const host=document.createElement('div');document.body.appendChild(host);const root=createRoot(host);
  const base={controller:{selectedIdSet:new Set(),displayItems:[],kpis:[]},heading:()=>null,groupedList:null,loading:false,kpiFilter:'all',filters:{}};
  try{
    act(()=>root.render(<MobileEmergencyList {...base}/>));
    expect(host.textContent).toContain('New requests will appear here.');
    expect(host.textContent).not.toContain('No data available right now.');
    act(()=>root.render(<MobileEmergencyList {...base} loadError="synthetic failure"/>));
    expect(host.textContent).toContain('Requests did not load');
    expect(host.textContent).not.toContain('New requests will appear here.');
    act(()=>root.render(<MobileEmergencyList {...base} filters={{search:'nothing'}}/>));
    expect(host.textContent).toContain('Clear Search');
    expect(host.textContent).not.toContain('New requests will appear here.');
  }finally{act(()=>root.unmount());host.remove();delete globalThis.IS_REACT_ACT_ENVIRONMENT;}
});
