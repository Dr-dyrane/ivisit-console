import React, { act } from 'react';
import { createRoot } from 'react-dom/client';
import { Activity } from 'lucide-react';
import { SignalEyebrow } from './SignalPanel';

test('actionable eyebrow keeps original badge shape, material and icon while remaining keyboard- and pointer-operable', async () => {
  globalThis.IS_REACT_ACT_ENVIRONMENT = true;
  const host = document.createElement('div');
  const root = createRoot(host);
  const activate = jest.fn();
  const badge = 'inline-flex items-center gap-2 rounded-pill px-3 py-1.5 text-xs font-semibold bg-amber-500/10 text-amber-700';
  try {
    await act(async () => root.render(<SignalEyebrow label="Needs attention" icon={Activity} className={badge}/>));
    const staticBadge = host.querySelector('[role="status"]');
    expect(staticBadge.className).toBe(badge);
    await act(async () => root.render(<SignalEyebrow label="Needs attention" icon={Activity} className={badge} onActivate={activate} actionLabel="Review requests"/>));
    const button = host.querySelector('button');
    expect(button.className.startsWith(badge + ' ')).toBe(true);
    expect(button.className).not.toMatch(/min-h-|hover:brightness|bg-(?!amber)/);
    expect(button.querySelectorAll('svg')).toHaveLength(1);
    expect(button.getAttribute('aria-label')).toBe('Needs attention. Review requests');
    await act(async () => button.click());
    expect(activate).toHaveBeenCalledTimes(1);
  } finally {
    await act(async () => root.unmount());
    delete globalThis.IS_REACT_ACT_ENVIRONMENT;
  }
});
