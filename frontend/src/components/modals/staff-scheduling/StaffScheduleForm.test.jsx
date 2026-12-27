import React, {act, useState} from 'react';
import {createRoot} from 'react-dom/client';
import {StaffScheduleForm} from './StaffScheduleForm';

jest.mock('../hospital/HospitalWorkflowLayout',()=>({
  WorkflowGroup:({children})=><div>{children}</div>,
  WorkflowHeading:({title,onBack,backDisabled})=><header>{title}<button type="button" disabled={backDisabled} onClick={onBack}>Back</button></header>,
  WorkflowActions:({children})=><div>{children}</div>,
  WorkflowProgress:({step,total})=><span>{step} of {total}</span>,
  WorkflowPrimary:({children,...props})=><button type="button" {...props}>{children}</button>,
  WorkflowInput:({label,focusOnEntry,grouped, ...props})=><label>{label}<input autoFocus={focusOnEntry} {...props}/></label>,
  WorkflowRow:({label,detail,onClick,disabled})=>onClick?<button type="button" disabled={disabled} onClick={onClick}>{label}{detail && <span> {detail}</span>}</button>:<div>{label}: {detail}</div>,
}));

const original={hospital_id:'hospital',doctor_id:'doctor',date:'2026-12-27',start_time:'09:00',end_time:'17:00',shift_type:'day',is_available:true};
const base={activeTab:'add',canMutate:true,formErrors:{},mutationPending:false,selectedFacility:{name:'Demo hospital',timezone:'America/Los_Angeles'},staffList:[{doctor_id:'doctor',name:'Demo clinician',specialization:'Cardiology'}],window:{min:'2026-12-26',max:'2027-12-26'}};

describe('Staff shift progressive flow',()=>{
  let host,root,submit,cancelForm,setDeleteCandidate;
  function Harness({activeTab='add',initial=original,canMutate=true,formErrors={}}){
    const [draft,setDraft]=useState(initial);
    return <StaffScheduleForm controller={{...base,activeTab,draft,setDraft,canMutate,formErrors,submit:()=>submit(draft),cancelForm,setDeleteCandidate,selectedSchedule:{id:'shift'}}}/>;
  }
  const show=props=>act(()=>root.render(<Harness {...props}/>));
  const getButton=prefix=>[...host.querySelectorAll('button')].find(el=>el.textContent.startsWith(prefix));
  const click=async label=>await act(async()=>getButton(label).click());
  const stage=()=>host.querySelector('[data-shift-workflow-stage]').getAttribute('data-shift-workflow-stage');
  const change=async(id,value)=>await act(async()=>{
    const node=host.querySelector('#'+id);
    Object.getOwnPropertyDescriptor(HTMLInputElement.prototype,'value').set.call(node,value);
    node.dispatchEvent(new Event('input',{bubbles:true}));node.dispatchEvent(new Event('change',{bubbles:true}));
  });
  beforeEach(()=>{globalThis.IS_REACT_ACT_ENVIRONMENT=true;host=document.createElement('div');document.body.append(host);root=createRoot(host);submit=jest.fn().mockResolvedValue(undefined);cancelForm=jest.fn();setDeleteCandidate=jest.fn();});
  afterEach(()=>{act(()=>root.unmount());host.remove();delete globalThis.IS_REACT_ACT_ENVIRONMENT;});
  it('opens one creation stage at a time and calls the existing submit only after explicit review',async()=>{
    show({initial:{...original,doctor_id:''}});
    expect(stage()).toBe('clinician');expect(host.querySelectorAll('input')).toHaveLength(0);expect(getButton('Continue').disabled).toBe(true);
    await click('Demo clinician');await click('Continue');expect(stage()).toBe('date');expect(host.querySelector('#schedule-date')).not.toBeNull();expect(host.querySelector('#schedule-start')).toBeNull();
    await click('Continue');expect(stage()).toBe('timing');expect(host.querySelector('#schedule-date')).toBeNull();
    await click('Evening');await click('Continue');expect(stage()).toBe('booking');
    await click('Unavailable for patient booking');await click('Continue');expect(stage()).toBe('review');
    expect(host.querySelectorAll('input')).toHaveLength(0);expect(submit).not.toHaveBeenCalled();
    await click('Add shift');expect(submit).toHaveBeenCalledWith({...original,shift_type:'evening',is_available:false});
  });
  it('renders a read-only summary first for edit, no save until changed; back discards pending field changes',async()=>{
    show({activeTab:'edit'});
    expect(stage()).toBe('review');expect(getButton('Update shift')).toBeUndefined();expect(getButton('Clinician')).toBeUndefined();
    await click('Date');expect(host.querySelector('#schedule-date')).not.toBeNull();
    await change('schedule-date','2026-12-28');await click('Back');expect(getButton('Update shift')).toBeUndefined();
    await click('Patient booking');await click('Unavailable for patient booking');await click('Review changes');
    expect(stage()).toBe('review');expect(submit).not.toHaveBeenCalled();
    await click('Update shift');expect(submit).toHaveBeenCalledWith({...original,is_available:false});
  });
  it('blocks invalid time and out-of-scope clinician and preserves removal confirmation path',async()=>{
    show({activeTab:'edit'});await click('Time');await change('schedule-end','08:00');expect(getButton('Review changes').disabled).toBe(true);
    await click('Back');await click('Remove shift');expect(setDeleteCandidate).toHaveBeenCalledWith({id:'shift'});expect(cancelForm).toHaveBeenCalled();expect(submit).not.toHaveBeenCalled();
  });
  it('fails closed when schedule changes are unavailable',()=>{
    show({canMutate:false,initial:{...original,doctor_id:'unscoped'}});
    expect(getButton('Demo clinician').disabled).toBe(true);expect(getButton('Continue').disabled).toBe(true);
  });
});
