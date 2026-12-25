import React,{act} from 'react';
import {createRoot} from 'react-dom/client';
import {useFleetContextPeek} from './useFleetContextPeek';
import {readScopedUnit} from './useHospitalFleetUnit';
import {driverManagementService as svc} from '../../../services/driverManagementService';
jest.mock('./useHospitalFleetUnit',()=>({readScopedUnit:jest.fn()}));
jest.mock('../../../services/driverManagementService',()=>({driverManagementService:{getDispatchReadiness:jest.fn(),getActiveStaffing:jest.fn(),staffResponder:jest.fn()}}));
const O='00000000-1111-4000-8000-000000000002', H='00000000-1111-4000-8000-000000000003', U='00000000-1111-4000-8000-000000000041';
const record={id:U,organization_id:O,hospital_id:H,license_plate:'DEMO-001',status:'available'};
const actor={role:'org_admin',organization_id:O},station={id:H,organization_id:O};
describe('draft-safe read-only context inspection',()=>{
 let host,root,latest,allowed;
 const unit={record,actor,actorKey:'org'};
 function Harness(){latest=useFleetContextPeek({unit,stationId:H,allowed});return null;}
 beforeEach(async()=>{jest.resetAllMocks();allowed=true;globalThis.IS_REACT_ACT_ENVIRONMENT=true;host=document.createElement('div');document.body.appendChild(host);root=createRoot(host);readScopedUnit.mockResolvedValue({record,station});await act(async()=>root.render(<Harness/>));});
 afterEach(async()=>{await act(async()=>root.unmount());host.remove();delete globalThis.IS_REACT_ACT_ENVIRONMENT;});
 test('reads exact current registration without writing and closes the temporary view',async()=>{
  await act(async()=>latest.open('registration'));expect(latest.data.record.license_plate).toBe('DEMO-001');expect(readScopedUnit).toHaveBeenCalledWith(record,H,actor);
  expect(svc.staffResponder).not.toHaveBeenCalled();act(()=>latest.close());expect(latest.kind).toBeNull();
 });
 test('pending workflow cannot open another context view',async()=>{
  allowed=false;await act(async()=>root.render(<Harness/>));await act(async()=>latest.open('registration'));expect(readScopedUnit).not.toHaveBeenCalled();expect(latest.kind).toBeNull();
 });
 test('wrong-scope readiness never exposes data and closing a read invalidates it',async()=>{
  svc.getDispatchReadiness.mockResolvedValue({ready:true,ambulance_id:U,organization_id:'wrong'});
  await act(async()=>latest.open('readiness'));expect(latest.data).toBeNull();expect(latest.error).toContain('could not be checked');
  let resolve;readScopedUnit.mockImplementation(()=>new Promise(r=>{resolve=r;}));
  await act(async()=>{void latest.open('unit');});act(()=>latest.close());await act(async()=>resolve({record,station}));expect(latest.kind).toBeNull();expect(latest.data).toBeNull();
 });
});
