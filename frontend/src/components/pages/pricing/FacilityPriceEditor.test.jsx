import React,{act} from 'react';
import {createRoot} from 'react-dom/client';
import {FacilityPriceEditor,exactFacilityPrice,availableNewPrices} from './FacilityPriceEditor';
import {loadFacilityPricing,changeFacilityPrice} from '../../../services/pricing/facilityPricing';
jest.mock('../../../services/pricing/facilityPricing',()=>({...jest.requireActual('../../../services/pricing/facilityPricing'),loadFacilityPricing:jest.fn(),changeFacilityPrice:jest.fn()}));
jest.mock('../../mobile/canon/WorkflowSheetNavigation',()=>({WorkflowSheetHeader:({title,onBack})=><h2>{title}<button onClick={onBack}>Back</button></h2>}));
jest.mock('../../modals/hospital/HospitalWorkflowLayout',()=>({
 WorkflowGroup:({children})=><div>{children}</div>, WorkflowActions:({children})=><div>{children}</div>,
 WorkflowPrimary:({children,...props})=><button {...props}>{children}</button>,
 WorkflowRow:({label,detail,onClick})=>onClick?<button onClick={onClick}>{label}</button>:<div>{label} {detail}</div>,
 WorkflowInput:({label,focusOnEntry,...props})=><input aria-label={label} {...props}/>
}));
const selected={id:'rule',family:'room',type:'icu',hospitalId:'hospital',source:'facility',name:'ICU Bed',amount:20,updatedAt:'yesterday'};
const snapshot={facility:{id:'hospital',name:'Central'},rows:[selected,{...selected,id:'fallback',type:'standard',source:'fallback',name:'Standard Bed'}],configurable:[{...selected,id:null,type:'private',source:'unconfigured',name:'Private Bed',amount:null}]};
const projected={id:'rule',family:'room',type:'icu',hospital_id:'hospital',amount:20,updated_at:'yesterday'};
test('exact facility match and available create rates do not admit wrong scope or existing override',()=>{
 expect(exactFacilityPrice(snapshot,projected)).toBe(selected);
 for(const row of [{...projected,id:'other'},{...projected,hospital_id:'other'},{...projected,amount:21},{...projected,updated_at:'today'},{...projected,id:'fallback'}])expect(exactFacilityPrice(snapshot,row)).toBeNull();
 expect(availableNewPrices(snapshot).map(row=>row.id)).toEqual(['fallback',null]);
});
test('edit and create use one explicit facility, confirmation and verified response',async()=>{
 globalThis.IS_REACT_ACT_ENVIRONMENT=true;
 const host=document.createElement('div');document.body.append(host);const root=createRoot(host);
 const confirmed=jest.fn(), saving=jest.fn();
 const click=async label=>{const button=[...host.querySelectorAll('button')].find(node=>node.textContent===label);expect(button).toBeTruthy();await act(async()=>button.click());};
 try{
  loadFacilityPricing.mockResolvedValue(snapshot);
  changeFacilityPrice.mockResolvedValue(snapshot);
  await act(async()=>root.render(<FacilityPriceEditor hospitalId="hospital" price={projected} onConfirmed={confirmed} onSavingChange={saving}/>));
  expect(host.textContent).toContain('Edit price');
  await click('Continue');expect(changeFacilityPrice).not.toHaveBeenCalled();
  expect(host.querySelector('input')).toBeNull();expect(host.textContent).toContain('New price');
  await click('Back');expect(host.querySelector('input').value).toBe('20');await click('Continue');
  await click('Save changes');expect(changeFacilityPrice).toHaveBeenCalledWith({hospitalId:'hospital',selected,amount:'20'});
  expect(confirmed).toHaveBeenCalledWith(selected);expect(saving.mock.calls).toEqual([[true],[false]]);
  await act(async()=>root.render(<FacilityPriceEditor key="create" hospitalId="hospital" onConfirmed={confirmed}/>));
  expect(host.textContent).not.toContain('ICU Bed');expect(host.textContent).toContain('Select a price');
  await click('Standard Bed');expect(host.textContent).toContain('Add price');
  await click('Continue');expect(changeFacilityPrice).toHaveBeenCalledTimes(1);
 }finally{act(()=>root.unmount());host.remove();delete globalThis.IS_REACT_ACT_ENVIRONMENT;}
});
