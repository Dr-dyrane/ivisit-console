// The workflow ledger describes knowledge. A binding below names an existing
// capability; permission and the final effect still belong to its receiver.
import { IVI_WORKFLOW_KNOWLEDGE } from '../iviWorkflowKnowledge';
import { getGuideCommand } from '../groundedGuide';

export const REGISTRY_VERSION = 1;
export const READ_TOOLS = Object.freeze({
  review: {topic:'requests', stage:'Checking requests', owner:'getReviewRequestEvidence'},
  completed: {topic:'requests', stage:'Checking completed rides', owner:'getCompletedRideEvidence'},
  dispatchQueue: {topic:'dispatch', stage:'Checking paid, unassigned rides', owner:'listIviOfferRequests'},
  readiness: {topic:'dispatch', stage:'Checking responder readiness', owner:'prepareIviResponderOffer'},
});

// Only the listed operation within a mixed journey has a draft receiver.
// In particular, creating a shift is not editing a provider availability slot.
const drafts = Object.freeze({
  beds: {label:'Configure in chat', operation:'Configure capacity or existing bed availability', owner:'IviBedCapacityPanel', ids:['01A']},
  'add-hospital': {label:'Start here', operation:'Register or claim', owner:'HospitalCreateSheet', ids:['07A','08A']},
  'invite-staff': {label:'Prepare invitation here', operation:'Invite staff', owner:'InviteUserModal', ids:[]},
  'invite-driver': {label:'Prepare invitation here', operation:'Invite driver', owner:'InviteUserModal', ids:[]},
  support: {label:'Create here', operation:'Create ticket', owner:'SupportSubmissionPanel', ids:['27A']},
  dispatch: {label:'Prepare offer', operation:'Offer responder', owner:'IviDispatchPanel', ids:['05B']},
  schedules: {label:'Create here', operation:'Create staff shift', owner:'IviSchedulePanel', ids:[]},
});
const reads = {
  '04A':['review'], '05A':['review'], '05B':['dispatchQueue','readiness'],
};
export const IVI_WORKFLOWS = Object.freeze(IVI_WORKFLOW_KNOWLEDGE.map(entry => Object.freeze({
  id:entry.id, title:entry.title, grade:entry.ledgerGrade, topic:entry.topic,
  reads:reads[entry.id] || [],
  draft:Object.values(drafts).find(tool=>tool.ids.includes(entry.id)) || null,
})));

export function bindIviTools(topics, permits = {}) {
  const commands = new Map();
  const allowedDrafts = new Map();
  for (const topic of topics) {
    const command = getGuideCommand(topic.id, topics);
    if (!command) continue;
    commands.set(topic.id, command);
    if (Object.hasOwn(drafts, topic.id) && permits[topic.id] === true) {
      allowedDrafts.set(topic.id, drafts[topic.id]);
    }
  }
  return {
    command:topic => commands.get(topic),
    draft:topic => allowedDrafts.get(topic),
    canRead:key => Object.hasOwn(READ_TOOLS,key) && commands.has(READ_TOOLS[key].topic)
      && (READ_TOOLS[key].topic !== 'dispatch' || allowedDrafts.has('dispatch')),
    workflow:id => {
      const entry = IVI_WORKFLOWS.find(item=>item.id===id);
      if (!entry) return null;
      return {
        topic:commands.has(entry.topic) ? entry.topic : null,
        draft:entry.draft && allowedDrafts.get(entry.topic) === entry.draft ? entry.draft : null,
      };
    },
  };
}
