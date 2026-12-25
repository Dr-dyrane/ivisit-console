import React,{act} from 'react';
import {createRoot} from 'react-dom/client';
import {HospitalModal} from './HospitalModal';
import {buildHospitalMetadataChanges,isHospitalEditField} from './hospital/hospitalModalModel';
jest.mock('@/lib/utils',()=>({cn:(...args)=>args.filter(Boolean).join(' ')}),{virtual:true});
jest.mock('../../contexts/AuthContext',()=>({useAuth:()=>({isAdmin:()=>false,isOrgAdmin:()=>true})}));
jest.mock('react-router-dom',()=>({useNavigate:()=>jest.fn()}));
jest.mock('../ui/ModalShell',()=>({ModalShell:({children,footer})=><div>{children}{footer}</div>}));
jest.mock('./hospital/useHospitalBedData',()=>({useHospitalBedData:()=>({activeReservations:[],loadBedData:jest.fn()})}));
jest.mock('./hospital/HospitalPricingSection',()=>({HospitalPricingSection:()=>null}));

describe('facility metadata focused edit',()=>{
 const hospital={id:'facility-1',name:'Northside Hospital',address:'Sample Avenue',phone:'123',type:'standard',specialties:['General'],features:['Lab'],verified:true,available_beds:4,total_beds:12,status:'available'};
 let host,root,onSave,onClose;
 const click=async label=>{const btn=[...host.querySelectorAll('button')].find(e=>e.textContent.trim()===label);expect(btn).toBeTruthy();await act(async()=>btn.click());};
 const setInput=async(value)=>{const input=host.querySelector('#phone');await act(async()=>{Object.getOwnPropertyDescriptor(HTMLInputElement.prototype,'value').set.call(input,value);input.dispatchEvent(new Event('input',{bubbles:true}));});};
 beforeEach(async()=>{
  globalThis.IS_REACT_ACT_ENVIRONMENT=true;host=document.createElement('div');document.body.appendChild(host);root=createRoot(host);onSave=jest.fn().mockResolvedValue(true);onClose=jest.fn();
  await act(async()=>root.render(<HospitalModal isOpen hospital={hospital} mode="edit" onSave={onSave} onClose={onClose}/>));
 });
 afterEach(async()=>{await act(async()=>root.unmount());host.remove();delete globalThis.IS_REACT_ACT_ENVIRONMENT;});
 test('review contains only changed contact field and no mutation before confirmation',async()=>{
  expect(host.querySelector('#phone')).toBeNull();await click('Location and contact');await setInput('456');await click('Continue');
  expect(host.textContent).toContain('Review facility changes');expect(host.textContent).toContain('Was: 123');expect(host.textContent).toContain('Now: 456');expect(onSave).not.toHaveBeenCalled();
  await click('Save changes');expect(onSave).toHaveBeenCalledWith({phone:'456'});expect(onClose).toHaveBeenCalledTimes(1);
 });
 test('unrelated and non-admin verification fields cannot enter metadata delta',()=>{
  expect(buildHospitalMetadataChanges(hospital,{...hospital,phone:' 456 ',verified:false,total_beds:99,service_types:['new'],status:'closed'},false)).toEqual({phone:'456'});
 });
 test('contextual phone edit exposes only that field, preserves review draft, sends one exact change',async()=>{
  await act(async()=>root.render(<HospitalModal isOpen hospital={hospital} mode="edit" initialEditStage="location" initialField="phone" onSave={onSave} onClose={onClose}/>));
  expect(host.textContent).toContain('Change phone');
  expect(host.querySelector('#address')).toBeNull();
  await setInput('456');await click('Continue');expect(onSave).not.toHaveBeenCalled();
  await click('Back');expect(host.querySelector('#phone').value).toBe('456');expect(host.querySelector('#address')).toBeNull();
  await click('Continue');await click('Save changes');expect(onSave).toHaveBeenCalledWith({phone:'456'});expect(host.textContent).toContain('Phone updated');expect(onClose).toHaveBeenCalledTimes(0);await click('Done');expect(onClose).toHaveBeenCalledTimes(1);
 });
 test('contextual field authorization excludes wrong category, operational fields and non-admin verification',()=>{
  expect(isHospitalEditField('location','phone',false)).toBe(true);
  expect(isHospitalEditField('details','phone',true)).toBe(false);
  expect(isHospitalEditField('details','total_beds',true)).toBe(false);
  expect(isHospitalEditField('system','verified',false)).toBe(false);
  expect(isHospitalEditField('system','verified',true)).toBe(true);
 });
});
