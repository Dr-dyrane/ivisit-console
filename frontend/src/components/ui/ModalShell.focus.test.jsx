import React, { act, useRef, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { useFocusTrap } from './ModalShell';

const Harness = ({ onClose }) => {
  const ref = useRef(null);
  const [text, setText] = useState('');
  useFocusTrap(ref, true, () => onClose(text));
  return <section ref={ref} tabIndex={-1}><button>Close</button><input value={text} onChange={(event) => setText(event.target.value)} /></section>;
};

it('does not restore or rerun autofocus during a controlled field edit, and uses the latest close callback', async () => {
  globalThis.IS_REACT_ACT_ENVIRONMENT = true;
  const host = document.createElement('div');
  document.body.appendChild(host);
  const root = createRoot(host);
  const onClose = jest.fn();
  const raf = [];
  const original = window.requestAnimationFrame;
  const cancel = window.cancelAnimationFrame;
  window.requestAnimationFrame = (callback) => { raf.push(callback); return raf.length; };
  window.cancelAnimationFrame = () => {};
  try {
    await act(async () => root.render(<Harness onClose={onClose} />));
    await act(async () => raf.splice(0).forEach((callback) => callback()));
    const input = host.querySelector('input');
    input.focus();
    await act(async () => {
      Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set.call(input, 'typing');
      input.dispatchEvent(new Event('input', { bubbles: true }));
    });
    expect(document.activeElement).toBe(input);
    expect(raf).toHaveLength(0);
    const menu = document.createElement('button');
    document.body.appendChild(menu);
    menu.focus();
    menu.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
    expect(onClose).not.toHaveBeenCalled();
    menu.remove();
    input.focus();
    input.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
    expect(onClose).toHaveBeenCalledWith('typing');
  } finally {
    await act(async () => root.unmount());
    window.requestAnimationFrame = original;
    window.cancelAnimationFrame = cancel;
    host.remove();
    delete globalThis.IS_REACT_ACT_ENVIRONMENT;
  }
});
