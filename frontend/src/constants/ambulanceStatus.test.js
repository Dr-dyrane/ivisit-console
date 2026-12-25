import {getFleetStatus,getAmbulanceStatusLabel,getAmbulanceStatusToneClass} from './ambulanceStatus';
test('availability is reported status, never readiness; absent status stays unknown',()=>{
 expect(getFleetStatus({status:' Available '})).toBe('available');
 expect(getAmbulanceStatusLabel('available')).toBe('Available');
 for(const row of [{},{status:null},{status:''},{status:'   '}]) {
  expect(getFleetStatus(row)).toBe('unknown');
  expect(getAmbulanceStatusLabel(getFleetStatus(row))).toBe('Not reported');
  expect(getAmbulanceStatusToneClass(getFleetStatus(row))).toContain('bg-muted');
 }
});
