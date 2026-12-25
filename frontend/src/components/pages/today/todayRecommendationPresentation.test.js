import {getTodayRecommendationPresentation as project} from './todayRecommendationPresentation';
import {buildToday} from './todaySummaryModel';
import {buildActionRows} from './todayActionModel';
import {buildGlanceItems} from './todayGlanceModel';
import {ROLE_COPY} from './todayRoleModel';

const fixture={roleKind:'admin',live:true,emergencyReviewCount:2,emergencyActiveCount:3,approvalCount:801,providerCount:541,visitCount:4};
it.each([false,true])('shows the platform admin facts once (expanded=%s)',expanded=>{
  const f={...fixture,roleCopy:ROLE_COPY.admin};
  const hero=buildToday(f);
  const result=project({hero,rows:buildActionRows(f),glanceItems:buildGlanceItems(f),expanded,quickActions:[{path:'/emergencies'},{path:'/hospitals'}]});
  expect(result.subhead).toBeNull();
  expect(result.recommendations.map(row=>row.id)).toEqual(['approvals','staff','organizations']);
  expect(result.shortcuts.map(row=>row.path)).toEqual(['/hospitals']);
  expect(result.glance.map(row=>row.label)).toEqual(expanded?[]:['Approvals','Staff']);
});
it.each(['admin','org_admin','dispatcher','provider','driver','sponsor','viewer'])('preserves unique actionable routes for %s',roleKind=>{
  const f={...fixture,roleKind,roleCopy:ROLE_COPY[roleKind]};
  const hero=buildToday(f),rows=buildActionRows(f),glanceItems=buildGlanceItems(f);
  const result=project({hero,rows,glanceItems,expanded:true});
  const actual=[hero.path,...result.recommendations.filter(row=>!row.disabled).map(row=>row.path),...result.glance.map(row=>row.path)].filter(Boolean);
  expect(new Set(actual).size).toBe(actual.length);
  expect(new Set(actual)).toEqual(new Set([hero.path,...rows.filter(row=>!row.disabled).map(row=>row.path),...glanceItems.filter(row=>row.label!=='Role').map(row=>row.path)].filter(Boolean)));
  expect(result.recommendations.filter(row=>row.disabled)).toEqual(rows.filter(row=>row.disabled));
});
