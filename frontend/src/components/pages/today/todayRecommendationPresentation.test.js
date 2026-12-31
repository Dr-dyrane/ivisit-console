import {getTodayRecommendationPresentation as project} from './todayRecommendationPresentation';
import {buildToday} from './todaySummaryModel';
import {buildActionRows} from './todayActionModel';
import {buildGlanceItems} from './todayGlanceModel';
import {ROLE_COPY} from './todayRoleModel';

const fixture={roleKind:'admin',live:true,emergencyReviewCount:2,emergencyActiveCount:3,approvalCount:801,providerCount:541,visitCount:4};
it.each(['admin','org_admin','dispatcher','provider','driver','sponsor','viewer'])('only shows actual blockers, not routine destination rows, for %s',roleKind=>{
  const f={...fixture,roleKind,roleCopy:ROLE_COPY[roleKind]};
  const rows=buildActionRows(f);
  const result=project({hero:buildToday(f),rows,glanceItems:buildGlanceItems(f)});
  expect(result.glance.length).toBeLessThanOrEqual(2);
  expect(result.recommendations).toEqual(rows.filter(row=>row.disabled&&row.disabledReason));
  expect(result.recommendations.every(row=>row.disabled)).toBe(true);
});
it('uses exact visible deck for deduplication and restores a legacy hidden shortcut',()=>{
 const metricCards=[{path:'/emergencies',label:'Assigned requests'},{path:'/map',label:'Live map'},{path:'/support-tickets',label:'Unused'}];
 const help={path:'/support-tickets',label:'Support'};
 const result=project({hero:{path:'/emergencies'},metricCards,glanceItems:[help],quickActions:[help,{path:'/map'}]});
 expect(result.glance).toEqual(metricCards.slice(0,2));
 expect(result.shortcuts).toEqual([help]);
});
it('keeps real readiness advice even when a hero, card or shortcut already uses its route',()=>{
 const warning={id:'ivi-staffing',path:'/ambulances',label:'An ambulance needs a driver'};
 const result=project({hero:{path:'/ambulances'},metricCards:[{path:'/ambulances'}],quickActions:[{path:'/ambulances'}],readinessRecommendation:warning});
 expect(result.proactive).toBe(warning);
 expect(result.shortcuts).toEqual([]);
});
