import {buildToday} from './todaySummaryModel';
import {buildGlanceItems} from './todayGlanceModel';
import {buildActionRows} from './todayActionModel';
import {getTodayRoleCopy} from './todayRoleModel';
import {getPageDataStartupDomainsForRole} from '../../../config/pageDataAccess';
import {getTodayQuickActions} from './todayQuickActionsModel';
const values={roleKind:'provider',live:true,emergencyReviewCount:0,emergencyActiveCount:0};
const getRows=(opts)=>buildActionRows({...opts,roleCopy:getTodayRoleCopy(opts.roleKind,opts.providerType)});
test.each(['doctor','clinic'])('%s schedule is unavailable until identity and exact count resolve',providerType=>{
 const input={...values,providerType,visitCount:null,visitUnavailableReason:'No clinician identity is linked to this account.'};
 expect(buildToday(input)).toMatchObject({headline:'Schedule unavailable',status:'Unavailable',path:'/visits'});
 expect(buildGlanceItems(input).find(i=>i.label==='Visits')).toMatchObject({value:'Unavailable',tone:'warning'});
 expect(getRows(input).find(i=>i.id==='visits').meta).toBe('Schedule unavailable');
 expect(buildToday({...input,visitCount:0}).headline).toBe('No visits right now');
 expect(buildToday({...input,visitCount:2}).headline).toBe('2 visit items');
});
test('pharmacy home uses existing request/help/settings routes, not a clinician schedule',()=>{
 const input={...values,providerType:'pharmacy',visitCount:null};
 expect(buildToday(input)).toMatchObject({headline:'Pharmacy workspace',primaryAction:'Open requests',path:'/emergencies'});
 expect(buildGlanceItems(input).some(i=>i.path==='/visits')).toBe(false);
 expect(getRows(input).some(i=>i.path==='/visits')).toBe(false);
 expect(getTodayQuickActions({role:'provider',provider_type:'pharmacy'}).some(i=>i.path==='/visits')).toBe(false);
 expect(getPageDataStartupDomainsForRole('provider','/','pharmacy')).toEqual(['emergency']);
});
