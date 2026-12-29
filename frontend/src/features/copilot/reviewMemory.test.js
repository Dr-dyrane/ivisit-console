import {archiveReview,getReviewMemory,canResumeReview} from './reviewMemory';
import {safeArchiveQuestion} from './groundedGuide';
import {dispatchQuestion} from './services/iviAgent';
import {isCompletedRideQuestion} from './requestConversation';

test('review history contains only the fixed workflow label and never patient data or selected draft',()=>{
 const original={dispatchMode:true,scope:'private-user-01',selectedId:'private-ride-id',refs:['private-ride-id'],queueCount:9,checkedAt:'sensitive-timestamp',turns:[{question:'Which patient is John Smith?',answer:{title:'private-patient-id',body:'private-responder-location',rows:[{patientName:'John Smith',id:'private-ride-id'}],ready:true}}]};
 const archived=archiveReview(original);
 expect(archived).toEqual({reviewKind:'dispatch',turns:[{question:'Dispatch queue',response:{title:'Previous check',body:'Open a fresh check to see the current information.'}}]});
 expect(safeArchiveQuestion(archived.turns[0].question)).toBe('Dispatch queue');
 expect(archiveReview({...original,pending:true})).toBeNull();
 expect(archiveReview({...original,turns:[]})).toBeNull();
});

test('archive refresh is freshly admitted and only uses fixed read intents',()=>{
 const tools={command:jest.fn(()=>({})),canRead:jest.fn(()=>true)};
 expect(canResumeReview('dispatch',tools)).toBe(true);
 expect(dispatchQuestion(getReviewMemory('dispatch').refresh)).toEqual({action:'queue'});
 expect(isCompletedRideQuestion(getReviewMemory('completed').refresh)).toBe(true);
 tools.canRead.mockReturnValue(false);
 expect(canResumeReview('dispatch',tools)).toBe(false);
 expect(canResumeReview('completed',tools)).toBe(false);
 expect(canResumeReview('requests',tools)).toBe(true);
 tools.command.mockReturnValue(null);
 expect(canResumeReview('requests',tools)).toBe(false);
 expect(canResumeReview('approvals',tools)).toBe(false);
 expect(canResumeReview('__proto__',tools)).toBe(false);
});

test.each([[{completedMode:true},'completed'],[{activeGroup:'approvals'},'approvals'],[{},'requests']])('classifies %j without carrying factual results',(mode,kind)=>{
 const archived=archiveReview({...mode,turns:[{question:'private',answer:{body:'private'}}]});
 expect(archived.reviewKind).toBe(kind);
 expect(JSON.stringify(archived)).not.toContain('private');
 expect(safeArchiveQuestion(archived.turns[0].question)).toBe(archived.turns[0].question);
});
