import React, { act } from 'react';
import { createRoot } from 'react-dom/client';
import { MapSelectedRequest } from './MapSelectedRequest';
import { useAuth } from '../../contexts/AuthContext';
import { useEmergencyRequestQuery } from '../../hooks/useEmergencyQuery';
import { useEmergencyRequestCommands } from '../pages/requests/useEmergencyRequestCommands';
import { MobileEmergencyDetailSheet } from '../mobile/requests/MobileEmergencyDetailSheet';

jest.mock('../../contexts/AuthContext',()=>({useAuth:jest.fn()}));
jest.mock('../../hooks/useEmergencyQuery',()=>({useEmergencyRequestQuery:jest.fn()}));
jest.mock('../../hooks/useFeedback',()=>({useFeedback:()=>({})}));
jest.mock('../../hooks/useReadableLocation',()=>({useReadableLocation:()=>null}));
jest.mock('../../utils/visitContextUtils',()=>({fetchRequestVisitIdentity:jest.fn()}));
jest.mock('../../utils/emergencyRequestMapper',()=>({buildEmergencyRenderProjection:()=>({})}));
jest.mock('../pages/requests/useEmergencyRequestCommands',()=>({useEmergencyRequestCommands:jest.fn()}));
jest.mock('../mobile/requests/MobileEmergencyDetailSheet',()=>({MobileEmergencyDetailSheet:jest.fn(()=>null)}));
jest.mock('../mobile/requests/RequestConfirmationSheet',()=>({RequestConfirmationSheet:()=>null}));

const row={id:'synthetic-map-request',service_type:'ambulance',status:'accepted'};
const authFor=(overrides={})=>({
  loading:false,user:{id:'synthetic-operator'},profile:{role:'org_admin',organization_id:'synthetic-org'},
  canOperateDispatch:()=>true,isAdmin:()=>false,isOrgAdmin:()=>true,isProvider:()=>false,...overrides,
});
const commandMocks=()=>({
  confirmationModal:{isOpen:false},completeModal:{open:false},
  handleDispatch:jest.fn(),handleComplete:jest.fn(),handleProcessCash:jest.fn(),
  handleDelete:jest.fn(),executeComplete:jest.fn(),
});
let host,root,auth,query,commands;
const refresh=jest.fn();
const mount=()=>act(()=>root.render(<MapSelectedRequest requestId={row.id} refresh={refresh}/>));
const commandBody=()=>host.querySelector('[data-map-canonical-request]');
beforeEach(()=>{
  jest.clearAllMocks();
  globalThis.IS_REACT_ACT_ENVIRONMENT=true;
  host=document.createElement('div');root=createRoot(host);
  auth=authFor();query={isSuccess:true,fetchedAfterMount:false,request:row,refetch:jest.fn()};
  commands=commandMocks();
  useAuth.mockImplementation(()=>auth);
  useEmergencyRequestQuery.mockImplementation(()=>query);
  useEmergencyRequestCommands.mockImplementation(()=>commands);
});
afterEach(()=>{
  act(()=>root.unmount());delete globalThis.IS_REACT_ACT_ENVIRONMENT;
});
test('withholds the actual Map request body until fresh exact scoped evidence arrives',()=>{
  mount();
  expect(host.textContent).toContain('Loading request');
  expect(commandBody()).toBeNull();
  expect(MobileEmergencyDetailSheet).not.toHaveBeenCalled();
  query={...query,fetchedAfterMount:true};
  mount();
  expect(commandBody().dataset.mapCanonicalRequest).toBe(row.id);
  const props=MobileEmergencyDetailSheet.mock.calls.at(-1)[0];
  expect(props.controller.activeRequest).toBe(row);
  expect(props.onDispatch).toBe(commands.handleDispatch);
  expect(props.onComplete).toBe(commands.handleComplete);
  expect(props.onCancel).toBe(commands.handleDelete);
  expect(props.onProcessCash).toBe(commands.handleProcessCash);
  expect(useEmergencyRequestCommands.mock.calls.at(-1)[0]).toMatchObject({user:auth.user,fetchRequests:refresh,canOperateDispatch:auth.canOperateDispatch});
  expect(useEmergencyRequestQuery).toHaveBeenCalledWith(row.id);
  expect(props.canManageRequests).toBe(true);
  expect(props.canCompleteRequest(row)).toBe(false);
  expect(commands.handleDispatch).not.toHaveBeenCalled();
  expect(commands.handleComplete).not.toHaveBeenCalled();
});
test('never renders retained request commands after scoped query denial',()=>{
  query={...query,fetchedAfterMount:true};mount();
  expect(commandBody()).not.toBeNull();
  MobileEmergencyDetailSheet.mockClear();
  query={...query,error:new Error('scope denied')};mount();
  expect(commandBody()).toBeNull();
  expect(host.textContent).toContain('Request unavailable in your current scope');
  expect(MobileEmergencyDetailSheet).not.toHaveBeenCalled();
});
test('rejects a mismatched request identity even after fresh success',()=>{
  query={...query,fetchedAfterMount:true,request:{...row,id:'foreign-request'}};
  mount();
  expect(commandBody()).toBeNull();
  expect(host.textContent).toContain('Request unavailable in your current scope');
  expect(MobileEmergencyDetailSheet).not.toHaveBeenCalled();
});
test('actor change remounts scoped body and waits for fresh authorization',()=>{
  query={...query,fetchedAfterMount:true};mount();
  expect(commandBody()).not.toBeNull();
  auth=authFor({user:{id:'synthetic-other'},profile:{role:'org_admin',organization_id:'other-org'}});
  query={...query,fetchedAfterMount:false};
  mount();
  expect(commandBody()).toBeNull();
  expect(host.textContent).toContain('Loading request');
});
test('authenticated scoped provider retains limited controls and absent auth mounts no body',()=>{
  auth=authFor({profile:{role:'provider',organization_id:'synthetic-org'},canOperateDispatch:()=>false,isOrgAdmin:()=>false,isProvider:()=>true});
  query={...query,fetchedAfterMount:true};mount();
  const props=MobileEmergencyDetailSheet.mock.calls.at(-1)[0];
  expect(props.canManageRequests).toBe(false);
  expect(props.canOpenFinance).toBe(false);
  expect(props.canCompleteRequest(row)).toBe(false);
  auth={...auth,user:null};mount();
  expect(commandBody()).toBeNull();
});
