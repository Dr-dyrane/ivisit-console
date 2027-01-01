import React, {act} from 'react';
import {createRoot} from 'react-dom/client';
import {getUserIdentityArtwork, UserIdentityFallback} from './UserIdentityFallback';
import {ProfileIdentityHero} from '../../ui/ProfileIdentityHero';

describe('Users directory fallback artwork',()=>{
  let host,root;
  beforeEach(()=>{globalThis.IS_REACT_ACT_ENVIRONMENT=true;host=document.createElement('div');document.body.appendChild(host);root=createRoot(host);});
  afterEach(()=>{act(()=>root.unmount());host.remove();delete globalThis.IS_REACT_ACT_ENVIRONMENT;});
  test.each([
    [{role:'provider',provider_type:'doctor'},'doctor'],
    [{role:'provider',provider_type:'driver'},'driver'],
    [{role:'patient'},'patient'],[{role:'admin'},'id-badge'],[{role:'org_admin'},'id-badge'],
    [{role:'dispatcher'},'id-badge'],[{role:'viewer'},'id-badge'],[{role:'sponsor'},'id-badge'],
    [{role:'provider',provider_type:'paramedic'},'id-badge'],
    [{role:'provider',provider_type:'clinic'},'id-badge'],
    [{role:'provider',provider_type:'other_driver',full_name:'Dr Driver'},'id-badge'],
    [{role:'viewer',provider_type:'doctor'},'id-badge'],
    [undefined,'id-badge']
  ])('maps %p to truthful subject artwork', (user,asset)=>expect(getUserIdentityArtwork(user)).toBe(asset));
  test('missing source image uses existing initials after an artwork failure',()=>{
    act(()=>root.render(<UserIdentityFallback user={{role:'patient'}} initials="DU"/>));
    const image=host.querySelector('[data-identity-artwork="patient"]');
    expect(image.getAttribute('aria-hidden')).toBe('true');
    act(()=>image.dispatchEvent(new Event('error')));
    expect(host.querySelector('[data-identity-artwork]')).toBeNull();
    expect(host.textContent).toBe('DU');
  });
  test('an explicit profile photo keeps the existing avatar/initials behavior even with caller artwork',()=>{
    const props={name:'Demo User',initials:'DU',identityArtwork:<UserIdentityFallback user={{role:'patient'}} initials="DU"/>};
    act(()=>root.render(<ProfileIdentityHero {...props} avatar="/demo-patient.svg"/>));
    expect(host.querySelector('[data-identity-artwork]')).toBeNull();
    expect(host.querySelector('[data-profile-orb]')).not.toBeNull();
    act(()=>root.render(<ProfileIdentityHero {...props}/>));
    expect(host.querySelector('[data-identity-artwork="patient"]')).not.toBeNull();
    expect(host.textContent).toContain('Demo User');
  });
});
