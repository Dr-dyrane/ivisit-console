import React,{act} from 'react';
import {createRoot} from 'react-dom/client';
import {AmbulanceModalView} from './AmbulanceModalView';

jest.mock('../../ui/ModalShell',()=>({ModalShell:({children,footer,focusedMaterial=false})=><div data-sheet-material={focusedMaterial?'focused':'standard'}>{children}{footer}</div>}));
jest.mock('../../console/primitives',()=>({CopyChip:()=>null}));
jest.mock('./AmbulanceModalSections',()=>({
  AmbulanceUnitSection:()=> <p>Unit inputs</p>,
  AmbulanceStationSection:()=> <p>Station inputs</p>,
  AmbulanceStatusSection:()=> <p>Crew inputs</p>,
  AmbulanceLinkedWorkSection:()=> <p>Linked work</p>,
}));

describe('ambulance progressive disclosure',()=>{
  let host,root,props;
  const render=async(changes={})=>{props={...props,...changes};await act(async()=>root.render(<AmbulanceModalView {...props}/>));};
  const click=async(label)=>{const button=Array.from(host.querySelectorAll('button')).find(b=>b.textContent.includes(label));expect(button).toBeTruthy();await act(async()=>button.click());};
  beforeEach(()=>{
    globalThis.IS_REACT_ACT_ENVIRONMENT=true;host=document.createElement('div');document.body.appendChild(host);root=createRoot(host);
    props={formData:{call_sign:'Unit 1',type:'BLS',license_plate:'DEMO-001',crew:'Ada',vehicle_number:'123'}, stationName:'Northside',
      isCreate:true,isOpen:true,isView:false,canSubmit:true,loading:false,loadingHospitals:false,stationOutOfScope:false,
      status:'available',registrationStationReady:true,driver:{full_name:'Alex'},staffingReady:true,closeModal:jest.fn(),handleSubmit:jest.fn(e=>e.preventDefault())};
  });
  afterEach(async()=>{await act(async()=>root.unmount());host.remove();delete globalThis.IS_REACT_ACT_ENVIRONMENT;});
  test('creation identifies required fields and explains the optional vehicle number',async()=>{
    const {AmbulanceUnitSection}=jest.requireActual('./AmbulanceModalSections');
    await act(async()=>root.render(<AmbulanceUnitSection isCreate formData={props.formData} handleChange={jest.fn()} updateField={jest.fn()}/>));
    expect(host.textContent).toContain('Vehicle number is optional');
    for (const id of ['call-sign','care-level','license-plate']) {
      expect(host.querySelector('#ambulance-'+id).getAttribute('aria-required')).toBe('true');
    }
    expect(host.querySelector('#ambulance-vehicle-number').hasAttribute('aria-required')).toBe(false);
  });
  test('registration requires a plate but permits a blank vehicle number', async()=>{
    const formData={...props.formData,vehicle_number:''};
    const next=()=>Array.from(host.querySelectorAll('button')).find(b=>b.textContent==='Continue');
    await render({formData:{...formData,license_plate:' '}});
    expect(next().disabled).toBe(true);
    await render({formData});
    expect(next().disabled).toBe(false);
  });
  test('creation reveals one section at a time, preserves context, and submits only after review',async()=>{
    await render();
    expect(host.querySelector('[data-sheet-material]').dataset.sheetMaterial).toBe('standard');
    expect(host.textContent).toContain('Unit inputs');expect(host.textContent).not.toContain('Station inputs');
    await click('Continue');expect(host.textContent).toContain('Station inputs');expect(host.textContent).not.toContain('Unit inputs');
    await click('Continue');expect(host.textContent).toContain('Crew inputs');
    await click('Continue');expect(host.textContent).toContain('Review new unit');expect(host.textContent).toContain('Northside');
    expect(host.textContent).toContain('Call sign');
    expect(host.textContent).toContain('Plate');
    expect(host.textContent).not.toContain('Unit label');
    expect(host.textContent).not.toContain('Registration');
    expect(props.handleSubmit).not.toHaveBeenCalled();
    await click('Add unit');expect(props.handleSubmit).toHaveBeenCalledTimes(1);
  });
  test('edit opens task menu and a single selected section; Back preserves the draft',async()=>{
    await render({isCreate:false});
    expect(host.textContent).toContain('What would you like to change?');
    await click('Base station');expect(host.textContent).toContain('Station inputs');
    expect(host.textContent).not.toContain('Unit inputs');
    await click('Continue');expect(host.textContent).toContain('Review changes');
    await click('Back');expect(host.textContent).toContain('What would you like to change?');
    expect(props.handleSubmit).not.toHaveBeenCalled();
  });
  test('Assign later explicitly reviews an unstaffed unit before any write',async()=>{
    const deferDriver=jest.fn();
    await render({driver:null,staffingReady:false,canDeferDriver:true,deferDriver,canSubmit:false});
    await click('Continue');await click('Continue');await click('Assign later');
    expect(deferDriver).toHaveBeenCalledTimes(1);
    await render({assignLater:true,canSubmit:true});
    expect(host.textContent).toContain('Not assigned');
    expect(host.textContent).toContain('cannot be dispatched');
    expect(props.handleSubmit).not.toHaveBeenCalled();
    await click('Add unit');expect(props.handleSubmit).toHaveBeenCalledTimes(1);
  });
  test('an unauthorized station cannot proceed',async()=>{
    await render({stationOutOfScope:true});await click('Continue');
    expect(host.querySelector('button').disabled).toBe(true);
    await click('Continue');expect(host.textContent).toContain('Station inputs');
    expect(props.handleSubmit).not.toHaveBeenCalled();
  });
});
