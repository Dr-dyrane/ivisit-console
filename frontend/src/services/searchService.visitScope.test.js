import {searchService} from './searchService';
import {supabase} from '../lib/supabase';
import {getCurrentUser,applyAuthFilter} from './authService';
import {scheduledCareRelease} from '../config/scheduledCareRelease';
jest.mock('../lib/supabase',()=>({supabase:{from:jest.fn()}}));
jest.mock('./authService',()=>({getCurrentUser:jest.fn(),applyAuthFilter:jest.fn((query)=>query)}));
jest.mock('../config/scheduledCareRelease',()=>({scheduledCareRelease:{scheduledVisitReads:true}}));

const chain = data => {
  const query={};
  ['select','or','eq','is','in','not','order'].forEach(method=>query[method]=jest.fn(()=>query));
  query.limit=jest.fn().mockResolvedValue({data,error:null});
  return query;
};

describe('Visit search matches source-aware canonical directory scope',()=>{
 beforeEach(()=>{jest.clearAllMocks();applyAuthFilter.mockImplementation(query=>query);scheduledCareRelease.scheduledVisitReads=true;});
 it('queries both approved lanes without projecting patient fields, using scheduled-only deep link',async()=>{
   getCurrentUser.mockResolvedValue({role:'org_admin',id:'actor',organization_id:'org',hospital_ids:['hospital']});
   const history=chain([{id:'history',display_id:'VIS-1',hospital_name:'Facility',doctor_name:'Clinician',date:'2026-01-01'}]);
   const scheduled=chain([{id:'appointment',display_id:'APT-1',hospital_name:'Facility',doctor_name:'Clinician',scheduled_start_at:'2026-01-01T12:00:00Z',scheduled_timezone:'UTC'}]);
   supabase.from.mockReturnValueOnce(history).mockReturnValueOnce(scheduled);
   const result=await searchService.searchVisits('Facility',8);
   expect(applyAuthFilter).toHaveBeenCalledWith(history,expect.objectContaining({role:'org_admin'}),expect.objectContaining({resourceType:'visit',orgIdField:'hospital_id',providerIdField:'doctor_name'}));
   expect(history.or).toHaveBeenNthCalledWith(1,expect.stringContaining('request_id'));
   expect(history.or).toHaveBeenNthCalledWith(2,expect.stringContaining('hospital_name.ilike.%Facility%'));
   expect(scheduled.is).toHaveBeenCalledWith('request_id',null);
   expect(scheduled.in).toHaveBeenCalledWith('hospital_id',['hospital']);
   expect(scheduled.in).toHaveBeenCalledWith('care_mode',['in_person','telemedicine_async']);
   for(const q of [history,scheduled])expect(q.select.mock.calls[0][0]).not.toMatch(/patient|profiles|phone|email|payment|notes|user_id/);
   expect(result.map(r=>r.path)).toEqual(['/visits?id=history','/visits?id=appointment&source=scheduled']);
   expect(result.map(r=>r.title)).toEqual(['VIS-1','APT-1']);
   expect(result.map(r=>r.sourceKind)).toEqual(['visit_history','scheduled_visit']);
   expect(result.every(r=>r.subtitle.includes('Facility'))).toBe(true);
   expect(result.every(r=>!('patient' in r)&&!('visit' in r))).toBe(true);
 });
 it.each([null,{role:'viewer'},{role:'patient'},{role:'provider',provider_type:'driver'},{role:'org_admin',organization_id:'org',hospital_ids:[]}])('denies unentitled actor %p before a visit query',async actor=>{
   getCurrentUser.mockResolvedValue(actor);
   expect(await searchService.searchVisits('Facility',8)).toEqual([]);
   expect(supabase.from).not.toHaveBeenCalled();
 });
 it('scheduled clinician scope resolves identity instead of using profile id or name',async()=>{
   getCurrentUser.mockResolvedValue({role:'provider',id:'profile',provider_type:'doctor'});
   const history=chain([]);
   const clinician={select:jest.fn().mockReturnThis(),eq:jest.fn().mockReturnThis(),maybeSingle:jest.fn().mockResolvedValue({data:{id:'doctor-id'},error:null})};
   const appointments=chain([{id:'appointment',display_id:'APT-1'}]);
   supabase.from.mockReturnValueOnce(history).mockReturnValueOnce(clinician).mockReturnValueOnce(appointments);
   expect(await searchService.searchVisits('APT',8)).toEqual([expect.objectContaining({path:'/visits?id=appointment&source=scheduled'})]);
   expect(clinician.eq).toHaveBeenCalledWith('profile_id','profile');
   expect(appointments.eq).toHaveBeenCalledWith('doctor_id','doctor-id');
 });
 it('propagates a failed lane rather than silently calling it empty',async()=>{
   scheduledCareRelease.scheduledVisitReads=false;
   getCurrentUser.mockResolvedValue({role:'admin'});
   const broken=chain([]);broken.limit.mockResolvedValue({error:new Error('offline')});
   supabase.from.mockReturnValueOnce(broken);
   await expect(searchService.searchVisits('Facility',8)).rejects.toThrow('offline');
 });
 it('does not search appointments when the promoted read gate is off',async()=>{
   scheduledCareRelease.scheduledVisitReads=false;
   getCurrentUser.mockResolvedValue({role:'admin'});
   supabase.from.mockReturnValueOnce(chain([{id:'h',display_id:'H'}]));
   expect(await searchService.searchVisits('Facility',8)).toHaveLength(1);
   expect(supabase.from).toHaveBeenCalledTimes(1);
 });
});
