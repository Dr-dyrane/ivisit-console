import { getRequestActivityTimestamp, sortRequestsByActivity, formatRequestListTimestamp } from './requestDisplay';
import { groupByRecency } from './groupByRecency';

const initial = new Date(2026,11,1,12).toISOString();
const recent = new Date(2026,11,26,8).toISOString();
const previous = new Date(2026,11,25,8).toISOString();
const now = new Date(2026,11,26,20);

test('activity is the known update time, never a fabricated clock or mutation of creation', () => {
  const row = { id: 'one', created_at: initial, updated_at: recent };
  expect(getRequestActivityTimestamp(row)).toBe(recent);
  expect(row.created_at).toBe(initial);
  expect(getRequestActivityTimestamp({ created_at: initial, updated_at: 'bad' })).toBe(initial);
  expect(getRequestActivityTimestamp({})).toBeNull();
  expect(formatRequestListTimestamp(getRequestActivityTimestamp({}), now)).toEqual({ time: '\u2014', day: 'No date' });
});

test('active status keeps its section, recent update floats to top; terminal activity rebuckets to actual day', () => {
  const rows = [
    { id: 'older-active', status: 'accepted', created_at: previous, updated_at: previous },
    { id: 'new-activity', status: 'arrived', created_at: initial, updated_at: recent },
    { id: 'finished', status: 'completed', created_at: initial, updated_at: recent },
  ];
  const groups = groupByRecency(rows, getRequestActivityTimestamp, row => row.status, now);
  expect(groups[0].key).toBe('active_now');
  expect(groups[0].items.map(row => row.id)).toEqual(['new-activity', 'older-active']);
  expect(groups[1].key).toBe('today');
  expect(groups[1].items.map(row => row.id)).toEqual(['finished']);
  expect(sortRequestsByActivity(rows).map(row => row.id)).toEqual(['new-activity','finished','older-active']);
  expect(sortRequestsByActivity(rows,'asc').map(row => row.id)).toEqual(['older-active','new-activity','finished']);
});

test('the demo fixture orders activity ahead of pagination just like the live request query',()=>{
  const source = require('fs').readFileSync('src/demo/recoveredDemoStore.js','utf8');
  const ordering = source.indexOf('r = sortRequestsByActivity(');
  expect(ordering).toBeGreaterThan(0);
  expect(ordering).toBeLessThan(source.indexOf('r = r.slice(o, o + c);', ordering));
});
