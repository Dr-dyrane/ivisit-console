import React, { act } from 'react';
import { createRoot } from 'react-dom/client';
import { Mail } from 'lucide-react';
import { CopyChip } from '../console/primitives';
import { ConsoleModuleRail } from '../common/ConsoleModuleRail';
import { FinanceAction } from '../context/FinanceAction';
import { BulkActionBar } from '../common/BulkActionBar';

jest.mock('../../hooks/useFeedback',()=>({useFeedback:()=>({triggerFromEvent:jest.fn()})}));
let host, root;
beforeEach(()=>{
  globalThis.IS_REACT_ACT_ENVIRONMENT=true;
  host=document.createElement('div');
  document.body.appendChild(host);
  root=createRoot(host);
});
afterEach(async()=>{
  await act(async()=>root.unmount());
  host.remove();
  delete globalThis.IS_REACT_ACT_ENVIRONMENT;
});
const show=async el=>{await act(async()=>el.focus());};
const render=async component=>{await act(async()=>root.render(component));};

test('keyboard focus exposes the existing glass tooltip, with no extra trigger wrapper',async()=>{
  await render(<CopyChip value="test-id" label="Copy record ID"/>);
  const button=host.querySelector('button');
  expect(button.getAttribute('aria-label')).toBe('Copy record ID');
  expect(button.hasAttribute('title')).toBe(false);
  expect(host.children.length).toBe(1);
  expect(host.firstElementChild).toBe(button);
  await show(button);
  const tooltip=document.querySelector('[role="tooltip"]');
  expect(tooltip?.textContent).toBe('Copy record ID');
  expect(tooltip.closest('.tooltip-glass')).not.toBeNull();
  expect(button.getAttribute('aria-describedby')).toBe(tooltip.id);
  await act(async()=>document.dispatchEvent(new KeyboardEvent('keydown',{key:'Escape',bubbles:true})));
  expect(document.querySelector('[role="tooltip"]')).toBeNull();
});

test('module navigation maintains the opening/authority state, click, and labelled focus',async()=>{
  const navigate=jest.fn();
  const items=[{id:'requests',label:'Requests',path:'/emergencies',icon:Mail}];
  await render(<ConsoleModuleRail items={items} activePath="/emergencies" routingPath="/emergencies" onNavigate={navigate}/>);
  const button=host.querySelector('button');
  expect(button.getAttribute('aria-label')).toBe('Requests, opening');
  expect(button.getAttribute('aria-current')).toBe('page');
  expect(button.dataset.state).toBe('opening');
  expect(button.hasAttribute('title')).toBe(false);
  await show(button);
  expect(document.querySelector('[role="tooltip"]')?.textContent).toBe('Requests');
  expect(button.dataset.state).toBe('opening');
  await act(async()=>button.click());
  expect(navigate).toHaveBeenCalledWith('/emergencies');
});

test('the bulk clear affordance has a stable accessible name and action',async()=>{
  const clear=jest.fn();
  await render(<BulkActionBar selectedCount={1} onClear={clear}/>);
  const button=host.querySelector('button[aria-label="Clear Selection"]');
  expect(button.hasAttribute('title')).toBe(false);
  await show(button);
  expect(document.querySelector('[role="tooltip"]')?.textContent).toBe('Clear Selection');
  await act(async()=>button.click());
  expect(clear).toHaveBeenCalledTimes(1);
});

test('duplicate native title is removed only where the disabled reason remains visible and associated',async()=>{
  const blocked=jest.fn();
  await render(<FinanceAction icon={Mail} label="Export" reason="Export unavailable" unavailable onClick={blocked}/>);
  const button=host.querySelector('button[aria-label="Export"]');
  expect(button.disabled).toBe(true);
  expect(button.hasAttribute('title')).toBe(false);
  expect(document.getElementById(button.getAttribute('aria-describedby'))?.textContent).toBe('Export unavailable');
  expect(button.textContent).toContain('Export unavailable');
  await act(async()=>button.click());
  expect(blocked).not.toHaveBeenCalled();
});
