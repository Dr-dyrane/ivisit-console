import React, {act} from 'react';
import {createRoot} from 'react-dom/client';
import {MobileRequestRow} from './MobileEmergencyList';
import {formatRequestListTimestamp} from '../../../utils/requestDisplay';
jest.mock('../../../hooks/useFeedback',()=>({useFeedback:()=>({triggerFromEvent:jest.fn()})}));

test.each([['cash','pending','banknote','pending_approval'],['cash','paid','banknote','accepted'],['card','paid','credit-card','completed'],['wallet','paid','wallet','cancelled']])('compact request row carries %s identity and lifecycle marker (%s)',(method,paymentStatus,glyph,status)=>{
  globalThis.IS_REACT_ACT_ENVIRONMENT=true;
  const host=document.createElement('div');document.body.appendChild(host);const root=createRoot(host);
  const request={id:'r1',patient_name:'Demo Patient',hospital_name:'Northside Hospital',service_type:'ambulance',payment_method:method,payment_status:paymentStatus,status,created_at:'2026-12-24T05:00:00Z'};
  const open=jest.fn();
  try {
    act(()=>root.render(<MobileRequestRow request={request} onOpen={open}/>));
    const row=host.querySelector('[data-mobile-request-row]');
    expect(row.querySelector(`[data-orb-status="${status}"]`)).not.toBeNull();
    expect(row.querySelector(`[data-request-payment="${method}"].lucide-${glyph}`)).not.toBeNull();
    expect(row.querySelector('[data-request-timestamp]').children).toHaveLength(2);
    expect(row.querySelectorAll('p')).toHaveLength(2);
    expect(row.textContent).not.toContain('Needs attention');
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
