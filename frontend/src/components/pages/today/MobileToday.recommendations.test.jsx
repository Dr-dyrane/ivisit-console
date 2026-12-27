import React, { act } from 'react';
import { createRoot } from 'react-dom/client';
import { Activity } from 'lucide-react';
import { MobileToday } from '../../mobile/MobileToday';
jest.mock('../../../hooks/useFeedback',()=>({useFeedback:()=>({triggerFromEvent:jest.fn()})}));
jest.mock('../../mobile/PullToRefresh',()=>({PullToRefresh:({children})=>children}));
jest.mock('../../mobile/MobilePageShell',()=>({MobilePageShell:({children})=>children}));
jest.mock('../../mobile/canon/Loading',()=>({useSkeletonWarmup:()=>false,UpdatingPill:()=>null}));

describe('mobile Today expandable recommendations',()=>{
  let root, host;
  const next={headline:'1 request to review', status:'Needs attention', subhead:'Review waiting requests', sheetHint:'Review the first waiting request.', primaryAction:'Review', path:'/emergencies', tone:'danger',icon:Activity};
  const setup=<button data-organization-setup-card>Complete hospital setup</button>;
  const quickActions=[{id:'beds',icon:Activity,path:'/hospitals',label:'Hospitals',detail:'Beds and facilities'}];
  const rows=[{id:'staff',label:'Check staff',meta:'3 records',detail:'Check staff records',actionLabel:'Open staff',path:'/doctors'}];
  beforeEach(()=>{globalThis.IS_REACT_ACT_ENVIRONMENT=true;host=document.createElement('div');document.body.appendChild(host);root=createRoot(host);});
  afterEach(async()=>{await act(async()=>root.unmount());host.remove();delete globalThis.IS_REACT_ACT_ENVIRONMENT;});
  it('keeps urgent review accessible immediately, expands all scoped recommendations and collapses without dropping setup',async()=>{
    const onAction=jest.fn();
    await act(async()=>root.render(<MobileToday today={next} invitationContent={<section data-today-invitation-stack>{setup}</section>} quickActions={quickActions} rows={rows} live onAction={onAction}/>));
    const toggle=host.querySelector('[data-today-recommendation-toggle]');
    const details=host.querySelector('#today-recommendation-details');
    expect(toggle.textContent).toContain('More recommendations');
    expect(toggle.textContent).not.toContain('Get started');
    expect(details.hasAttribute('inert')).toBe(true);
    expect(host.querySelectorAll('[data-today-stack-layer]')).toHaveLength(2);
    expect(details.contains(host.querySelector('[data-organization-setup-card]'))).toBe(false);
    await act(async()=>host.querySelector('button[aria-label="Review"]').click());
    expect(onAction).toHaveBeenCalledWith('/emergencies');
    await act(async()=>toggle.click());
    expect(toggle.getAttribute('aria-expanded')).toBe('true');
    expect(details.hasAttribute('inert')).toBe(false);
    expect(host.querySelectorAll('[data-today-stack-layer]')).toHaveLength(0);
    await act(async()=>host.querySelector('button[aria-label="Hospitals"]').click());
    expect(onAction).toHaveBeenCalledWith('/hospitals');
    await act(async()=>toggle.click());
    expect(details.hasAttribute('inert')).toBe(true);
    expect(host.querySelectorAll('[data-organization-setup-card]')).toHaveLength(1);
  });
  it('uses the shared Hospital display scale on desktop while keeping phone and tablet compact',async()=>{
    await act(async()=>root.render(<MobileToday today={next} live/>));
    expect(host.querySelector('h1').className).toContain('console-display-heading');
    expect(host.querySelector('h1').className).not.toContain('md:text-5xl');
    await act(async()=>root.render(<MobileToday today={next} live desktop adaptiveTablet/>));
    expect(host.querySelector('h1').className).toContain('console-display-heading');
    expect(host.querySelector('h1').className).not.toContain('md:text-5xl');
    expect(host.querySelector('[data-actionable-signal]').className).toContain('signal-eyebrow-quiet');
  });
  it('keeps routine work primary and setup separate without duplication',async()=>{
    await act(async()=>root.render(<MobileToday today={{...next,tone:'success'}} invitationContent={<section data-today-invitation-stack>{setup}</section>} quickActions={quickActions} rows={rows} live/>));
    const details=host.querySelector('#today-recommendation-details');
    expect(details.contains(host.querySelector('[data-organization-setup-card]'))).toBe(false);
    expect(details.contains(host.querySelector('button[aria-label="Review"]'))).toBe(false);
    expect(host.querySelector('[data-today-invitation-stack]').contains(host.querySelector('[data-organization-setup-card]'))).toBe(true);
    expect(host.querySelectorAll('[data-organization-setup-card]')).toHaveLength(1);
    expect(host.querySelector('button[aria-label="Defer setup for now"]')).toBeNull();
    expect(details.contains(host.querySelector('[data-organization-setup-card]'))).toBe(false);
    await act(async()=>host.querySelector('[data-today-recommendation-toggle]').click());
    expect(details.hasAttribute('inert')).toBe(false);
    expect(host.querySelectorAll('[data-organization-setup-card]')).toHaveLength(1);
  });
  it('keeps workspace guide outside operational recommendation disclosure',async()=>{
    const guide=<div data-today-guide-entry>Workspace guide</div>;
    await act(async()=>root.render(<MobileToday today={next} invitationContent={<section data-today-invitation-stack>{setup}{guide}</section>} quickActions={quickActions} rows={rows} live/>));
    const details=host.querySelector('#today-recommendation-details');
    expect(details.contains(host.querySelector('[data-today-guide-entry]'))).toBe(false);
    await act(async()=>host.querySelector('[data-today-recommendation-toggle]').click());
    expect(details.contains(host.querySelector('[data-today-guide-entry]'))).toBe(false);
  });

});
