import React,{act} from 'react';
import {createRoot} from 'react-dom/client';
import {LoginIviHelp} from './LoginIviHelp';
test('offers contextual sign-in guidance with a return path and support escalation', async () => {
  globalThis.IS_REACT_ACT_ENVIRONMENT=true;
  const host=document.createElement('div');
  document.body.append(host);
  const root=createRoot(host);
  const onClose=jest.fn();
  try {
    await act(async()=>root.render(<LoginIviHelp step="password" onClose={onClose}/>));
    expect(host.querySelector('h2').textContent).toBe('Ask Ivi');
    expect(host.textContent).not.toContain('Return to registration');
    const button=(text)=>[...host.querySelectorAll('button')].find(b=>b.textContent.trim()===text);
    await act(async()=>button('Forgot my password').click());
    expect(host.querySelector('[role=status]').textContent).toContain('Forgot password?');
    expect(host.querySelector('a').href).toBe('https://www.ivisit.ng/support');
    await act(async()=>button('Return to sign in').click());
    expect(onClose).toHaveBeenCalledTimes(1);
  } finally {
    await act(async()=>root.unmount());
    host.remove();
    delete globalThis.IS_REACT_ACT_ENVIRONMENT;
  }
});
