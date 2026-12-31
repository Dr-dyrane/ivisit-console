import React, { act } from 'react';
import { createRoot } from 'react-dom/client';
import { SecurityLoginStep, EmailLoginStep, PasswordLoginStep } from './LoginSteps';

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

it('enables login continuation only for a valid email and sign-in only with a password', async () => {
  globalThis.IS_REACT_ACT_ENVIRONMENT = true;
  const host = document.createElement('div');
  const root = createRoot(host);
  const base = {onSubmit:jest.fn(), onEmailChange:jest.fn(), onPasswordChange:jest.fn(), onBack:jest.fn(), onGoogleSignIn:jest.fn(), onAppleSignIn:jest.fn(), isLoading:false};
  try {
    let initialProviderStates;
    for (const [email,disabled] of [['',true], ['invalid',true], ['person@organization.com',false]]) {
      await act(async () => root.render(<EmailLoginStep {...base} email={email}/>));
      expect(host.querySelector('button[type=submit]').disabled).toBe(disabled);
      const providerStates = [...host.querySelectorAll('button')].filter(b => /Google|Apple/.test(b.textContent)).map(b => b.disabled);
      initialProviderStates ??= providerStates;
      expect(providerStates).toEqual(initialProviderStates);
    }
    for (const [password,disabled] of [['',true],['x',false]]) {
      await act(async () => root.render(<PasswordLoginStep {...base} password={password}/>));
      expect(host.querySelector('button[type=submit]').disabled).toBe(disabled);
      expect(host.querySelector('[aria-label="Back to work email"]').parentElement).toBe(host.querySelector('button[type=submit]').parentElement);
      expect(host.textContent).not.toContain('Change email');
    }
  } finally {
    await act(async () => root.unmount());
    delete globalThis.IS_REACT_ACT_ENVIRONMENT;
  }
});
