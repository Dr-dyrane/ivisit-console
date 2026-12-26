import React,{act} from 'react';
import {createRoot} from 'react-dom/client';
import {useFleetReadinessSummary} from './useFleetReadinessSummary';
import {readScopedUnit} from './useHospitalFleetUnit';
import {driverManagementService as svc} from '../../../services/driverManagementService';
jest.mock('./useHospitalFleetUnit',()=>({readScopedUnit:jest.fn()}));
jest.mock('../../../services/driverManagementService',()=>({driverManagementService:{getDispatchReadiness:jest.fn()}}));
const U='00000000-1111-4000-8000-000000000041', O='00000000-1111-4000-8000-000000000002', H='00000000-1111-4000-8000-000000000003';
const record={id:U,hospital_id:H,organization_id:O,status:'available',updated_at:'2026-12-26'};
const snapshot={ambulance_id:U,organization_id:O,request_id:null,ready:true,status_ready:true,staffed:true,responder_eligible:true,organization_ready:true,facility_ready:true,organization_match:true,located:true,telemetry_fresh:true,type_supported:true,no_conflicting_call:true};
let result,root,host;
const unit={record,actorKey:'org',actor:{role:'org_admin',organization_id:O}};
function Harness({enabled=true,context=unit}){result=useFleetReadinessSummary(context,enabled);return null;}
beforeEach(()=>{globalThis.IS_REACT_ACT_ENVIRONMENT=true;host=document.createElement('div');root=createRoot(host);jest.resetAllMocks();readScopedUnit.mockResolvedValue({record,station:{id:H,organization_id:O}});svc.getDispatchReadiness.mockResolvedValue(snapshot);});
afterEach(async()=>{await act(async()=>root.unmount());delete globalThis.IS_REACT_ACT_ENVIRONMENT;});
it('checks upon opening, refreshes on focus, never implies ready on a failed read',async()=>{
 await act(async()=>root.render(<Harness/>));expect(result).toBe('ready');
 svc.getDispatchReadiness.mockResolvedValueOnce({...snapshot,ready:false,telemetry_fresh:false});
 await act(async()=>window.dispatchEvent(new Event('focus')));expect(result).toBe('not-ready');
 svc.getDispatchReadiness.mockRejectedValueOnce(new Error('network'));
 await act(async()=>window.dispatchEvent(new Event('focus')));expect(result).toBe('unknown');
 await act(async()=>root.render(<Harness enabled={false}/>));expect(result).toBe('unchecked');
 const calls=svc.getDispatchReadiness.mock.calls.length;
 await act(async()=>window.dispatchEvent(new Event('focus')));expect(svc.getDispatchReadiness).toHaveBeenCalledTimes(calls);
});
it('rejects incorrect scope and inconsistent result',async()=>{
 svc.getDispatchReadiness.mockResolvedValueOnce({...snapshot,organization_id:'wrong'});
 await act(async()=>root.render(<Harness/>));expect(result).toBe('unknown');
 svc.getDispatchReadiness.mockResolvedValueOnce({...snapshot,ready:false});
 await act(async()=>window.dispatchEvent(new Event('focus')));expect(result).toBe('unknown');
});
