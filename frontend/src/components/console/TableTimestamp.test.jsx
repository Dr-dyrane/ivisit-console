import React from 'react';
import {renderToStaticMarkup} from 'react-dom/server';
import {TableTimestamp} from './TableTimestamp';
import {formatListTimestamp} from '../../utils/dayTime';
test('Hospital and Requests share identical date/time typography while callers choose the clock',()=>{
  const date='2026-12-24T05:00:00Z';
  const root=document.createElement('div');
  root.innerHTML=renderToStaticMarkup(<><TableTimestamp value={date} prefix="hospital"/><TableTimestamp value={date} prefix="request" ariaHidden/></>);
  const [h,r]=root.querySelectorAll('[data-table-timestamp]');
  expect(h.className).toBe(r.className);
  for(const selector of ['[data-table-time]','[data-table-day]']){
    expect(h.querySelector(selector).className).toBe(r.querySelector(selector).className);
    expect(h.querySelector(selector).textContent).toBe(r.querySelector(selector).textContent);
  }
  expect(h.querySelector('[data-hospital-time]').textContent).toBe(formatListTimestamp(date).time);
  expect(r.getAttribute('aria-hidden')).toBe('true');
  expect(h.getAttribute('aria-hidden')).toBeNull();
  expect(formatListTimestamp(null)).toEqual({time:'—',day:'No date'});
});
