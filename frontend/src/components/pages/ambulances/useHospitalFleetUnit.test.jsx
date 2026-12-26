import React,{act} from 'react';
import {createRoot} from 'react-dom/client';
import {useHospitalFleetUnit, isScopedFleetRecord, hasDuplicateRegistration} from './useHospitalFleetUnit';
import {getHospital} from '../../../services/hospitalsService';
import {getAmbulance,getAmbulances,filterAmbulanceStationOptions,assertAmbulanceWriteScope,updateAmbulance} from '../../../services/ambulancesService';
import {useAmbulancesMutations} from '../../../hooks/useAmbulancesMutations';
import {createNotification} from '../../../services/notificationService';

const H='00000000-1111-4000-8000-000000000003', O='00000000-1111-4000-8000-000000000002', ID='00000000-1111-4000-8000-000000000041';
const station={id:H,organization_id:O,name:'Hospital'};
const row={id:ID,hospital_id:H,organization_id:O,call_sign:'A01',license_plate:'DEMO-001',status:'on_scene',type:'BLS',crew:[{name:'private name'}],current_call:'00000000-1111-4000-8000-000000000011'};
const changed={...row,license_plate:'DEMO-101',status:'returning'};
const mockProfile={role:'org_admin',organization_id:O,hospital_ids:[H]};
const mockMutate=jest.fn();
jest.mock('../../../contexts/AuthContext',()=>({useAuth:()=>({profile:mockProfile,orgId:mockProfile.organization_id,isAdmin:()=>false,isOrgAdmin:()=>true})}));
jest.mock('../../../services/hospitalsService',()=>({getHospital:jest.fn()}));
jest.mock('../../../services/ambulancesService',()=>({getAmbulance:jest.fn(),getAmbulances:jest.fn(),filterAmbulanceStationOptions:jest.fn(),assertAmbulanceWriteScope:jest.fn(),updateAmbulance:jest.fn()}));
jest.mock('../../../hooks/useAmbulancesMutations',()=>({useAmbulancesMutations:jest.fn()}));
jest.mock('../../../services/notificationService',()=>({createNotification:jest.fn(),NotificationTypes:{AMBULANCE:'ambulance'},NotificationActions:{UPDATED:'updated'}}));

describe('hospital unit viewing and registration edit',()=>{
 let root,host,latest;
 const props={stationId:H,queryFilter:{filters:{hospital:H}},visibleUnits:[row],refreshFleet:jest.fn()};
 async function render(){
  await act(async()=>root.render(<Harness/>));
 }
 function Harness(){latest=useHospitalFleetUnit(props);return null;}
 beforeEach(()=>{
  jest.clearAllMocks();globalThis.IS_REACT_ACT_ENVIRONMENT=true;
  host=document.createElement('div');document.body.appendChild(host);root=createRoot(host);
  getHospital.mockResolvedValue(station);getAmbulance.mockResolvedValue(row);getAmbulances.mockResolvedValue([row]);
  filterAmbulanceStationOptions.mockReturnValue([station]);assertAmbulanceWriteScope.mockImplementation(input=>input);
  mockMutate.mockResolvedValue(changed);useAmbulancesMutations.mockReturnValue({mutateAsync:mockMutate});
 });
 afterEach(async()=>{await act(async()=>root.unmount());host.remove();delete globalThis.IS_REACT_ACT_ENVIRONMENT;});
 async function beginEdit(){
  await render();await act(async()=>latest.open(row));
  expect(latest.record.id).toBe(ID);act(()=>latest.readDetails());act(()=>latest.finishView());
  expect(latest.phase).toBe('summary');act(()=>latest.startEdit());act(()=>latest.goEdit());act(()=>latest.updateDraft('DEMO-101'));act(()=>latest.review());
  expect(latest.phase).toBe('review');
 }
 it('rejects mismatched exact unit ownership, even if an id is returned',async()=>{
  await render();getAmbulance.mockResolvedValue({...row,organization_id:'00000000-1111-4000-8000-000000000099'});
  await act(async()=>latest.open(row));expect(latest.load).toBe('error');expect(latest.record).toBeNull();expect(mockMutate).not.toHaveBeenCalled();
 });
 it('verifies a stationless unit only on its exact direct organization edge',()=>{
  const unit={...row,hospital_id:null};
  expect(isScopedFleetRecord(unit,unit,null,null,mockProfile)).toBe(true);
  expect(isScopedFleetRecord({...unit,organization_id:H},unit,null,null,mockProfile)).toBe(false);
  expect(isScopedFleetRecord(unit,unit,null,null,{...mockProfile,organization_id:H})).toBe(false);
  expect(isScopedFleetRecord({...unit,organization_id:null},{...unit,organization_id:null},null,null,{role:'admin'})).toBe(false);
  expect(isScopedFleetRecord(unit,unit,null,null,{role:'provider',organization_id:O})).toBe(false);
 });
 it('validates same-hospital duplicate except current unit and does not expose other orgs',()=>{
  expect(hasDuplicateRegistration([row],ID,H,'demo-001')).toBe(false);
  expect(hasDuplicateRegistration([{...row,id:'other'}],ID,H,' demo-001 ')).toBe(true);
  expect(isScopedFleetRecord({...row,hospital_id:'other'},row,station,H,mockProfile)).toBe(false);
 });
 it('sends only registration to the existing mutation and confirms exact readback without overwriting concurrent trip state',async()=>{
  await beginEdit();getAmbulance.mockResolvedValueOnce(row).mockResolvedValueOnce(changed);
  await act(async()=>Promise.all([latest.save(),latest.save()]));
  expect(mockMutate).toHaveBeenCalledTimes(1);expect(mockMutate).toHaveBeenCalledWith({id:ID,license_plate:'DEMO-101'});
  expect(latest.phase).toBe('summary');expect(latest.record.status).toBe('returning');expect(latest.notice.registration).toBe('DEMO-101');expect(createNotification).toHaveBeenCalledWith('ambulance','updated',ID,{message:'A01 was updated'});
  await useAmbulancesMutations.mock.calls.at(-1)[0].mutationFn({id:ID,license_plate:'DEMO-101'});
  expect(updateAmbulance).toHaveBeenCalledWith(ID,{license_plate:'DEMO-101'});
 });
 it('rechecks stale registration before update',async()=>{
  await beginEdit();getAmbulance.mockResolvedValue({...row,license_plate:'DEMO-OTHER'});
  await act(async()=>latest.save());expect(latest.phase).toBe('choose');expect(latest.draft).toBe('DEMO-OTHER');expect(mockMutate).not.toHaveBeenCalled();
 });
 it('blocks newly discovered same-station duplicate before write',async()=>{
  await beginEdit();getAmbulances.mockResolvedValue([{...row,id:'other',license_plate:'DEMO-101'}]);
  await act(async()=>latest.save());expect(latest.phase).toBe('edit');expect(latest.error).toContain('already used');expect(mockMutate).not.toHaveBeenCalled();
 });
 it('uncertain response permits exact read-only check, not a silent retry',async()=>{
  await beginEdit();getAmbulance.mockResolvedValueOnce(row).mockResolvedValueOnce(null);
  await act(async()=>latest.save());expect(latest.phase).toBe('uncertain');expect(latest.notice).toBeNull();
  await act(async()=>latest.save());expect(mockMutate).toHaveBeenCalledTimes(1);
  getAmbulance.mockResolvedValue(changed);await act(async()=>latest.check());
  expect(latest.phase).toBe('summary');expect(latest.notice.registration).toBe('DEMO-101');expect(mockMutate).toHaveBeenCalledTimes(1);
 });
 it.each([
  ['call_sign','A01-R','A01-R'],
  ['vehicle_number','V-99','V-99'],
  ['type','ALS','ALS'],
  ['crew','First note, Second note',['First note','Second note']],
 ])('updates only the selected authorized idle metadata field %s and checks the exact readback',async(key,draft,value)=>{
  const idle={...row,status:'offline',current_call:null,crew:['Original note']};
  const updated={...idle,[key]:value};
  getAmbulance.mockResolvedValue(idle);await render();await act(async()=>latest.open(row));act(()=>latest.readDetails());act(()=>latest.finishView());
  act(()=>latest.startEdit());act(()=>latest.goEdit(key));expect(latest.fieldKey).toBe(key);
  act(()=>latest.updateDraft(draft));act(()=>latest.review());expect(latest.phase).toBe('review');
  getAmbulance.mockResolvedValueOnce(idle).mockResolvedValueOnce(updated);mockMutate.mockResolvedValue(updated);
  await act(async()=>latest.save());expect(mockMutate).toHaveBeenCalledTimes(1);
  expect(mockMutate).toHaveBeenCalledWith({id:ID,[key]:value});expect(latest.record[key]).toEqual(value);expect(latest.phase).toBe('summary');
 });
 it('keeps active vehicle capability and structured crew metadata from being overwritten',async()=>{
  await render();await act(async()=>latest.open(row));act(()=>latest.readDetails());act(()=>latest.finishView());act(()=>latest.startEdit());
  act(()=>latest.goEdit('type'));expect(latest.phase).toBe('choose');act(()=>latest.goEdit('crew'));expect(latest.phase).toBe('choose');
  expect(mockMutate).not.toHaveBeenCalled();
 });
 it('cancels a draft without a write',async()=>{
  await beginEdit();act(()=>latest.cancelEdit());expect(latest.phase).toBe('summary');expect(latest.record.license_plate).toBe('DEMO-001');expect(mockMutate).not.toHaveBeenCalled();
 });
});
