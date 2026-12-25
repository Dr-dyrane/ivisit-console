import React,{act} from 'react';
import {createRoot} from 'react-dom/client';
import {requestIdentity} from '../../constants/recordIdentity';
import {ConfirmedActionCard} from './ConfirmedActionCard';
test('confirmed receipt has visible check cue and dismiss callback',async()=>{
  globalThis.IS_REACT_ACT_ENVIRONMENT=true;
  const host=document.createElement('div');document.body.appendChild(host);const root=createRoot(host);const dismiss=jest.fn();
  await act(async()=>root.render(<ConfirmedActionCard title="Capacity saved" detail="12 total beds" onDismiss={dismiss}/>));
  expect(host.querySelector('[role=status]').textContent).toContain('12 total beds');
  expect(host.querySelector('[data-confirmation-check] svg')).toBeTruthy();
  expect(host.querySelector('[data-confirmation-check]').dataset.animate).toBe('true');
  await act(async()=>host.querySelector('button').click());expect(dismiss).toHaveBeenCalledTimes(1);
  await act(async()=>root.render(<ConfirmedActionCard title="Capacity saved" animate={false}/>));expect(host.querySelector('[data-confirmation-check]').dataset.animate).toBe('false');expect(host.querySelector('button')).toBeNull();
  await act(async()=>root.unmount());host.remove();delete globalThis.IS_REACT_ACT_ENVIRONMENT;
});

test('confirmed negative and inactive outcomes cannot appear as green successes',async()=>{
  globalThis.IS_REACT_ACT_ENVIRONMENT=true;const host=document.createElement('div');document.body.appendChild(host);const root=createRoot(host);
  for (const [title,identity,expected] of [['Cash declined',requestIdentity.declined,'danger'],['Request cancelled',requestIdentity.cancelled,'muted'],['Offer no longer active',requestIdentity.offerWindow,'warning']]) {
    await act(async()=>root.render(<ConfirmedActionCard title={title} {...identity} onDismiss={()=>{}}/>));
    const card=host.querySelector('[data-confirmed-action-card]');expect(card.dataset.outcomeTone).toBe(expected);expect(card.className).not.toContain('emerald');expect(card.querySelector('[data-confirmation-check]').className).not.toContain('emerald');expect(card.querySelector('button').className).not.toContain('emerald');
  }
  await act(async()=>root.unmount());host.remove();delete globalThis.IS_REACT_ACT_ENVIRONMENT;
});
