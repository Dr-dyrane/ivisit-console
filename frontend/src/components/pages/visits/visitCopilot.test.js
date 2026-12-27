import {createVisitStatisticsRequest,createVisitRecordRequest} from './visitCopilot';
import {getVisitPresentationStatus,visitRowProjection} from '../../../utils/visitRowProjection';
test('no-show survives canonical cancelled status and is not a write command',()=>{
 expect(getVisitPresentationStatus({status:'cancelled',lifecycle_state:'no_show'})).toBe('no_show');
 expect(visitRowProjection({status:'cancelled',lifecycle_state:'no_show'}).statusLabel).toBe('No-show');
});
test('visit Copilot only projects bounded, non-identifying evidence and truthful missing counts',()=>{
 const r=createVisitRecordRequest({source:'scheduled_visit',status:'Active',careMode:'In person',patient:{name:'Forbidden'},capabilities:[{enabled:true,label:'Complete visit'},{enabled:false,label:'Cancel visit'}]});
 expect(JSON.stringify(r)).not.toMatch(/Forbidden|Cancel visit/);
 expect(JSON.stringify(r)).toContain('Complete visit');
 expect(createVisitStatisticsRequest({unavailable:true,stats:{total:3}}).context.visitStatistics.evidence).toEqual([]);
 expect(JSON.stringify(createVisitStatisticsRequest({stats:{total:null},viewMode:'scheduled'}))).toContain('Not reported');
});

test('visit uses scoped patient identity, never a clinician image',()=>{
 expect(visitRowProjection({identity:{patient:{name:'Demo patient',avatar:'/demo-patient.svg'}},doctor_image:'/wrong.svg'}).patientAvatar).toBe('/demo-patient.svg');
 expect(visitRowProjection({identity:{patient:{name:'Demo patient',avatar:null}},patient:{avatar_url:'/stale.svg'},doctor_image:'/wrong.svg'}).patientAvatar).toBeNull();
 expect(visitRowProjection({patient:{full_name:'Demo patient',avatar_url:'/scoped.svg'}}).patientAvatar).toBe('/scoped.svg');
});
