import React, { act } from 'react';
import { createRoot } from 'react-dom/client';
import { DirectoryDisclosure } from './DirectoryDisclosure';

describe('shared directory disclosure mirrors the released hospital interaction', () => {
  let root, host;
  beforeEach(() => {
    globalThis.IS_REACT_ACT_ENVIRONMENT = true;
    host = document.createElement('div'); document.body.appendChild(host); root = createRoot(host);
  });
  afterEach(async () => { await act(async () => root.unmount()); host.remove(); delete globalThis.IS_REACT_ACT_ENVIRONMENT; });
  it('reveals the exact real count, preserves mounted controls and restores focus on Escape', async () => {
    const activate = jest.fn();
    await act(async () => root.render(<DirectoryDisclosure headline="1,250 active requests" lead={{label:'Active',tone:'primary'}} hasFilter onSignalActivate={activate}>
      <input aria-label="Search records" defaultValue="draft"/><button type="button">Filter</button>
    </DirectoryDisclosure>));
    const toggle=host.querySelector('.hospital-disclosure-toggle'), field=host.querySelector('input');
    expect(host.querySelector('[data-expressive-number]').getAttribute('aria-label')).toBe('1,250');
    expect(host.querySelector('.hospital-tools-layer').hasAttribute('inert')).toBe(true);
    expect(host.querySelector('[aria-label="Filters active"]')).toBeTruthy();
    await act(async () => toggle.click());
    expect(host.querySelector('.hospital-tools-layer').hasAttribute('inert')).toBe(false);
    field.value='new draft';
    await act(async () => field.dispatchEvent(new KeyboardEvent('keydown',{key:'Escape',bubbles:true})));
    expect(document.activeElement).toBe(toggle);
    expect(host.querySelector('.hospital-tools-layer').hasAttribute('inert')).toBe(true);
    await act(async () => host.querySelector('[data-actionable-signal]').click());
    expect(activate).toHaveBeenCalledTimes(1);
    expect(field.value).toBe('new draft');
  });
  it('does not fabricate a number for unavailable data or currencies', async () => {
    for(const headline of ['Requests did not load', '$150 recorded balance', '0 available units']) {
      await act(async () => root.render(<DirectoryDisclosure headline={headline} lead={{label:'Directory',tone:'muted'}} />));
      expect(host.querySelector('h1').getAttribute('aria-label')).toBe(headline);
      expect(Boolean(host.querySelector('[data-expressive-number]'))).toBe(headline.startsWith('0 '));
    }
  });
});
