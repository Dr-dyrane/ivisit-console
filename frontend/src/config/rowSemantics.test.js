import { ROW_SEMANTICS, exactRowCount, readNavigationCount, metricTrend, ROW_COUNT_TTL_MS } from './rowSemantics';
test('flat record, metrics, filter and navigation families have no decorative separators or forward caret',()=>{
 for(const name of ['record','metric','filter','navigation']){
  expect(ROW_SEMANTICS[name]).toMatchObject({hairline:false,forwardCaret:false});
 }
 expect(ROW_SEMANTICS.action).toMatchObject({hairline:false,forwardCaret:'disclosure-only'});
 for(const name of ['setting','field'])expect(ROW_SEMANTICS[name]).toMatchObject({hairline:'when-needed',forwardCaret:'disclosure-only'});
});
test('zero is distinct from unknown; stale and future counts are suppressed',()=>{
 expect(exactRowCount(0)).toBe(0);
 for(const v of [null,undefined,'0',-1,NaN,1.5,Infinity])expect(exactRowCount(v)).toBeNull();
 expect(readNavigationCount({value:0,observedAt:1000},1000)).toBe(0);
 expect(readNavigationCount({value:12,observedAt:1000},1001+ROW_COUNT_TTL_MS)).toBeNull();
 expect(readNavigationCount({value:12,observedAt:1000},999)).toBeNull();
});
test('a trend requires a named comparable period; direction is independent of domain polarity',()=>{
 const source={current:15,previous:10,period:'last week',sameScope:true};
 expect(metricTrend(source)).toEqual({direction:'up',tone:'muted',delta:5,period:'last week'});
 expect(metricTrend({...source,polarity:'lower'}).tone).toBe('danger');
 expect(metricTrend({...source,polarity:'higher'}).tone).toBe('success');
 expect(metricTrend({...source,current:5,polarity:'lower'})).toMatchObject({direction:'down',tone:'success',delta:-5});
 expect(metricTrend({...source,current:10})).toMatchObject({direction:'flat',tone:'muted'});
 expect(metricTrend({...source,sameScope:false})).toBeNull();
 expect(metricTrend({...source,period:''})).toBeNull();
 expect(metricTrend({...source,previous:null})).toBeNull();
});

test('the approved shared flat surfaces do not reintroduce decorative rules or menu arrows',()=>{
 const fs=require('fs'),path=require('path');
 const read=file=>fs.readFileSync(path.resolve(process.cwd(),'src',file),'utf8');
 for(const file of ['components/common/FilterSheet.jsx','components/mobile/hospitals/HospitalStatisticsSheet.jsx','components/mobile/requests/RequestStatisticsSheet.jsx','components/mobile/ambulances/FleetStatisticsSheet.jsx','components/mobile/pricing/PricingStatisticsSheet.jsx','components/navigation/MobileNavMenu.jsx']){
   expect(read(file)).not.toMatch(/<Hairline\b/);
 }
 const menu=read('components/navigation/MobileNavMenu.jsx');
 expect(menu).not.toMatch(/<ChevronRight\b|<ChevronDown\b/);
 expect(menu).toContain('readNavigationCount(navigationCounts[item.path])');
 expect(menu).toContain('menuNavigation.more.length}</RowTrailingValue>');
});
