import React,{act} from 'react';
import {createRoot} from 'react-dom/client';
import {HospitalFleetOperationsPanel} from './HospitalFleetOperationsPanel';

jest.mock('../../../features/copilot',()=>({CopilotActionButton:()=>null,createFleetReadinessRequest:()=>({})}));
jest.mock('../../modals/hospital/HospitalWorkflowLayout',()=>({
 WorkFlowPanel:({children})=><section>{children}</section>,
 WorkflowActions:({children})=><footer>{children}</footer>,
 WorkflowHeading:({title})=><h1>{title}</h1>,
 WorkflowBack:({children,onClick,disabled})=><button onClick={onClick} disabled={disabled}>{children}</button>,
 WorkflowPrimary:({children,onClick,disabled})=><button onClick={onClick} disabled={disabled}>{children}</button>,
 WorkflowRow:({label,detail})=><p>{label}: {detail}</p>,
 WorkflowGroup:({children})=><div>{children}</div>,
 WorkflowField:({children})=><div>{children}</div>,
 WorkflowProgress:()=>null,
}));
describe('End duty review panel',()=>{
 let host,root,ops;
 const record={id:'unit',call_sign:'Unit 12',profile_id:'driver'};
 const render=async(overrides={})=>await act(async()=>root.render(<HospitalFleetOperationsPanel ops={{...ops,...overrides}} record={record} name="Fleet"/>));
 const button=(name)=>[...host.querySelectorAll('button')].find(x=>x.textContent===name);
 beforeEach(()=>{globalThis.IS_REACT_ACT_ENVIRONMENT=true;host=document.createElement('div');document.body.appendChild(host);root=createRoot(host);ops={panelOpen:true,phase:'staff-end-review',duty:{driverName:'Synthetic Driver'},saveEndDuty:jest.fn(),back:jest.fn(),startEndDuty:jest.fn(),checkEndDuty:jest.fn()}});
 afterEach(async()=>{await act(async()=>root.unmount());host.remove();delete globalThis.IS_REACT_ACT_ENVIRONMENT});
 it('shows exact unit and driver, next consequence, and explicit confirmation',async()=>{
  await render();expect(host.textContent).toContain('Unit 12');expect(host.textContent).toContain('Synthetic Driver');expect(host.textContent).toContain('Staffing history stays intact');expect(host.textContent).toContain('cannot dispatch');
  expect(ops.saveEndDuty).not.toHaveBeenCalled();await act(async()=>button('End duty').click());expect(ops.saveEndDuty).toHaveBeenCalledTimes(1);
 });
 it('does not offer save before exact reviewed duty and uses read-only recheck when uncertain',async()=>{
  await render({phase:'staff-end-uncertain',error:'Unknown outcome'});expect(button('End duty')).toBeUndefined();await act(async()=>button('Check saved duty').click());expect(ops.checkEndDuty).toHaveBeenCalledTimes(1);
  await render({duty:null,loading:true});expect(button('Check again').disabled).toBe(true);
 });
});
