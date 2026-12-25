import React, { act } from 'react';
import { createRoot } from 'react-dom/client';
import { EmergencyPanel } from './EmergencyPanel';

const mockNavigate=jest.fn();
jest.mock('react-router-dom',()=>({useNavigate:()=>mockNavigate}));
// The approved shared request row has its own detailed geometry/identity tests.
jest.mock('../mobile/requests/MobileEmergencyList',()=>({
  MobileRequestRow:({request,onOpen,dataAttr})=><button type="button" {...{[dataAttr]:request.id}} onClick={()=>onOpen(request)}>{request.patient_name}</button>,
}));
jest.mock('../mobile/canon/Tap',()=>({TapCard:({children,...props})=><button type="button" {...props}>{children}</button>}));
jest.mock('../mobile/canon/GroupedList',()=>({
  GroupPanel:({label,count,children})=><section aria-label={label} data-count={count}>{children}</section>,
  Hairline:()=>null,
  ROW_IDENTITY_TONES:{primary:'primary',muted:'muted',warning:'warning',danger:'danger',success:'success'},
}));

describe('Requests quick actions',()=>{
  let host,root;
  const events=['openEmergencyModal','openAnalyticsModal','openFilters','closeMobileMenu','closeContextPanel'];
  let spies;
  const recent=Array.from({length:6},(_,i)=>({id:'req-'+i,patient_name:'Patient '+i,status:'pending_approval',service_type:'bed',display_id:'RQ-'+i}));
  const render=context=>act(async()=>root.render(<EmergencyPanel requestContext={context}/>));
  const button=name=>host.querySelector('button[aria-label="'+name+'"]');
  beforeEach(()=>{
    globalThis.IS_REACT_ACT_ENVIRONMENT=true;
    host=document.createElement('div');document.body.appendChild(host);root=createRoot(host);
    spies=Object.fromEntries(events.map(e=>[e,jest.fn()]));for(const e of events)window.addEventListener(e,spies[e]);mockNavigate.mockReset();
  });
  afterEach(async()=>{
    for(const e of events)window.removeEventListener(e,spies[e]);
    await act(async()=>root.unmount());host.remove();delete globalThis.IS_REACT_ACT_ENVIRONMENT;
  });
  it('offers a single role-gated create, stats and filters and hands off to route receivers',async()=>{
    await render({canCreate:true,stats:{total:6},recent,count:6});
    for(const [name,event] of [['New request','openEmergencyModal'],['Stats','openAnalyticsModal'],['Filters','openFilters']]){
      expect(host.querySelectorAll('button[aria-label="'+name+'"]')).toHaveLength(1);
      await act(async()=>button(name).click());
      expect(spies[event]).toHaveBeenCalledTimes(1);
    }
    await render({canCreate:false,stats:null,recent:[],count:0});
    expect(button('New request')).toBeNull();expect(button('Stats').disabled).toBe(true);
    expect(button('Filters').disabled).toBe(false);
    expect(host.textContent).not.toContain('Requests overview');
  });
  it('dismisses the actual chooser before acquiring the next modal chrome lock',async()=>{
    host.setAttribute('role','dialog');
    await render({canCreate:true,stats:{total:6},recent,count:6});
    await act(async()=>{button('Stats').click();button('Stats').click();});
    expect(spies.closeMobileMenu).toHaveBeenCalledTimes(1);
    expect(spies.openAnalyticsModal).not.toHaveBeenCalled();
    await act(async()=>{host.remove();await new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)));});
    expect(spies.openAnalyticsModal).toHaveBeenCalledTimes(1);
  });
  it('caps the published records, opens the exact scoped target and closes the chooser',async()=>{
    await render({canCreate:false,stats:{total:6},recent,count:6});
    const rows=host.querySelectorAll('[data-request-panel-row]');
    expect(rows).toHaveLength(4);expect(rows[2].textContent).toContain('Patient 2');
    await act(async()=>rows[2].click());
    expect(mockNavigate).toHaveBeenCalledWith('/emergencies?id=req-2');
    expect(spies.closeMobileMenu).toHaveBeenCalledTimes(1);expect(spies.closeContextPanel).toHaveBeenCalledTimes(1);
    await act(async()=>button('View list').click());
    expect(mockNavigate).toHaveBeenCalledTimes(1);expect(spies.closeContextPanel).toHaveBeenCalledTimes(2);
  });
  it('does not expose placeholder or failed-scope rows, count, or absent receivers',async()=>{
    await render({loading:true,recent,count:6});
    expect(host.querySelectorAll('[data-request-panel-row]')).toHaveLength(0);
    expect(host.querySelector('[aria-label="Requests in this view"]').getAttribute('data-count')).toBeNull();
    await render({errorMessage:'offline',recent,count:6});
    expect(host.querySelectorAll('[data-request-panel-row]')).toHaveLength(0);
    expect(host.querySelector('[role="status"]').textContent).toContain('could not refresh');
    await render(null);
    expect(button('Stats').disabled).toBe(true);expect(button('Filters').disabled).toBe(true);
  });
});
