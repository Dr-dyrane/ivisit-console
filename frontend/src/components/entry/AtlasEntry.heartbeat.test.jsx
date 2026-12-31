import React, {act} from 'react';
import {createRoot} from 'react-dom/client';
import {EntryHero} from './AtlasEntry';
import {IviPresence} from '../../features/copilot/components/IviPresence';
import {IviMark} from '../../features/copilot/components/IviMark';

let mockReducedMotion = false;
jest.mock('framer-motion', () => ({useReducedMotion: () => mockReducedMotion}));
jest.mock('../../app/TodayCanvas', () => ({MobileTodayAtlasLayer: () => null}));
jest.mock('../ui/ActionTooltip', () => ({ActionTooltip: ({children}) => children}));

test('heartbeat can be paused and resumed without replacing the Ivi mark or heading', async () => {
  globalThis.IS_REACT_ACT_ENVIRONMENT = true;
  const host = document.createElement('div');
  const root = createRoot(host);
  document.body.append(host);
  try {
    mockReducedMotion = false;
    await act(async () => root.render(<EntryHero><h1>Question one</h1></EntryHero>));
    const control = host.querySelector('button');
    const mark = control.querySelector('svg');
    expect(control.getAttribute('aria-label')).toBe('Pause Ivi heartbeat');
    expect(control.dataset.paused).toBe('false');
    await act(async () => control.click());
    expect(control.dataset.paused).toBe('true');
    expect(control.getAttribute('aria-label')).toBe('Resume Ivi heartbeat');
    await act(async () => root.render(<EntryHero><h1>Question two</h1></EntryHero>));
    expect(control.dataset.paused).toBe('true');
    expect(control.querySelector('svg')).toBe(mark);
    await act(async () => control.click());
    expect(control.dataset.paused).toBe('false');
    mockReducedMotion = true;
    await act(async () => root.render(<EntryHero><h1>Question two</h1></EntryHero>));
    expect(host.querySelector('button')).toBeNull();
    expect(host.querySelector('svg[data-ivi-mark]')).not.toBeNull();
  } finally {
    await act(async () => root.unmount());
    host.remove();
    delete globalThis.IS_REACT_ACT_ENVIRONMENT;
  }
});


test('welcome presence uses the same pause control without animating ordinary marks', async () => {
  globalThis.IS_REACT_ACT_ENVIRONMENT = true;
  const host = document.createElement('div');
  const root = createRoot(host);
  document.body.append(host);
  try {
    mockReducedMotion = false;
    await act(async () => root.render(<><IviPresence/><IviMark size={24}/></>));
    const button = host.querySelector('button.ivi-presence-welcome');
    expect(button.dataset.paused).toBe('false');
    expect(host.querySelectorAll('button')).toHaveLength(1);
    expect(host.querySelector('svg[width="24"]').closest('button')).toBeNull();
    await act(async () => button.click());
    expect(button.dataset.paused).toBe('true');
    mockReducedMotion = true;
    await act(async () => root.render(<><IviPresence/><IviMark size={24}/></>));
    expect(host.querySelector('button')).toBeNull();
    expect(host.querySelector('svg.ivi-presence-welcome')).not.toBeNull();
  } finally {
    await act(async () => root.unmount());
    host.remove();
    delete globalThis.IS_REACT_ACT_ENVIRONMENT;
  }
});


test('only the foreground host pulses, including nested sheets and manual pause', async () => {
  globalThis.IS_REACT_ACT_ENVIRONMENT = true;
  mockReducedMotion = false;
  const page = document.createElement('div');
  const dialog = document.createElement('div');
  dialog.setAttribute('role','dialog');
  dialog.setAttribute('aria-modal','true');
  const child = document.createElement('div');
  child.setAttribute('role','dialog');
  child.setAttribute('aria-modal','true');
  document.body.append(page);
  const root = createRoot(page);
  let sheetRoot;
  try {
    await act(async () => root.render(<EntryHero><h1>Welcome</h1></EntryHero>));
    const background = page.querySelector('button');
    background.setAttribute('data-state','closed'); // Tooltip trigger state must not be mistaken for a closed dialog.
    expect(background.dataset.obscured).toBe('false');
    await act(async () => { document.body.append(dialog); sheetRoot = createRoot(dialog); sheetRoot.render(<IviPresence/>); });
    const foreground = dialog.querySelector('button');
    expect(background.dataset.obscured).toBe('true');
    expect(foreground.dataset.obscured).toBe('false');
    await act(async () => document.body.append(child));
    expect(foreground.dataset.obscured).toBe('true');
    await act(async () => child.remove());
    expect(foreground.dataset.obscured).toBe('false');
    await act(async () => {sheetRoot.unmount(); dialog.remove();});
    sheetRoot = null;
    expect(background.dataset.obscured).toBe('false');
    await act(async () => background.click());
    await act(async () => document.body.append(child));
    await act(async () => child.remove());
    expect(background.dataset.obscured).toBe('false');
    expect(background.dataset.paused).toBe('true');
  } finally {
    await act(async () => {if (sheetRoot) sheetRoot.unmount();root.unmount();});
    page.remove(); dialog.remove(); child.remove();
    delete globalThis.IS_REACT_ACT_ENVIRONMENT;
  }
});
