import { createUsersStatisticsRequest, createUsersRecordRequest } from './usersEvidence';
import { validateCopilotRequest } from './model/copilotContracts';
import { createLocalCopilotProposal } from './services/consoleCopilotProposalService';
test('Users exact, unavailable and private facts remain bounded and read-only',()=>{
  const stats=createUsersStatisticsRequest({stats:{total:0,verified:null,patient:3,email:'SECRET'}});
  const record=createUsersRecordRequest({role:'provider',verified:false,onboarding:'pending',canEdit:false,name:'SECRET',id:'PRIVATE'});
  for(const request of [stats,record]){
    expect(()=>validateCopilotRequest(request)).not.toThrow();
    const result=createLocalCopilotProposal(request);
    expect(result.evidence.length).toBeGreaterThan(0);
    expect(result.suggestedActions).toEqual([]);
    expect(JSON.stringify(result)).not.toMatch(/SECRET|PRIVATE/);
  }
  expect(stats.context.usersStatistics.evidence[0].value).toBe('0');
  expect(stats.context.usersStatistics.evidence.find(i=>i.label==='Verified').value).toBe('Not reported');
  expect(createUsersStatisticsRequest({unavailable:true,stats:{total:2}}).context.usersStatistics.evidence).toEqual([]);
  expect(record.context.usersRecord.evidence.find(i=>i.label==='Profile editing').value).toBe('Read only');
});
