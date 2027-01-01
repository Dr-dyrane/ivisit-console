import React, { act } from 'react';
import { createRoot } from 'react-dom/client';
import fs from 'fs';
import { UpdateNotification } from './UpdateNotification';
import { InstallPrompt } from './InstallPrompt';

jest.mock('framer-motion', () => {
  const React = require('react');
  return {
    AnimatePresence: ({ children }) => children,
    useReducedMotion: () => false,
    motion: { div: ({ initial, animate, exit, transition, children, ...props }) =>
      React.createElement('div', props, children) },
  };
});

describe('PWA floating prompts use the neutral adaptive popover material', () => {
  let container, root;
  beforeEach(() => {
    global.IS_REACT_ACT_ENVIRONMENT = true;
    jest.useFakeTimers();
    localStorage.clear();
    container = document.createElement('div');
    document.body.appendChild(container);
    root = createRoot(container);
  });
  afterEach(() => {
    act(() => root.unmount());
    container.remove();
    jest.useRealTimers();
  });
  it('renders the update prompt on popover-glass and preserves both actions', () => {
    const update = jest.fn(), dismiss = jest.fn();
    act(() => root.render(<UpdateNotification isVisible onUpdate={update} onDismiss={dismiss} />));
    expect(container.querySelector('.popover-glass')).not.toBeNull();
    expect(container.querySelector('.popover-glass').className).not.toContain('bg-card');
    const buttons = [...container.querySelectorAll('button')];
    act(() => buttons.find(b => b.textContent.includes('Update Now')).click());
    act(() => buttons.find(b => b.textContent === 'Later').click());
    expect(update).toHaveBeenCalledTimes(1);
    expect(dismiss).toHaveBeenCalledTimes(1);
  });
  it('renders the delayed install prompt on the same surface and keeps dismissal', async () => {
    const dismiss = jest.fn();
    await act(async () => root.render(<InstallPrompt canInstall onInstall={jest.fn()} onDismiss={dismiss} />));
    expect(container.querySelector('.popover-glass')).toBeNull();
    const dialog = document.createElement('div');
    dialog.setAttribute('role', 'dialog');
    dialog.setAttribute('aria-modal', 'true');
    await act(async () => document.body.appendChild(dialog));
    await act(async () => jest.advanceTimersByTime(30000));
    expect(container.querySelector('.popover-glass')).toBeNull();
    await act(async () => dialog.remove());
    await act(async () => jest.advanceTimersByTime(30000));
    expect(container.querySelector('.popover-glass')).not.toBeNull();
    expect(container.querySelector('.popover-glass').className).not.toContain('bg-card');
    await act(async () => [...container.querySelectorAll('button')].find(b => b.textContent === 'Not now').click());
    expect(dismiss).toHaveBeenCalledTimes(1);
    expect(container.querySelector('.popover-glass')).toBeNull();
    expect(localStorage.getItem('ivisit_console_install_seen')).toBe('true');
    await act(async () => root.render(null));
    await act(async () => root.render(<InstallPrompt mode="ios" onInstall={jest.fn()} />));
    await act(async () => jest.advanceTimersByTime(60000));
    expect(container.querySelector('.popover-glass')).toBeNull();
  });
  it('reuses the existing tooltip material with neutral light/dark palette and accessible fallbacks', () => {
    const css = fs.readFileSync('src/index.css', 'utf8');
    expect(css).toMatch(/\.popover-glass, \.tooltip-glass\s*\{\s*background: radial-gradient[^;]+var\(--popover\)/);
    expect(css).toContain('--popover: 0 0% 100%');
    expect(css).toContain('--popover: 0 0% 3%');
    expect(css).toContain('prefers-reduced-transparency: reduce');
    expect(css).toContain('.popover-glass, .tooltip-glass { background: hsl(var(--popover));');
  });
});
