import { mobileVisitStates, getCompactVisitHeading, visitWhen } from './mobileVisitsModel';

describe('compact visit status KPIs', () => {
  it('keeps Scheduled as a status filter instead of overloading it as a source switch', () => {
    expect(mobileVisitStates.map((state) => state.id)).toEqual([
      'all',
      'today',
      'scheduled',
      'in_progress',
      'completed',
      'cancelled',
    ]);
  });
});

test('headings distinguish source and active state, preserve loading and failure copy', () => {
 expect(getCompactVisitHeading({viewMode:'all',activeKpi:'scheduled',count:7})).toEqual({title:'Visits',noun:'visit',summary:'7 scheduled visits'});
 expect(getCompactVisitHeading({viewMode:'scheduled',activeKpi:'scheduled',count:1})).toEqual({title:'Appointments',noun:'appointment',summary:'1 scheduled appointment'});
 expect(getCompactVisitHeading({viewMode:'scheduled',activeKpi:'cancelled',count:2}).summary).toBe('2 cancelled or missed appointments');
 expect(getCompactVisitHeading({viewMode:'scheduled',activeKpi:'today',count:0}).summary).toBe('0 appointments today');
 expect(getCompactVisitHeading({viewMode:'all',count:0,loading:true}).summary).toBeNull();
 expect(getCompactVisitHeading({viewMode:'all',count:0,failed:true}).summary).toBeNull();
});
test('upcoming appointment groups by actual slot while history retains activity recency', () => {
 const item={sourceKind:'scheduled_visit',status:'scheduled',scheduled_start_at:'2030-01-01',updated_at:'2026-01-01'};
 expect(visitWhen(item)).toBe('2030-01-01');
 expect(visitWhen({...item,status:'completed'})).toBe('2026-01-01');
 expect(visitWhen({...item,sourceKind:'generic_visit'})).toBe('2026-01-01');
});
