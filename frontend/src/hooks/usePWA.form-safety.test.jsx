import React, { act } from 'react';
import { createRoot } from 'react-dom/client';
import { usePWA } from './usePWA';

it('does not reload on first installation or unsolicited controller change while a form is being edited', async () => {
  globalThis.IS_REACT_ACT_ENVIRONMENT = true;
  const host = document.createElement('div');
  document.body.appendChild(host);
  const root = createRoot(host);
  const registration = new EventTarget();
  const workers = new EventTarget();
  workers.controller = null;
  workers.ready = Promise.resolve(registration);
  const previous = Object.getOwnPropertyDescriptor(navigator, 'serviceWorker');
  const oldMatchMedia = window.matchMedia;
  Object.defineProperty(navigator, 'serviceWorker', { configurable: true, value: workers });
  window.matchMedia = () => ({ matches: false });
  const errors = jest.spyOn(console, 'error').mockImplementation(() => {});
  let state;
  const Harness = () => {
    state = usePWA();
    return <input defaultValue="Fixture Hospital" />;
  };
  try {
    await act(async () => root.render(<Harness />));
    const input = host.querySelector('input');
    input.focus();
    input.setSelectionRange(3, 3);
    await act(async () => {
      workers.controller = { scriptURL: '/service-worker.js' };
      workers.dispatchEvent(new Event('controllerchange'));
    });
    expect(state.updateAvailable).toBe(false);
    expect(host.querySelector('input')).toBe(input);
    await act(async () => {
      workers.controller = { scriptURL: '/service-worker.js' };
      workers.dispatchEvent(new Event('controllerchange'));
    });
    expect(state.updateAvailable).toBe(true);
    expect(document.activeElement).toBe(input);
    expect(input.selectionStart).toBe(3);
    expect(errors).not.toHaveBeenCalled();
  } finally {
    await act(async () => root.unmount());
    errors.mockRestore();
    if (previous) Object.defineProperty(navigator, 'serviceWorker', previous);
    else delete navigator.serviceWorker;
    window.matchMedia = oldMatchMedia;
    host.remove();
    delete globalThis.IS_REACT_ACT_ENVIRONMENT;
  }
});
