import {getHospitalMobileStats,getHospitalLead,getHospitalHeadline,reportedCount} from './hospitalMobileStatsModel';

test('hospital stats use exact facility counts and only reported capacity from current page',()=>{
  const stats={total:12,available:7,busy:2,full:1,verified:8,exactCounts:true,emergency:99,active:99};
  const rows=[{available_beds:4,ambulances_count:2},{available_beds:7,ambulances_count:null},{available_beds:null,ambulances_count:0}];
  expect(getHospitalMobileStats(stats,rows)).toEqual({total:12,available:7,busy:2,full:1,other:2,verified:8,notVerified:4,visibleCount:3,beds:{value:11,reported:2},fleet:{value:2,reported:2}});
  expect(getHospitalMobileStats({...stats,exactCounts:false},[])).toMatchObject({total:null,available:null,verified:null,beds:{value:null,reported:0}});
  expect(reportedCount(null)).toBeNull();
  expect(reportedCount(0)).toBe(0);
});
test('lead is truthful in loading, failure, empty, all available and partial availability states',()=>{
  const stats={total:2,available:2,busy:0,full:0,exactCounts:true};
  expect(getHospitalLead({stats,scopeCount:2})).toMatchObject({label:'All available',subhead:'2 hospitals in this view'});
  expect(getHospitalLead({stats:{...stats,available:1,busy:1},scopeCount:1}).label).toBe('1 hospital busy');
  expect(getHospitalLead({stats:{...stats,available:0,busy:2},scopeCount:2}).label).toBe('2 hospitals busy');
  expect(getHospitalLead({stats:{...stats,available:1,busy:0},scopeCount:2}).label).toBe('1 hospital available');
  expect(getHospitalLead({stats:{...stats,total:0,available:0},scopeCount:0}).label).toBe('No hospitals');
  expect(getHospitalLead({stats,loading:true}).label).toBe('Loading');
  expect(getHospitalLead({stats,error:true}).label).toBe('Refresh needed');
  expect(getHospitalLead({stats:null}).label).toBe('Availability unknown');
});

test('full and busy signals prioritize actual scoped status, and explicit filters toggle back to all',()=>{
 const stats={exactCounts:true,total:4,available:2,busy:1,full:1,verified:4};
 expect(getHospitalLead({stats,scopeCount:4})).toMatchObject({label:'1 hospital marked full',tone:'danger',actionFilter:'full'});
 expect(getHospitalLead({stats,statusFilter:'full'})).toMatchObject({label:'1 hospital marked full',tone:'danger',actionFilter:'all',subhead:'1 hospital in this view'});
 expect(getHospitalLead({stats,statusFilter:['available','busy']})).toMatchObject({label:'1 hospital busy',tone:'warning',actionFilter:'busy',subhead:'3 hospitals in this view'});
 expect(getHospitalLead({stats,statusFilter:'available'})).toMatchObject({label:'2 hospitals available',actionFilter:'all'});
 expect(getHospitalLead({stats:{...stats,exactCounts:false}})).toMatchObject({label:'Availability unknown',actionFilter:null});
 expect(getHospitalLead({stats:{...stats,full:0,available:3},statusFilter:'full'})).toMatchObject({label:'No hospitals marked full',tone:'muted',actionFilter:'all'});
});

test('summary never invents availability from incomplete, filtered or failed data',()=>{
  const stats={exactCounts:true,total:6,available:3};
  expect(getHospitalHeadline({stats})).toBe('3 of 6 facilities marked available');
  expect(getHospitalHeadline({stats:{exactCounts:true,total:1,available:1}})).toBe('1 of 1 facility marked available');
  expect(getHospitalHeadline({stats:{exactCounts:true,total:0,available:0}})).toBe('No facilities registered');
  expect(getHospitalHeadline({stats:{...stats,exactCounts:false}})).toBe('Review facility availability');
  expect(getHospitalHeadline({stats:{...stats,available:7}})).toBe('Review facility availability');
  expect(getHospitalHeadline({stats,error:true})).toBe('Refresh facility availability');
  expect(getHospitalHeadline({stats,loading:true})).toBe('Checking facility availability');
});
test('a single empty inventory is different from occupied capacity or a partial page',()=>{
  const stats={total:1,available:0,busy:0,full:1,verified:1,exactCounts:true};
  const rows=[{total_beds:0,available_beds:0}];
  expect(getHospitalLead({stats,rows}).label).toBe('Bed capacity not set');
  expect(getHospitalLead({stats,rows:[{total_beds:2,available_beds:0}]}).label).toBe('1 hospital marked full');
  expect(getHospitalLead({stats:{...stats,total:2,full:2},rows}).label).toBe('2 hospitals marked full');
});

test('a search with no matches says nothing about registration',()=>{
  const empty={exactCounts:true,total:0,available:0,busy:0,full:0};
  expect(getHospitalHeadline({stats:empty,searching:true})).toBe('No matching hospitals');
  expect(getHospitalLead({stats:empty,searching:true}).label).toBe('Search');
  expect(getHospitalHeadline({stats:empty,searching:true,error:true})).toBe('Refresh facility availability');
});
