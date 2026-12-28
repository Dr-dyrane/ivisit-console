import { demoPreviewEnabled } from '../../lib/supabase';
import { getCurrentUser } from '../authService';
import { getScheduleFacilities,getStaffSchedules } from './reads';
import { getAvailableStaff } from './rosterReads';
import { checkScheduleConflicts } from './conflicts';
import { createStaffSchedule } from './commands';
import { canOfferIviSchedule, confirmIviSchedule, loadIviScheduleFacilities, loadIviScheduleRoster } from './iviSchedule';
jest.mock('../../lib/supabase',()=>({demoPreviewEnabled:true}));
jest.mock('../authService',()=>({getCurrentUser:jest.fn()}));
jest.mock('./reads',()=>({getScheduleFacilities:jest.fn(),getStaffSchedules:jest.fn()}));
jest.mock('./rosterReads',()=>({getAvailableStaff:jest.fn()}));
jest.mock('./conflicts',()=>({checkScheduleConflicts:jest.fn()}));
jest.mock('./commands',()=>({createStaffSchedule:jest.fn()}));

const actor={id:'admin-o',role:'org_admin',organization_id:'org',hospital_ids:['h']};
const facility={id:'h',timezone:'Africa/Lagos',timezone_confirmation_source:'manual',timezone_confirmed_at:'2026-12-01T00:00:00Z'};
const draft={doctor_id:'d',hospital_id:'h',date:'2026-12-28',start_time:'09:00',end_time:'17:00',shift_type:'day',is_available:true};
const now=new Date('2026-12-28T10:00:00Z');
const confirm=(overrides={})=>confirmIviSchedule({profile:actor,draft,facilitySnapshot:facility,confirmed:true,now,...overrides});
beforeEach(()=>{
 jest.clearAllMocks();
 getCurrentUser.mockResolvedValue(actor);
 getScheduleFacilities.mockResolvedValue([facility,{...facility,id:'foreign'}]);
 getAvailableStaff.mockResolvedValue([{doctor_id:'d',hospital_id:'h'},{doctor_id:'outside',hospital_id:'foreign'}]);
 checkScheduleConflicts.mockResolvedValue({has_conflicts:false});
 createStaffSchedule.mockResolvedValue({id:'shift-id',doctor_id:'d'});
 getStaffSchedules.mockResolvedValue({schedules:[{...draft,id:'shift-id',scheduled_timezone:facility.timezone,start_time:'09:00:00',end_time:'17:00:00'}]});
});
test('only admitted roles see the synthetic creation affordance',()=>{
 expect(demoPreviewEnabled).toBe(true);
 expect(canOfferIviSchedule(actor)).toBe(true);
 expect(canOfferIviSchedule({id:'a',role:'admin'})).toBe(true);
 for(const role of ['dispatcher','provider','viewer','sponsor'])expect(canOfferIviSchedule({...actor,role})).toBe(false);
 expect(canOfferIviSchedule({...actor,organization_id:null})).toBe(false);
});
test('facilities and clinician choices never escape resolved scope', async()=>{
 expect(await loadIviScheduleFacilities(actor)).toEqual([facility]);
 expect(await loadIviScheduleRoster(actor,'h')).toEqual({facility,roster:[{doctor_id:'d',hospital_id:'h'}]});
 await expect(loadIviScheduleRoster(actor,'foreign')).rejects.toMatchObject({outcome:'blocked'});
});
test('without explicit confirmation no owner services are invoked', async()=>{
 await expect(confirm({confirmed:false})).rejects.toMatchObject({outcome:'blocked'});
 expect(createStaffSchedule).not.toHaveBeenCalled();expect(getCurrentUser).not.toHaveBeenCalled();
});
test('canonical receipt and exact scoped readback are mandatory',async()=>{
 expect(await confirm()).toEqual({id:'shift-id'});
 expect(createStaffSchedule).toHaveBeenCalledTimes(1);expect(createStaffSchedule).toHaveBeenCalledWith(draft);
 expect(checkScheduleConflicts).toHaveBeenCalledWith('d',draft.date,'09:00','17:00',null,'h');
 expect(getStaffSchedules).toHaveBeenCalledWith({hospital_id:'h',date_from:draft.date,date_to:draft.date});
});
test.each([
 ['stale role',()=>getCurrentUser.mockResolvedValue({...actor,role:'viewer'})],
 ['stale organization',()=>getCurrentUser.mockResolvedValue({...actor,organization_id:'foreign'})],
 ['unresolved hospital scope',()=>getCurrentUser.mockResolvedValue({...actor,hospital_ids:null})],
 ['unconfirmed timezone',()=>getScheduleFacilities.mockResolvedValue([{...facility,timezone_confirmed_at:null}])],
 ['changed timezone',()=>getScheduleFacilities.mockResolvedValue([{...facility,timezone:'UTC'}])],
 ['missing clinician',()=>getAvailableStaff.mockResolvedValue([])],
 ['overlap',()=>checkScheduleConflicts.mockResolvedValue({has_conflicts:true})],
 ['failed overlap evidence',()=>checkScheduleConflicts.mockRejectedValue(new Error('offline'))],
])('preflight blocks %s',async(_,setup)=>{
 setup();await expect(confirm()).rejects.toMatchObject({outcome:'blocked'});expect(createStaffSchedule).not.toHaveBeenCalled();
});
test.each([
 {...draft,start_time:'09:07'}, {...draft,end_time:'08:45'}, {...draft,date:'2028-01-01'},
 {...draft,shift_type:'extra'}, {...draft,doctor_id:'outside'}, {...draft,is_available:undefined}, {...draft,arbitrary:true},
])('rejects invalid/unsupported proposals before mutation: %j',async proposed=>{
 await expect(confirm({draft:proposed})).rejects.toMatchObject({outcome:'blocked'});expect(createStaffSchedule).not.toHaveBeenCalled();
});
test('failed mutation/readback remains uncertain, never auto-retries',async()=>{
 createStaffSchedule.mockRejectedValueOnce(new Error('timeout'));
 await expect(confirm()).rejects.toMatchObject({outcome:'uncertain'});expect(createStaffSchedule).toHaveBeenCalledTimes(1);
 getStaffSchedules.mockResolvedValue({schedules:[]});
 await expect(confirm()).rejects.toMatchObject({outcome:'uncertain'});expect(createStaffSchedule).toHaveBeenCalledTimes(2);
});
test('wrong exact row or availability cannot produce verified receipt',async()=>{
 getStaffSchedules.mockResolvedValue({schedules:[{...draft,id:'shift-id',scheduled_timezone:facility.timezone,is_available:false}]});
 await expect(confirm()).rejects.toMatchObject({outcome:'uncertain'});
});
