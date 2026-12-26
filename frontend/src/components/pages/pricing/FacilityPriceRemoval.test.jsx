import React,{act} from 'react';
import {createRoot} from 'react-dom/client';
import {FacilityPriceRemoval} from './FacilityPriceRemoval';
import {loadFacilityPricing,previewFacilityPriceRemoval,confirmFacilityPriceRemoval} from '../../../services/pricing/facilityPricing';
jest.mock('../../../services/pricing/facilityPricing',()=>({loadFacilityPricing:jest.fn(),previewFacilityPriceRemoval:jest.fn(),confirmFacilityPriceRemoval:jest.fn()}));
jest.mock('../../mobile/canon/WorkflowSheetNavigation',()=>({WorkflowSheetHeader:({title,onBack})=><h2>{title}<button onClick={onBack}>Back</button></h2>}));
jest.mock('../../modals/hospital/HospitalWorkflowLayout',()=>({WorkflowGroup:({children})=><div>{children}</div>,WorkflowActions:({children})=><div>{children}</div>,WorkflowPrimary:({children,...props})=><button {...props}>{children}</button>,WorkflowRow:({label,detail,trailingValue})=><div>{label} {detail} {trailingValue}</div>}));
const selected={id:'rule',family:'room',type:'icu',hospitalId:'hospital',source:'facility',name:'ICU Bed',amount:50,updatedAt:'yesterday'};
const price={id:'rule',family:'room',type:'icu',hospital_id:'hospital',amount:50,updated_at:'yesterday'};
const fallback={icu:{amount:25,currency:'USD',source:'default',row_id:null}};
test('requires reviewed fallback before removal and reports only a confirmed result',async()=>{
 globalThis.IS_REACT_ACT_ENVIRONMENT=true;
 const host=document.createElement('div');document.body.append(host);const root=createRoot(host);
 const confirmed=jest.fn();
 loadFacilityPricing.mockResolvedValue({facility:{name:'Central'},rows:[selected]});
 previewFacilityPriceRemoval.mockResolvedValue(fallback);
 confirmFacilityPriceRemoval.mockRejectedValueOnce(new Error('changed')).mockResolvedValueOnce(fallback);
 const click=async label=>{const b=[...host.querySelectorAll('button')].find(x=>x.textContent===label);expect(b).toBeTruthy();await act(async()=>b.click());};
 try{
  await act(async()=>root.render(<FacilityPriceRemoval hospitalId="hospital" price={price} onConfirmed={confirmed}/>));
  expect(host.textContent).toContain('$25.00');expect(confirmFacilityPriceRemoval).not.toHaveBeenCalled();
  await click('Confirm removal');expect(confirmed).not.toHaveBeenCalled();expect(host.textContent).toContain('could not be confirmed');
  await click('Review again');await click('Confirm removal');
  expect(confirmFacilityPriceRemoval).toHaveBeenLastCalledWith({hospitalId:'hospital',selected,fallback});
  expect(confirmed).toHaveBeenCalledWith({removed:true,id:'rule'});
 }finally{act(()=>root.unmount());host.remove();delete globalThis.IS_REACT_ACT_ENVIRONMENT;}
});
