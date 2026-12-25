import React,{act} from 'react';
import {createRoot} from 'react-dom/client';
import {HospitalBedCapacityFlow} from './HospitalBedCapacityFlow';
import * as service from '../../../services/hospitals/bedCapacity';

jest.mock('../../../lib/supabase',()=>({supabase:{from:jest.fn(),rpc:jest.fn()}}));
jest.mock('../../../services/authService',()=>({getCurrentUser:jest.fn()}));
jest.mock('../../../services/supabaseHelpers',()=>({withAudit:(_,__,fn)=>fn()}));
jest.mock('../../../services/hospitals/bedCapacity',()=>{
  const actual=jest.requireActual('../../../services/hospitals/bedCapacity');
  return {...actual,loadBedCapacity:jest.fn(),changeBedCapacity:jest.fn(),checkBedCapacity:jest.fn()};
});
const hospital={id:'00000000-1111-4000-8000-000000000001',name:'Northside'};
const snapshot={hospitalId:hospital.id,total:12,available:4,icu:1,activeCommitments:2,commitmentCount:2,commitmentsKey:"fixture"};
let host,root;
beforeEach(async()=>{
  jest.clearAllMocks();
  globalThis.IS_REACT_ACT_ENVIRONMENT=true;
  host=document.createElement('div');document.body.appendChild(host);root=createRoot(host);
  service.loadBedCapacity.mockResolvedValue(snapshot);
  service.changeBedCapacity.mockResolvedValue({confirmed:true,latest:{...snapshot,total:16}});
  await act(async()=>root.render(<HospitalBedCapacityFlow hospital={hospital}/>));
});
afterEach(async()=>{await act(async()=>root.unmount());host.remove();delete globalThis.IS_REACT_ACT_ENVIRONMENT;});
const button = label=>Array.from(host.querySelectorAll('button')).find(node=>node.textContent===label);
const enter=async value=>{
  const input=host.querySelector('#new-total-beds');
  await act(async()=>{Object.getOwnPropertyDescriptor(HTMLInputElement.prototype,'value').set.call(input,value);input.dispatchEvent(new Event('input',{bubbles:true}));});
};
const click=async label=>{expect(button(label)).toBeTruthy();await act(async()=>button(label).click());};
test('review exact intended capacity, single confirmation and verified success',async()=>{
  await enter('16');await click('Review');
  expect(host.textContent).toContain('12 → 16');
  await click('Confirm capacity');
  expect(host.textContent).toContain('New total confirmed.');
  expect(service.changeBedCapacity).toHaveBeenCalledTimes(1);
  expect(service.changeBedCapacity).toHaveBeenCalledWith({snapshot,next:'16'});
  expect(service.checkBedCapacity).not.toHaveBeenCalled();
});
test('uncertain save never retries; read-only check resolves observed state',async()=>{
  service.changeBedCapacity.mockRejectedValue(Object.assign(new Error('Not confirmed'),{code:'save_unconfirmed'}));
  service.checkBedCapacity.mockResolvedValue({confirmed:true,latest:{...snapshot,total:16}});
  await enter('16');await click('Review');await click('Confirm capacity');
  expect(host.querySelector('[role=alert]').textContent).toContain('Not confirmed');
  await click('Check current capacity');
  expect(host.textContent).toContain('New total confirmed.');
  expect(service.changeBedCapacity).toHaveBeenCalledTimes(1);
  expect(service.checkBedCapacity).toHaveBeenCalledTimes(1);
});
test('unsafe decrease cannot proceed',async()=>{
  await enter('5');
  expect(button('Review').disabled).toBe(true);
  expect(host.querySelector('[role=alert]').textContent).toMatch(/capacity|commitment|reserv|available/i);
  expect(service.changeBedCapacity).not.toHaveBeenCalled();
});

test('review is editable and Back returns to the draft, not the previous workspace',async()=>{
  await enter('15');await click('Review');await enter('16');
  expect(host.textContent).toContain('12 → 16');
  await click('Back');
  expect(host.querySelector('#new-total-beds').value).toBe('16');
  await click('Review');await click('Confirm capacity');
  expect(service.changeBedCapacity).toHaveBeenCalledWith({snapshot,next:'16'});
});
test('legitimate decrease requires explicit inventory confirmation and changing review value resets it',async()=>{
  await enter('11');await click('Review');
  expect(button('Confirm capacity').disabled).toBe(true);
  const checkbox=()=>host.querySelector('input[type=checkbox]');
  await act(async()=>checkbox().click());
  expect(button('Confirm capacity').disabled).toBe(false);
  await enter('10');
  expect(checkbox().checked).toBe(false);
  expect(button('Confirm capacity').disabled).toBe(true);
  await act(async()=>checkbox().click());await click('Confirm capacity');
  expect(service.changeBedCapacity).toHaveBeenCalledWith({snapshot,next:'10',confirmedInventory:true});
});
