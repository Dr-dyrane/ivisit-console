import {getHospitalMobileStats,getHospitalLead,reportedCount} from './hospitalMobileStatsModel';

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
  expect(getHospitalLead({stats:{...stats,available:1,busy:1},scopeCount:1}).label).toBe('Some available');
  expect(getHospitalLead({stats:{...stats,available:0,busy:2},scopeCount:2}).label).toBe('None available');
  expect(getHospitalLead({stats:{...stats,available:1,busy:0},scopeCount:2}).label).toBe('Some available');
  expect(getHospitalLead({stats:{...stats,total:0,available:0},scopeCount:0}).label).toBe('No hospitals');
  expect(getHospitalLead({stats,loading:true}).label).toBe('Loading');
  expect(getHospitalLead({stats,error:true}).label).toBe('Refresh needed');
  expect(getHospitalLead({stats:null}).label).toBe('Availability unknown');
});
