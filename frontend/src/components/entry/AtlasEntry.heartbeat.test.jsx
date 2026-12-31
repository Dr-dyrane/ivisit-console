import React, {act} from 'react';
import {createRoot} from 'react-dom/client';
import {EntryHero} from './AtlasEntry';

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
