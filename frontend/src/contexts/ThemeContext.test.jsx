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
      document.head.appendChild(meta);
      const root = createRoot(el);
      const assertChromeTheme = value => {
        expect(document.documentElement.classList.contains('dark')).toBe(value === 'dark');
        expect(document.documentElement.style.colorScheme).toBe(value);
        expect(meta.content).toBe(value === 'dark' ? '#0c101b' : '#f3e8e9');
      };
      try {
        await act(async () => root.render(<ThemeProvider><ThemeProbe /></ThemeProvider>));
        expect(el.textContent).toBe(expected);
        assertChromeTheme(expected);
        await act(async () => el.querySelector('button').click());
        const next = expected === 'dark' ? 'light' : 'dark';
        expect(localStorage.getItem('theme')).toBe(next);
        assertChromeTheme(next);
        await act(async () => el.querySelector('button').click());
        assertChromeTheme(expected);
        expect(localStorage.getItem('theme')).toBe(expected);
      } finally {
        await act(async () => root.unmount());
        el.remove();
        meta.remove();
        document.documentElement.style.removeProperty('color-scheme');
        localStorage.clear();
        document.documentElement.classList.remove('dark');
        delete globalThis.IS_REACT_ACT_ENVIRONMENT;
      }
    },
  );
});
