import {getVisitHistoryExactCount} from './pageQueries';
import {getScheduledVisitExactCount} from './scheduledQueries';
import {supabase} from '../../lib/supabase';
import {applyAuthFilter,getCurrentUser} from '../authService';
jest.mock('../../lib/supabase',()=>({supabase:{from:jest.fn()}}));
jest.mock('../authService',()=>({applyAuthFilter:jest.fn((q)=>q),getCurrentUser:jest.fn()}));
const q = result => {
  const query={};
  ['select','or','eq','is','in','not','abortSignal'].forEach(method=>query[method]=jest.fn(()=>query));
  query.maybeSingle=jest.fn().mockResolvedValue(result);
  query.then=(yes,no)=>Promise.resolve(result).then(yes,no);
  return query;
};
const actor={id:'actor',role:'org_admin',organization_id:'org',hospital_ids:['hospital']};
beforeEach(()=>{jest.resetAllMocks();applyAuthFilter.mockImplementation(q=>q);});
test('exact zero stays zero; canonical mutually exclusive source and organization predicates are count-only',async()=>{
 const history=q({count:0,error:null}),scheduled=q({count:3,error:null});
 supabase.from.mockReturnValueOnce(history).mockReturnValueOnce(scheduled);
 await expect(getVisitHistoryExactCount(actor)).resolves.toBe(0);
 await expect(getScheduledVisitExactCount(actor)).resolves.toBe(3);
 for (const query of [history,scheduled]) expect(query.select).toHaveBeenCalledWith('id',{head:true,count:'exact'});
 expect(applyAuthFilter).toHaveBeenCalledWith(history,actor,expect.objectContaining({resourceType:'visit',orgIdField:'hospital_id'}));
 expect(history.or).toHaveBeenCalledWith(expect.stringContaining('request_id.not.is.null'));
 expect(scheduled.is).toHaveBeenCalledWith('request_id',null);
 expect(scheduled.in).toHaveBeenCalledWith('care_mode',['in_person','telemedicine_async']);
 expect(scheduled.not).toHaveBeenCalledWith('scheduled_start_at','is',null);
 expect(scheduled.in).toHaveBeenCalledWith('hospital_id',['hospital']);
 expect(getCurrentUser).not.toHaveBeenCalled();
});
test('unknown count and unauthorized providers fail closed',async()=>{
 supabase.from.mockReturnValue(q({count:null,error:null}));
 await expect(getVisitHistoryExactCount(actor)).rejects.toThrow('count unavailable');
 await expect(getScheduledVisitExactCount(actor)).rejects.toThrow('count unavailable');
 const driver={id:'driver',role:'provider',provider_type:'driver'};
 await expect(getVisitHistoryExactCount(driver)).rejects.toThrow('scope unavailable');
 await expect(getScheduledVisitExactCount(driver)).rejects.toThrow('scope unavailable');
 expect(supabase.from).toHaveBeenCalledTimes(2);
});
test('scheduled count resolves clinician identity without a patient projection',async()=>{
 const clinician=q({data:{id:'doctor'},error:null}),scheduled=q({count:7,error:null});
 supabase.from.mockReturnValueOnce(clinician).mockReturnValueOnce(scheduled);
 await expect(getScheduledVisitExactCount({id:'profile',role:'provider',provider_type:'doctor'})).resolves.toBe(7);
 expect(clinician.eq).toHaveBeenCalledWith('profile_id','profile');
 expect(scheduled.eq).toHaveBeenCalledWith('doctor_id','doctor');
});
