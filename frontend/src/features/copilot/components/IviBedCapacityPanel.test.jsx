import React,{act} from 'react';
import {createRoot} from 'react-dom/client';
import {QueryClient,QueryClientProvider} from '@tanstack/react-query';
import {IviBedCapacityPanel} from './IviBedCapacityPanel';
import {GroundedGuidePanel} from './GroundedGuidePanel';
import {getGuideTopics} from '../groundedGuide';
import * as service from '../../../services/hospitals/iviBedCapacity';
jest.mock('../../../services/hospitals/iviBedCapacity',()=>({
 ...jest.requireActual('../../../services/hospitals/iviBedCapacity'),
 canOfferIviBedCapacity:jest.fn(),loadIviBedFacilities:jest.fn(),loadIviBedSnapshot:jest.fn(),confirmIviBedChange:jest.fn(),
}));
const profile={id:'actor',role:'org_admin',is_active:true,organization_id:'org',organization_scope:{state:'ready',organizationId:'org',facilityIds:['h']}};
const facility={id:'h',name:'Synthetic Hospital',display_id:'H-DEMO'};
const snapshot={hospitalId:'h',name:facility.name,total:12,available:4,icu:1,updatedAt:'revision',activeCommitments:2,commitmentCount:1,commitmentsKey:'ids',
 providerType:'hospital',bedAvailability:{standard:3,icu:1,available:4,total:12},categoryInventorySupported:true};
const receipt={...snapshot,available:5,icu:2,bedAvailability:{standard:3,icu:2,available:5,total:12}};
describe('Ivi conversational capacity',()=>{
 let host,root,queryClient,onSettlement,onCancel,onBusy;
 const find=text=>[...host.querySelectorAll('button')].find(button=>button.textContent.trim().startsWith(text));
 const click=async text=>act(async()=>{const button=find(text);expect(button).toBeTruthy();button.click();});
 const ask=async text=>{const input=host.querySelector('textarea');expect(input).toBeTruthy();
  await act(async()=>{Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype,'value').set.call(input,text);input.dispatchEvent(new Event('input',{bubbles:true}));});
  await act(async()=>host.querySelector('[aria-label="Send message"]').click());
 };
 const render=async p=>act(async()=>root.render(<QueryClientProvider client={queryClient}><IviBedCapacityPanel profile={p||profile} onCancel={onCancel} onBusy={onBusy} onSettlement={onSettlement}/></QueryClientProvider>));
 const guide=async (question,p=profile)=>act(async()=>root.render(<QueryClientProvider client={queryClient}><GroundedGuidePanel profile={p} topics={getGuideTopics(p,()=>true,true)} initialQuestion={question} pathname="/"/></QueryClientProvider>));
 const review=async()=>{await ask('Synthetic Hospital');await ask('ICU');expect(host.textContent).toContain('How many ICU beds are available?');await ask('2');expect(host.textContent).toContain('Review the bed change');};
 beforeEach(()=>{
  globalThis.IS_REACT_ACT_ENVIRONMENT=true;host=document.createElement('div');document.body.appendChild(host);root=createRoot(host);queryClient=new QueryClient({defaultOptions:{queries:{retry:false}}});
  onSettlement=jest.fn();onCancel=jest.fn();onBusy=jest.fn();
  service.canOfferIviBedCapacity.mockImplementation(p=>p?.role==='org_admin'&&p?.is_active!==false);
  service.loadIviBedFacilities.mockResolvedValue([facility]);service.loadIviBedSnapshot.mockResolvedValue(snapshot);service.confirmIviBedChange.mockResolvedValue(receipt);
 });
 afterEach(async()=>{await act(async()=>root.unmount());queryClient.clear();host.remove();delete globalThis.IS_REACT_ACT_ENVIRONMENT;jest.clearAllMocks();});
 test('full chat sequence selects facility and category, then exact count; no save before pressing Confirm',async()=>{
  await render();await review();expect(host.textContent).toContain('1 → 2');expect(host.textContent).toContain('Synthetic Hospital');expect(host.textContent).toContain('Beds committed');expect(host.textContent).toContain('Across 1 active reservation at this hospital');
  expect(service.confirmIviBedChange).not.toHaveBeenCalled();await click('Confirm Demo bed change');
  expect(service.confirmIviBedChange).toHaveBeenCalledWith(expect.objectContaining({snapshot,draft:{kind:'category',category:'icu',next:'2'},confirmed:true}));
  expect(host.textContent).toContain('Demo capacity updated');expect(onSettlement).toHaveBeenCalledWith('confirmed');
 });
 test('invalid count and unknown hospital cannot reach review',async()=>{
  await render();await ask('Foreign Hospital');expect(host.textContent).toContain('Choose one of your authorized');expect(service.loadIviBedSnapshot).not.toHaveBeenCalled();
  await click('Synthetic Hospital');await click('ICU');await ask('10');expect(host.textContent).toContain('cannot exceed total capacity');expect(find('Confirm Demo bed change')).toBeUndefined();
  await ask('2');await click('Cancel bed change');expect(onCancel).toHaveBeenCalled();expect(service.confirmIviBedChange).not.toHaveBeenCalled();
 });
 test('uncertain write cannot be repeated from the result',async()=>{
  service.confirmIviBedChange.mockRejectedValueOnce({outcome:'uncertain'});
  await render();await review();await click('Confirm Demo bed change');
  expect(host.textContent).toContain('could not be verified');expect(find('Confirm Demo bed change')).toBeUndefined();expect(onSettlement).toHaveBeenCalledWith('uncertain');
 });
 test('scope change invalidates previous draft; denied dispatcher never reads',async()=>{
  await render();await review();await render({...profile,role:'dispatcher'});
  expect(host.textContent).toContain('unavailable');expect(host.textContent).not.toContain('Synthetic Hospital');expect(find('Confirm Demo bed change')).toBeUndefined();
  expect(service.confirmIviBedChange).not.toHaveBeenCalled();
 });
 test('explicit initial chat request opens draft, manual how-to starts guide instead',async()=>{
  await guide('configure bed capacity');expect(host.textContent).toContain('Which hospital?');expect(service.confirmIviBedChange).not.toHaveBeenCalled();
 });
 test('a dispatcher request gets guide access denial without loading any inventory',async()=>{
  await guide('configure bed capacity',{...profile,role:'dispatcher'});
  expect(host.textContent).toContain('Access unavailable');expect(service.loadIviBedFacilities).not.toHaveBeenCalled();
 });
 test('initial how-to remains guidance, with explicit configure-in-chat action',async()=>{
  await guide('How do I manage bed capacity?');
  expect(host.textContent).toContain('Configure in chat');expect(service.loadIviBedFacilities).not.toHaveBeenCalled();
  await click('Configure in chat');expect(host.textContent).toContain('Which hospital?');
 });
});
