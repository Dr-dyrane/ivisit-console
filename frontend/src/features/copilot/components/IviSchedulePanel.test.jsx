import React,{act} from 'react';
import {createRoot} from 'react-dom/client';
import {QueryClient,QueryClientProvider} from '@tanstack/react-query';
import {IviSchedulePanel} from './IviSchedulePanel';
import {canOfferIviSchedule, confirmIviSchedule,loadIviScheduleFacilities,loadIviScheduleRoster,facilityScheduleBounds} from '../../../services/staff-scheduling/iviSchedule';
jest.mock('../../../services/staff-scheduling/iviSchedule',()=>({
 canOfferIviSchedule:jest.fn(), confirmIviSchedule:jest.fn(), loadIviScheduleFacilities:jest.fn(),
 loadIviScheduleRoster:jest.fn(), facilityScheduleBounds:jest.fn()
}));
const profile={id:'synthetic-operator',role:'org_admin',organization_id:'org'};
const facility={id:'h',name:'Demo hospital',timezone:'UTC',timezone_confirmed_at:'2026-12-28T00:00:00Z',timezone_confirmation_source:'manual'};
const roster=[{doctor_id:'d',hospital_id:'h',name:'Demo clinician',specialization:'General'}];
describe('Ivi schedule draft uses the canonical progressive form',()=>{
 let host,root,onCancel,onBusy,onSettlement,queryClient;
 const find=label=>[...host.querySelectorAll('button')].find(btn=>btn.textContent.trim().startsWith(label));
 const click=async label=>act(async()=>{const node=find(label);expect(node).toBeTruthy();node.click();});
 const stage=()=>host.querySelector('[data-shift-workflow-stage]')?.getAttribute('data-shift-workflow-stage');
 const render=async(p=profile)=>act(async()=>root.render(<QueryClientProvider client={queryClient}><IviSchedulePanel profile={p} onCancel={onCancel} onBusy={onBusy} onSettlement={onSettlement}/></QueryClientProvider>));
 const review=async()=>{await click('Demo hospital');await click('Demo clinician');await click('Continue');await click('Continue');await click('Continue');await click('Continue');expect(stage()).toBe('review');};
 beforeEach(()=>{
  globalThis.IS_REACT_ACT_ENVIRONMENT=true;host=document.createElement('div');document.body.append(host);root=createRoot(host);
  queryClient=new QueryClient({defaultOptions:{queries:{retry:false}}});onCancel=jest.fn();onBusy=jest.fn();onSettlement=jest.fn();
  canOfferIviSchedule.mockImplementation(value=>value?.role==='org_admin');
  loadIviScheduleFacilities.mockResolvedValue([facility]);loadIviScheduleRoster.mockResolvedValue({facility,roster});
  facilityScheduleBounds.mockReturnValue({min:'2026-01-01',max:'2027-12-31'});confirmIviSchedule.mockResolvedValue({id:'synthetic-shift'});
 });
 afterEach(async()=>{await act(async()=>root.unmount());queryClient.clear();host.remove();delete globalThis.IS_REACT_ACT_ENVIRONMENT;jest.clearAllMocks();});
 it('does not mutate until final review; reports receipt only after canonical verified settlement',async()=>{
  await render();await review();expect(confirmIviSchedule).not.toHaveBeenCalled();
  await click('Add shift');
  expect(confirmIviSchedule).toHaveBeenCalledWith(expect.objectContaining({profile,confirmed:true,facilitySnapshot:facility,draft:expect.objectContaining({doctor_id:'d',hospital_id:'h'})}));
  expect(onSettlement).toHaveBeenCalledWith('confirmed');expect(host.textContent).toContain('Shift added');
  expect(onBusy.mock.calls).toEqual([[true],[false]]);
 });
 it('cancelled draft has no mutation or receipt',async()=>{
  await render();await click('Demo hospital');await click('Cancel shift');
  expect(onCancel).toHaveBeenCalled();expect(confirmIviSchedule).not.toHaveBeenCalled();expect(onSettlement).not.toHaveBeenCalled();
 });
 it('uncertain changes return to canonical schedule rather than permit another submit',async()=>{
  confirmIviSchedule.mockRejectedValueOnce(Object.assign(new Error('timeout'),{outcome:'uncertain'}));
  await render();await review();await click('Add shift');
  expect(host.textContent).toContain('could not be verified');expect(find('Add shift')).toBeUndefined();expect(onSettlement).toHaveBeenCalledWith('uncertain');
 });
 it('denied role never loads facility choices',async()=>{
  await render({...profile,role:'dispatcher'});expect(host.textContent).toContain('cannot create clinician shifts');expect(loadIviScheduleFacilities).not.toHaveBeenCalled();
 });
});
