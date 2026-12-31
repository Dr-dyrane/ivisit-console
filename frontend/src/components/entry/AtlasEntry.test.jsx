import React, { act } from 'react';
import { createRoot } from 'react-dom/client';
import { EntryProviders } from './AtlasEntry';
import { oauthReturnMessage } from '../../services/entryOAuth';

test('Apple requires explicit configuration, both providers respect the submission lock', async () => {
  const prior = process.env.REACT_APP_CONSOLE_APPLE_OAUTH;
  const google = jest.fn();
  const apple = jest.fn();
  const host = document.createElement('div');
  const root = createRoot(host);
  const render = busy => act(async () => root.render(
    <EntryProviders onGoogle={google} onApple={apple} busy={busy} />
  ));
  globalThis.IS_REACT_ACT_ENVIRONMENT = true;
  try {
    delete process.env.REACT_APP_CONSOLE_APPLE_OAUTH;
    await render(false);
    const [g, a] = host.querySelectorAll('button');
    expect(a.disabled).toBe(true);
    expect(a.textContent).toContain('Unavailable');
    a.click();
    g.click();
    expect(apple).not.toHaveBeenCalled();
    expect(google).toHaveBeenCalledTimes(1);
    process.env.REACT_APP_CONSOLE_APPLE_OAUTH = 'true';
    await render(true);
    expect(g.disabled && a.disabled).toBe(true);
    await render(false);
    expect(a.textContent).toBe('Continue with Apple');
    a.click();
    expect(apple).toHaveBeenCalledTimes(1);
    expect(google).toHaveBeenCalledTimes(1);
  } finally {
    await act(async () => root.unmount());
    if (prior === undefined) delete process.env.REACT_APP_CONSOLE_APPLE_OAUTH;
    else process.env.REACT_APP_CONSOLE_APPLE_OAUTH = prior;
    delete globalThis.IS_REACT_ACT_ENVIRONMENT;
  }
});

test('OAuth recovery never reflects provider messages or treats a query as authorization', () => {
  expect(oauthReturnMessage({hash:'#error=access_denied&error_description=untrusted'})).toMatch(/^Sign-in canceled/);
  expect(oauthReturnMessage({search:'?error=untrusted'})).not.toContain('untrusted');
  expect(oauthReturnMessage({search:'?success=1'})).toBe('');
});
