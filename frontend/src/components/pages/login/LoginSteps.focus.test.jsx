import React, { act } from 'react';
import { createRoot } from 'react-dom/client';
import { SecurityLoginStep } from './LoginSteps';

it('retains MFA input focus during a background assurance check without allowing verification', async () => {
  globalThis.IS_REACT_ACT_ENVIRONMENT = true;
  const host = document.createElement('div');
  document.body.appendChild(host);
  const root = createRoot(host);
  const submit = jest.fn();
  const props = { mfaCode: '123456', mfaChallenge: { status: 'ready' }, onSubmit: submit,
    onCodeChange: jest.fn(), assuranceStatus: 'mfa_required', securityPending: false, isLoading: false };
  try {
    await act(async () => root.render(<SecurityLoginStep {...props} />));
    const input = host.querySelector('#mfa-code');
    input.focus(); input.setSelectionRange(3, 3);
    // Background auth checks must not remount or reset the field.
    await act(async () => root.render(<SecurityLoginStep {...props} assuranceStatus="checking" securityPending />));
    expect(host.querySelector('#mfa-code')).toBe(input);
    expect(document.activeElement).toBe(input);
    expect(input.selectionStart).toBe(3);
    expect(host.querySelector('button[type=submit]').disabled).toBe(true);
    await act(async () => host.querySelector('form').dispatchEvent(new Event('submit', { bubbles: true, cancelable: true })));
    expect(submit).not.toHaveBeenCalled();
    await act(async () => root.render(<SecurityLoginStep {...props} />));
    expect(host.querySelector('#mfa-code')).toBe(input);
    expect(host.querySelector('button[type=submit]').disabled).toBe(false);
  } finally {
    await act(async () => root.unmount());
    host.remove();
    delete globalThis.IS_REACT_ACT_ENVIRONMENT;
  }
});
