import React,{act} from 'react';
import {createRoot} from 'react-dom/client';
import {useHospitalFleetOperations,eligibleRoster,canStaffUnit,isScopedReadiness,validStaffing,canEndDriverDuty,validEndedDuty} from './useHospitalFleetOperations';
import {readScopedUnit} from './useHospitalFleetUnit';
import {driverManagementService as svc} from '../../../services/driverManagementService';
jest.mock('../../../lib/supabase',()=>({demoPreviewEnabled:false}));
jest.mock('./useHospitalFleetUnit',()=>({readScopedUnit:jest.fn()}));
jest.mock('../../../services/driverManagementService',()=>({driverManagementService:{getEligibleResponders:jest.fn(),getActiveStaffing:jest.fn(),staffResponder:jest.fn(),getDispatchReadiness:jest.fn(),getStaffingRecord:jest.fn(),endDriverDuty:jest.fn()}}));
const id=n=>'00000000-1111-4000-8000-0000000000'+String(n).padStart(2,'0');
const H=id(3),O=id(2),U=id(41),R=id(51),OTHER=id(52),STAFF=id(61);
const record={id:U,hospital_id:H,organization_id:O,status:'offline',call_sign:'A01',profile_id:null,current_call:null};
const station={id:H,organization_id:O},actor={role:'org_admin',organization_id:O};
const responder={responder_id:R,provider_type:'driver',full_name:'Demo responder',is_available:true,linked_ambulance_id:null,active_request_id:null};
const roster=[responder,{...responder,responder_id:OTHER,linked_ambulance_id:id(42)}, {...responder,responder_id:id(53),active_request_id:id(71)}, {...responder,responder_id:id(54),provider_type:'doctor'}];
const next={...record,profile_id:R};
const staffing={id:STAFF,ambulance_id:U,responder_id:R,organization_id:O,duty_role:'driver',status:'active',starts_at:'2020-01-01T00:00:00Z',ends_at:null};
const snapshot={ambulance_id:U,request_id:null,organization_id:O,ready:false,status_ready:false,staffed:true,responder_eligible:true,organization_ready:true,facility_ready:true,organization_match:true,located:false,telemetry_fresh:false,type_supported:true,no_conflicting_call:true};
describe('hospital staffing and readiness',()=>{
 let host,root,latest;
 const accept=jest.fn(),refresh=jest.fn(),unit={record,actor,actorKey:'org',phase:'summary',acceptOperationRecord:accept};
 const exact=r=>({record:r,station});
 beforeEach(()=>{jest.resetAllMocks();globalThis.IS_REACT_ACT_ENVIRONMENT=true;host=document.createElement('div');document.body.appendChild(host);root=createRoot(host);
  readScopedUnit.mockResolvedValue(exact(record));svc.getEligibleResponders.mockResolvedValue(roster);
  svc.staffResponder.mockResolvedValue({success:true,ambulance_id:U,responder_id:R,staffing_id:STAFF});svc.getActiveStaffing.mockResolvedValue(staffing);svc.getDispatchReadiness.mockResolvedValue(snapshot);
 });
 afterEach(async()=>{await act(async()=>root.unmount());host.remove();delete globalThis.IS_REACT_ACT_ENVIRONMENT;});
 function Harness(){latest=useHospitalFleetOperations({unit,stationId:H,refreshFleet:refresh});return null;}
 async function render(){await act(async()=>root.render(<Harness/>));}
 async function review(){await render();await act(async()=>latest.startStaff());expect(latest.roster).toEqual([responder]);act(()=>latest.select(R));act(()=>latest.next());act(()=>latest.next());expect(latest.phase).toBe('staff-review');}
 it('filters eligible roster and never treats a linked-other, active, or wrong role as eligible',()=>{
  expect(eligibleRoster(roster,record)).toEqual([responder]);expect(canStaffUnit({...record,current_call:id(71)})).toBe(false);expect(canStaffUnit({...record,status:'on_scene'})).toBe(false);
 });
 it('requires exact in-window active staffing and matching receiver snapshot',()=>{
  expect(validStaffing(staffing,next,O,R,STAFF)).toBe(true);expect(validStaffing({...staffing,organization_id:OTHER},next,O,R,STAFF)).toBe(false);
  expect(validStaffing({...staffing,ends_at:'2021-01-01T00:00:00Z'},next,O,R,STAFF)).toBe(false);
  expect(isScopedReadiness(snapshot,record,O)).toBe(true);expect(isScopedReadiness({...snapshot,ready:true},record,O)).toBe(false);
  expect(isScopedReadiness({...snapshot,organization_id:OTHER},record,O)).toBe(false);
 });
 it('saves once via canonical staffing RPC, then confirms exact active staffing and profile projection',async()=>{
  await review();readScopedUnit.mockResolvedValueOnce(exact(record)).mockResolvedValueOnce(exact(next));
  await act(async()=>Promise.all([latest.save(),latest.save()]));
  expect(svc.staffResponder).toHaveBeenCalledTimes(1);expect(svc.staffResponder).toHaveBeenCalledWith(U,R);
  expect(svc.getActiveStaffing).toHaveBeenCalledWith(U,O);expect(accept).toHaveBeenCalledWith(next);expect(latest.notice.detail).toBe('Responder assigned');expect(latest.phase).toBe('idle');
 });
 it('blocks a now-linked responder before command',async()=>{
  await review();svc.getEligibleResponders.mockResolvedValue([{...responder,linked_ambulance_id:id(42)}]);
  await act(async()=>latest.save());expect(svc.staffResponder).not.toHaveBeenCalled();expect(latest.phase).toBe('staff-choose');
 });
 it('blocks current unit changed/active before command',async()=>{
  await review();readScopedUnit.mockResolvedValue(exact({...record,current_call:id(71)}));await act(async()=>latest.save());expect(svc.staffResponder).not.toHaveBeenCalled();expect(latest.phase).toBe('staff-choose');
 });
 it('allows an explicit retry after an authoritative SQL rejection',async()=>{
  await review();svc.staffResponder.mockRejectedValueOnce({code:'P0001'});await act(async()=>latest.save());expect(latest.phase).toBe('staff-review');expect(latest.notice).toBeNull();
  readScopedUnit.mockResolvedValueOnce(exact(record)).mockResolvedValueOnce(exact(next));await act(async()=>latest.save());expect(svc.staffResponder).toHaveBeenCalledTimes(2);expect(latest.notice.detail).toBe('Responder assigned');
 });
 it('uncertain readback cannot repeat staffing; exact read-only check confirms',async()=>{
  await review();readScopedUnit.mockResolvedValueOnce(exact(record)).mockResolvedValueOnce(exact(next));svc.getActiveStaffing.mockResolvedValueOnce(null);
  await act(async()=>latest.save());expect(latest.phase).toBe('staff-uncertain');expect(latest.notice).toBeNull();
  await act(async()=>latest.save());expect(svc.staffResponder).toHaveBeenCalledTimes(1);
  readScopedUnit.mockResolvedValue(exact(next));await act(async()=>latest.check());
  expect(latest.phase).toBe('idle');expect(svc.staffResponder).toHaveBeenCalledTimes(1);
 });
 it('cancel before the command makes no write',async()=>{await review();act(()=>latest.clear());expect(latest.phase).toBe('idle');expect(svc.staffResponder).not.toHaveBeenCalled();});
 it('readiness is read-only; an out-of-scope or inconsistent snapshot is not rendered',async()=>{
  await render();svc.getDispatchReadiness.mockResolvedValueOnce({...snapshot,organization_id:OTHER});await act(async()=>latest.startReadiness());expect(latest.readiness).toBeNull();expect(latest.error).toContain('could not be checked');
  await act(async()=>latest.startReadiness());expect(latest.readiness.ready).toBe(false);expect(svc.getDispatchReadiness).toHaveBeenCalledWith(U,null);expect(svc.staffResponder).not.toHaveBeenCalled();
 });
 it('refreshes open readiness on foreground, drops failed snapshots, and stops on close',async()=>{
  await render();await act(async()=>latest.startReadiness());expect(latest.readiness.ready).toBe(false);
  const ready=Object.fromEntries(Object.entries(snapshot).map(([key,value])=>[key,typeof value==='boolean'?true:value]));
  svc.getDispatchReadiness.mockResolvedValueOnce(ready);
  await act(async()=>window.dispatchEvent(new Event('focus')));expect(latest.readiness.ready).toBe(true);
  svc.getDispatchReadiness.mockRejectedValueOnce(new Error('network'));
  await act(async()=>latest.refreshReadiness());expect(latest.readiness).toBeNull();expect(latest.error).toContain('could not be checked');
  act(()=>latest.clear());const calls=svc.getDispatchReadiness.mock.calls.length;
  await act(async()=>window.dispatchEvent(new Event('focus')));expect(svc.getDispatchReadiness).toHaveBeenCalledTimes(calls);
 });

});

describe('idle duty end only',()=>{
 let root,host,latest;
 const revision='2026-12-31T01:02:03Z';
 const linked={...record,profile_id:R,updated_at:revision,telemetry_lease_expires_at:'2027-01-01T00:00:00Z'};
 const final={...linked,profile_id:null,location_received_at:null,telemetry_lease_expires_at:null,updated_at:'2026-12-31T01:02:05Z'};
 const active={...staffing};
 const ended={...staffing,status:'ended',ends_at:'2026-12-31T01:02:04Z',end_reason:'driver_duty_ended'};
 const driver={...responder,linked_ambulance_id:U};
 const receipt={success:true,ambulance_id:U,responder_id:R,organization_id:O,staffing_id:STAFF,ends_at:ended.ends_at,profile_id:null,location_received_at:null,telemetry_lease_expires_at:null};
 const accept=jest.fn(),refresh=jest.fn();
 let unit;
 beforeEach(()=>{jest.resetAllMocks();globalThis.IS_REACT_ACT_ENVIRONMENT=true;host=document.createElement('div');document.body.appendChild(host);root=createRoot(host);
  unit={record:linked,actor:{...actor,id:id(7)},actorKey:'org',phase:'summary',acceptOperationRecord:accept};
  readScopedUnit.mockResolvedValue({record:linked,station});svc.getActiveStaffing.mockResolvedValue(active);svc.getEligibleResponders.mockResolvedValue([driver]);svc.endDriverDuty.mockResolvedValue(receipt);svc.getStaffingRecord.mockResolvedValue(ended);
 });
 afterEach(async()=>{await act(async()=>root.unmount());host.remove();delete globalThis.IS_REACT_ACT_ENVIRONMENT});
 function Harness(){latest=useHospitalFleetOperations({unit,stationId:H,refreshFleet:refresh});return null;}
 async function render(){await act(async()=>root.render(<Harness/>))}
 async function review(){await render();await act(async()=>latest.startEndDuty());expect(latest.phase).toBe('staff-end-review');expect(latest.duty.id).toBe(STAFF)}
 function successfulReadback(){readScopedUnit.mockResolvedValueOnce({record:linked,station}).mockResolvedValueOnce({record:final,station});svc.getActiveStaffing.mockResolvedValueOnce(active).mockResolvedValueOnce(null)}
 it('exposes only idle linked unit and admin roles',()=>{
  expect(canEndDriverDuty(linked,actor)).toBe(true);
  for(const v of [{profile_id:null},{retired_at:revision},{current_call:id(71)},{status:'returning'},{updated_at:null}])expect(canEndDriverDuty({...linked,...v},actor)).toBe(false);
  expect(canEndDriverDuty(linked,{role:'dispatcher'})).toBe(false);
 });
 it('ends exactly one scoped idle duty, verifies ended history, no lease or active link',async()=>{
  await review();successfulReadback();
  await act(async()=>Promise.all([latest.saveEndDuty(),latest.saveEndDuty()]));
  expect(svc.endDriverDuty).toHaveBeenCalledTimes(1);
  expect(svc.endDriverDuty).toHaveBeenCalledWith({ambulanceId:U,staffingId:STAFF,responderId:R,expectedUpdatedAt:revision});
  expect(svc.getStaffingRecord).toHaveBeenCalledWith(STAFF,U,O);expect(accept).toHaveBeenCalledWith(final);expect(latest.notice.detail).toBe('Driver duty ended');expect(latest.phase).toBe('idle');
  expect(svc.staffResponder).not.toHaveBeenCalled();
 });
 it('does not send on stale unit revision, changed driver or active run',async()=>{
  await review();readScopedUnit.mockResolvedValue({record:{...linked,updated_at:'2027-01-01T00:00:00Z'},station});
  await act(async()=>latest.saveEndDuty());expect(svc.endDriverDuty).not.toHaveBeenCalled();expect(latest.duty).toBeNull();
 });
 it('rejects a mismatched exact staffing record before confirmation',async()=>{
  svc.getActiveStaffing.mockResolvedValue({...active,organization_id:OTHER});await render();await act(async()=>latest.startEndDuty());expect(latest.duty).toBeNull();expect(svc.endDriverDuty).not.toHaveBeenCalled();
 });
 it('makes no write on cancel',async()=>{await review();act(()=>latest.clear());expect(svc.endDriverDuty).not.toHaveBeenCalled();expect(latest.phase).toBe('idle')});
 it('does not retry an uncertain write; read-only check resolves it',async()=>{
  await review();readScopedUnit.mockResolvedValueOnce({record:linked,station}).mockResolvedValueOnce({record:final,station});
  svc.getActiveStaffing.mockResolvedValueOnce(active);svc.getStaffingRecord.mockResolvedValueOnce(null);
  await act(async()=>latest.saveEndDuty());expect(latest.phase).toBe('staff-end-uncertain');expect(latest.notice).toBeNull();
  await act(async()=>latest.saveEndDuty());expect(svc.endDriverDuty).toHaveBeenCalledTimes(1);
  readScopedUnit.mockResolvedValue({record:final,station});svc.getStaffingRecord.mockResolvedValue(ended);svc.getActiveStaffing.mockResolvedValue(null);
  await act(async()=>latest.checkEndDuty());expect(latest.notice.detail).toBe('Driver duty ended');expect(svc.endDriverDuty).toHaveBeenCalledTimes(1);
 });
 it('does not accept stale telemetry, wrong assignment, or history which is not ended',()=>{
  expect(validEndedDuty(ended,final,O,active)).toBe(true);
  expect(validEndedDuty({...ended,id:OTHER},final,O,active)).toBe(false);
  expect(validEndedDuty({...ended,status:'active'},final,O,active)).toBe(false);
  expect(validEndedDuty(ended,{...final,telemetry_lease_expires_at:revision},O,active)).toBe(false);
  expect(validEndedDuty(ended,{...final,profile_id:R},O,active)).toBe(false);
 });
 it('server active-care denial keeps no success or automatic retry',async()=>{
  await review();svc.endDriverDuty.mockRejectedValue({code:'23514',message:'DRIVER_DUTY_ACTIVE_CARE'});await act(async()=>latest.saveEndDuty());
  expect(latest.error).toContain('Resolve this driver');expect(latest.notice).toBeNull();await act(async()=>latest.saveEndDuty());expect(svc.endDriverDuty).toHaveBeenCalledTimes(1);
 });
});
