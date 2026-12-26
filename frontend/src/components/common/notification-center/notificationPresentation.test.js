import { formatNotificationTime, groupNotificationsByDay, notificationDate } from './notificationPresentation';

describe('notification calendar and relative age', () => {
  const now = new Date(2026, 11, 26, 12, 0, 0);
  const elapsed = minutes => new Date(now.getTime() - minutes * 60000);
  it.each([[0,'Just now'], [5,'5m ago'], [300,'5h ago'], [1440,'1d ago'], [8*1440,'8d ago'], [160*1440,'5mo ago'], [730*1440,'2y ago']])('keeps %s minutes relative', (minutes, expected) => {
    expect(formatNotificationTime(elapsed(minutes), now)).toBe(expected);
  });
  it('uses one valid date for both grouping and age', () => {
    const n = { id:'fallback', timestamp:'invalid', created_at:elapsed(1440).toISOString() };
    expect(notificationDate(n).toISOString()).toBe(n.created_at);
    expect(groupNotificationsByDay([n],now)[0].label).toBe('Yesterday');
    expect(formatNotificationTime(notificationDate(n),now)).toBe('1d ago');
  });
  it('updates calendar grouping without changing the notification data across midnight', () => {
    const items = [{id:'n',created_at:new Date(2026,11,25,23,59).toISOString()}];
    expect(groupNotificationsByDay(items,new Date(2026,11,25,23,59,30))[0].label).toBe('Today');
    expect(groupNotificationsByDay(items,new Date(2026,11,26,0,1))[0].label).toBe('Yesterday');
  });
  it('does not fabricate a date for invalid values', () => {
    expect(formatNotificationTime('invalid',now)).toBe('');
    expect(groupNotificationsByDay([{id:'bad',timestamp:'invalid'}],now)[0].label).toBe('Earlier');
  });
});
