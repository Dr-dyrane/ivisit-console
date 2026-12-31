import { mobileVisitStates, getCompactVisitHeading, getCompactVisitFields, getCompactVisitGroups, visitWhen } from './mobileVisitsModel';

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


test('care type identifies otherwise identical patient/time rows without filling unknown or repeating driver context',()=>{
 const visit={sourceKind:'emergency_visit',updated_at:'2020-01-15T12:00:00Z'};
 expect(getCompactVisitFields(visit,{serviceType:'Bed',careTeam:{kind:'doctor'}}).subtitle).toBe('Bed');
 expect(getCompactVisitFields(visit,{serviceType:'Ambulance',careTeam:{kind:'responder',name:'Ada Reed'}}).subtitle).toBe('Driver: Ada Reed');
 expect(getCompactVisitFields(visit,{serviceType:'Visit',careTeam:{kind:'doctor'}}).subtitle).toBeNull();
});

test('historical appointment calendar headings describe activity without changing recency grouping or scheduled slot',()=>{
 const now=new Date(2026,11,31,14);
 const historical={id:'history',sourceKind:'scheduled_visit',status:'completed',scheduled_start_at:new Date(2026,11,29,9).toISOString(),updated_at:new Date(2026,11,31,8).toISOString()};
 const future={id:'future',sourceKind:'scheduled_visit',status:'scheduled',scheduled_start_at:new Date(2026,11,31,17).toISOString(),updated_at:new Date(2026,11,31,8).toISOString()};
 const active={id:'active',sourceKind:'scheduled_visit',status:'in_progress',scheduled_start_at:new Date(2026,11,28,9).toISOString(),updated_at:new Date(2026,11,31,8).toISOString()};
 const groups=getCompactVisitGroups([historical,future,active],{now});
 expect(groups.map(group=>[group.key,group.label,group.items.map(row=>row.id)])).toEqual([
   ['active_now','Active now',['active']],['upcoming','Upcoming',['future']],['today','Activity today',['history']]
 ]);
 expect(visitWhen(historical)).toBe(historical.updated_at);
 const staleScheduled={...future,id:'stale',scheduled_start_at:new Date(2026,11,31,9).toISOString()};
 const tablet=getCompactVisitGroups([historical,staleScheduled].map(source=>({id:source.id,source})),{now,project:row=>row.source});
 expect(tablet[0].label).toBe('Today · activity and appointments');
 expect(tablet[0].items.map(row=>row.id)).toEqual(['stale','history']);
});
