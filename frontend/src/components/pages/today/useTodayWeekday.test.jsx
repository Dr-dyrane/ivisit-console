import React, { act } from 'react';
import { createRoot } from 'react-dom/client';
import { getTodayWeekday, millisecondsUntilLocalMidnight, useTodayWeekday } from './useTodayWeekday';

it('formats each local calendar weekday in the requested locale', () => {
  const days = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
  for(let day=0; day<7; day++) {
    expect(getTodayWeekday(new Date(2026,0,4+day,12),'en-US')).toBe(days[day]);
  }
  expect(getTodayWeekday(new Date(2026,0,7,12),'fr-FR')).toBe('mercredi');
  expect(millisecondsUntilLocalMidnight(new Date(2026,0,7,23,59,59,500))).toBe(500);
});

it('updates at local midnight, focus, visibility and cached-page restore, then cleans up', async () => {
  jest.useFakeTimers();
  const setTimeoutSpy = jest.spyOn(window,'setTimeout');
  const clearTimeoutSpy = jest.spyOn(window,'clearTimeout');
  globalThis.IS_REACT_ACT_ENVIRONMENT=true;
  const host=document.createElement('div'), root=createRoot(host);
  document.body.appendChild(host);
  const Probe=()=> <span>{useTodayWeekday()}</span>;
  try {
    jest.setSystemTime(new Date(2026,0,6,23,59,59,500));
    await act(async()=>root.render(<Probe/>));
    expect(host.textContent).toBe(getTodayWeekday(new Date(2026,0,6,12)));
    await act(async()=>jest.advanceTimersByTime(500));
    expect(host.textContent).toBe(getTodayWeekday(new Date(2026,0,7,12)));
    jest.setSystemTime(new Date(2026,0,8,8));
    await act(async()=>window.dispatchEvent(new Event('focus')));
    expect(host.textContent).toBe(getTodayWeekday(new Date(2026,0,8,12)));
    jest.setSystemTime(new Date(2026,0,9,8));
    await act(async()=>document.dispatchEvent(new Event('visibilitychange')));
    expect(host.textContent).toBe(getTodayWeekday(new Date(2026,0,9,12)));
    jest.setSystemTime(new Date(2026,0,10,8));
    await act(async()=>window.dispatchEvent(new Event('pageshow')));
    expect(host.textContent).toBe(getTodayWeekday(new Date(2026,0,10,12)));
  } finally {
    const lastRefreshTimerIndex = setTimeoutSpy.mock.calls.map(args=>args[0].name).lastIndexOf('refresh');
    const lastRefreshTimer = setTimeoutSpy.mock.results[lastRefreshTimerIndex].value;
    await act(async()=>root.unmount()); host.remove();
    expect(clearTimeoutSpy).toHaveBeenCalledWith(lastRefreshTimer);
    const calls = setTimeoutSpy.mock.calls.filter(args=>args[0].name==='refresh').length;
    window.dispatchEvent(new Event('focus'));
    document.dispatchEvent(new Event('visibilitychange'));
    window.dispatchEvent(new Event('pageshow'));
    expect(setTimeoutSpy.mock.calls.filter(args=>args[0].name==='refresh')).toHaveLength(calls);
    setTimeoutSpy.mockRestore(); clearTimeoutSpy.mockRestore();
    jest.useRealTimers(); delete globalThis.IS_REACT_ACT_ENVIRONMENT;
  }
});
