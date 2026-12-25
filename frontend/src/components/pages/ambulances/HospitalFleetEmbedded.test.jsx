import React,{act} from 'react';
import {createRoot} from 'react-dom/client';
import {HospitalFleetEmbedded} from './HospitalFleetEmbedded';
import {useAmbulancesQuery} from '../../../hooks/useAmbulancesQuery';
import {useAuth} from '../../../contexts/AuthContext';

jest.mock('../../../hooks/useAmbulancesQuery',()=>({useAmbulancesQuery:jest.fn()}));
jest.mock('../../../contexts/AuthContext',()=>({useAuth:jest.fn()}));
jest.mock('./HospitalFleetWorkspace',()=>({HospitalFleetWorkspace:({controller,embedded,onBack})=>
  <section data-embedded={embedded} data-mode={controller.state.modalMode||'list'}>
    {controller.data.ambulances.map(unit=><p key={unit.id}>{unit.call_sign}</p>)}
    <button onClick={controller.actions.handleCreate}>Add</button><button onClick={controller.actions.handleModalClose}>Cancel draft</button>
    <button onClick={controller.pagination.nextPage}>More</button><button onClick={onBack}>Hospital</button>
  </section>}));
const H='11111111-1111-4111-8111-111111111111';
const OTHER='22222222-2222-4222-8222-222222222222';
const ORG='33333333-3333-4333-8333-333333333333';
const hospital={id:H,name:'Demo facility',organization_id:ORG};
const actor=(role,organizationId=ORG)=>({isAdmin:()=>role==='admin',isOrgAdmin:()=>role==='org_admin',orgId:organizationId,profile:{organization_id:organizationId}});
describe('embedded scoped fleet',()=>{
 let root,host,onBack;
 const click=async label=>{const element=[...host.querySelectorAll('button')].find(e=>e.textContent===label);expect(element).toBeTruthy();await act(async()=>element.click());};
 const render=async props=>act(async()=>root.render(<HospitalFleetEmbedded hospital={hospital} onBack={onBack} {...props}/>));
 beforeEach(()=>{jest.clearAllMocks();globalThis.IS_REACT_ACT_ENVIRONMENT=true;host=document.createElement('div');document.body.appendChild(host);root=createRoot(host);onBack=jest.fn();useAuth.mockReturnValue(actor('org_admin'));useAmbulancesQuery.mockReturnValue({ambulances:[{id:'a',hospital_id:H,call_sign:'A01'},{id:'b',hospital_id:OTHER,call_sign:'FOREIGN'}],count:25,loading:false,isFetching:false,refetch:jest.fn()});});
 afterEach(async()=>{await act(async()=>root.unmount());host.remove();delete globalThis.IS_REACT_ACT_ENVIRONMENT;});
 test('one hospital query, filters any cross-hospital placeholder and handles local create/back',async()=>{
   await render({});
   expect(useAmbulancesQuery).toHaveBeenLastCalledWith(expect.objectContaining({filters:{hospital:H},offset:0,limit:20}));
   expect(host.textContent).toContain('A01');expect(host.textContent).not.toContain('FOREIGN');
   expect(host.querySelector('[data-embedded=true]')).toBeTruthy();
   await click('Add');expect(host.querySelector('[data-mode=create]')).toBeTruthy();
   await click('Cancel draft');expect(host.querySelector('[data-mode=list]')).toBeTruthy();
   await click('More');expect(useAmbulancesQuery).toHaveBeenLastCalledWith(expect.objectContaining({filters:{hospital:H},offset:0,limit:40}));
   await click('Hospital');expect(onBack).toHaveBeenCalledTimes(1);
 });
 test('denied user cannot even query the fleet',async()=>{
   useAuth.mockReturnValue(actor('org_admin',OTHER));await render({});
   expect(useAmbulancesQuery).not.toHaveBeenCalled();expect(host.textContent).toContain('not available to your account');
 });
 test('direct create intent opens local draft without route navigation',async()=>{
   await render({initialCreate:true});expect(host.querySelector('[data-mode=create]')).toBeTruthy();
 });
});
