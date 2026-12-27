import {createLocalCopilotProposal} from './services/consoleCopilotProposalService';
import {createVisitStatisticsRequest,createVisitRecordRequest} from '../../components/pages/visits/visitCopilot';
test('visit statistics uses a read-only scoped explanation',()=>{
 const proposal=createLocalCopilotProposal(createVisitStatisticsRequest({stats:{total:3},viewMode:'scheduled'}));
 expect(proposal.availability).toBe('available');
 expect(proposal.proposalOnly).toBe(true);
 expect(proposal.suggestedActions).toEqual([]);
 expect(proposal.summary).toContain('distinct');
});
test('unknown visit statistics stay unavailable',()=>{
 expect(createLocalCopilotProposal(createVisitStatisticsRequest({unavailable:true})).availability).toBe('unavailable');
});
test('historical record guidance grants no new authority and rejects PHI-shaped input',()=>{
 const req=createVisitRecordRequest({status:'Completed',source:'emergency',careMode:'History'});
 expect(createLocalCopilotProposal(req).summary).toContain('no currently authorized');
 expect(()=>createLocalCopilotProposal({...req,context:{...req.context,patient:{name:'Hidden'}}})).toThrow();
});
