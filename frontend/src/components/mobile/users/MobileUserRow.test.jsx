import React, {act} from 'react';
import {createRoot} from 'react-dom/client';
import {MobileUserRow} from './MobileUserRow';
jest.mock('../../../hooks/useFeedback',()=>({useFeedback:()=>({triggerFromEvent:jest.fn()})}));

const old = new Date(2020,0,15,12).toISOString();
const later = new Date(2020,0,16,12).toISOString();
describe('user compact list metadata',()=>{
  let host,root;
  beforeEach(()=>{globalThis.IS_REACT_ACT_ENVIRONMENT=true;host=document.createElement('div');document.body.appendChild(host);root=createRoot(host);});
  afterEach(()=>{act(()=>root.unmount());host.remove();delete globalThis.IS_REACT_ACT_ENVIRONMENT;});
  const render=(root, user, props={})=>act(()=>root.render(<MobileUserRow user={{id:'u1',full_name:'Demo User',...user}} onOpen={()=>{}} {...props}/>));
  test('missing photo uses accurate role art; actual photo retains initials fallback and marker',()=>{
    render(root,{role:'provider',provider_type:'driver',bvn_verified:true});
    let row=host.querySelector('[data-mobile-user-row]');
    expect(row.querySelector('[data-identity-artwork="driver"]')).not.toBeNull();
    expect(row.querySelector('[data-orb-status="verified"]')).not.toBeNull();
    render(root,{role:'provider',provider_type:'doctor',avatar_url:'/demo-patient.svg',bvn_verified:false});
    row=host.querySelector('[data-mobile-user-row]');
    expect(row.querySelector('[data-identity-artwork]')).toBeNull();
    expect(row.querySelector('[data-profile-orb]')).not.toBeNull();
    expect(row.querySelector('[data-orb-status="unverified"]')).not.toBeNull();
    expect(row.getAttribute('aria-label')).toContain('Doctor');
  });
  test('same-day joined and updated have one visible date, separate accurate accessible evidence, and retain a distinct provider persona',()=>{
    render(root,{role:'provider',provider_type:'driver',created_at:old,updated_at:old},{groupFactor:'role',groupKey:'provider'});
    const row=host.querySelector('[data-mobile-user-row]');
    expect(row.querySelector('[data-clc-subtext]').textContent).toBe('Driver');
    expect(row.querySelector('[data-row-trailing-value]').textContent).toBe('Updated Jan 15');
    expect(row.textContent.match(/Jan 15/g)).toHaveLength(1);
    expect(row.getAttribute('aria-label')).toContain('Updated Jan 15, 2020');
    expect(row.getAttribute('aria-label')).toContain('Joined Jan 15, 2020');
  });
  test('missing metadata is not a repeated filler; role is still available to an accessible reader',()=>{
    render(root,{role:'patient',created_at:null,updated_at:'invalid'},{groupFactor:'role',groupKey:'patient'});
    const row=host.querySelector('[data-mobile-user-row]');
    expect(row.querySelector('[data-clc-subtext]')).toBeNull();
    expect(row.querySelector('[data-row-trailing-value]')).toBeNull();
    expect(row.textContent).not.toContain('No update recorded');
    expect(row.getAttribute('aria-label')).toContain('Patient');
  });
  test('join fallback and preferred last sign-in are correctly labeled and search retains role context',()=>{
    render(root,{role:'patient',created_at:old,updated_at:null});
    let row=host.querySelector('[data-mobile-user-row]');
    expect(row.querySelector('[data-clc-subtext]').textContent).toBe('Patient');
    expect(row.querySelector('[data-row-trailing-value]').textContent).toBe('Joined Jan 15');
    render(root,{role:'provider',provider_type:'doctor',created_at:old,updated_at:old,last_sign_in_at:later},{preferLastSignIn:true});
    row=host.querySelector('[data-mobile-user-row]');
    expect(row.querySelector('[data-clc-subtext]').textContent).toBe('Doctor');
    expect(row.querySelector('[data-row-trailing-value]').textContent).toBe('Last sign-in Jan 16');
    expect(row.getAttribute('aria-label')).toContain('Last sign-in Jan 16, 2020');
    expect(row.getAttribute('aria-label')).toContain('Updated Jan 15, 2020');
  });
});
