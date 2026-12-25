import React, { act } from 'react';
import { createRoot } from 'react-dom/client';
import { ThemeProvider, useTheme } from './ThemeContext';

function ThemeProbe() {
  const { theme, toggle } = useTheme();
  return <button onClick={toggle}>{theme}</button>;
}
describe('light-first console theme', () => {
  it.each([[null, 'light'], ['dark', 'dark'], ['light', 'light'], ['unknown', 'light']])(
    'initial preference %s resolves to %s', async (stored, expected) => {
      globalThis.IS_REACT_ACT_ENVIRONMENT = true;
      localStorage.clear();
      if (stored) localStorage.setItem('theme', stored);
      const el = document.createElement('div');
      document.body.appendChild(el);
      const meta = document.createElement('meta');
      meta.name = 'theme-color';
      meta.content = '#0a0a0a';
      document.head.appendChild(meta);
      const root = createRoot(el);
      try {
        await act(async () => root.render(<ThemeProvider><ThemeProbe /></ThemeProvider>));
        expect(el.textContent).toBe(expected);
        expect(document.documentElement.classList.contains('dark')).toBe(expected === 'dark');
        await act(async () => el.querySelector('button').click());
        const next = expected === 'dark' ? 'light' : 'dark';
        expect(localStorage.getItem('theme')).toBe(next);
        expect(document.documentElement.classList.contains('dark')).toBe(next === 'dark');
        expect(meta.content).toBe('#0a0a0a');
        await act(async () => el.querySelector('button').click());
        expect(localStorage.getItem('theme')).toBe(expected);
        expect(document.documentElement.classList.contains('dark')).toBe(expected === 'dark');
        expect(meta.content).toBe('#0a0a0a');
      } finally {
        await act(async () => root.unmount());
        el.remove();
        meta.remove();
        localStorage.clear();
        document.documentElement.classList.remove('dark');
        delete globalThis.IS_REACT_ACT_ENVIRONMENT;
      }
    },
  );
});
