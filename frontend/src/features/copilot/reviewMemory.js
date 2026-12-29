// An operational review archive deliberately remembers the workflow, not its
// record data or action state. It never replays a read, a selection, or a write.
const REVIEW_MEMORY = Object.freeze({
  dispatch: Object.freeze({label:'Dispatch queue',topic:'dispatch',read:'dispatchQueue',refresh:'Show the dispatch queue'}),
  completed: Object.freeze({label:'Completed rides',topic:'requests',read:'completed',refresh:'Which ride completed most recently?'}),
  requests: Object.freeze({label:'Request review',topic:'requests'}),
  approvals: Object.freeze({label:'Approval review',topic:'approvals'}),
});

export function getReviewMemory(kind) {
  return Object.hasOwn(REVIEW_MEMORY,kind)?REVIEW_MEMORY[kind]:null;
}

export function archiveReview(review) {
  if(!review||review.recordMode||review.pending||!Array.isArray(review.turns)||!review.turns.length)return null;
  const kind=review.dispatchMode?'dispatch':review.completedMode?'completed':review.activeGroup==='approvals'?'approvals':'requests';
  const memory=getReviewMemory(kind);
  return {reviewKind:kind,turns:[{question:memory.label,response:{title:'Previous check',body:'Open a fresh check to see the current information.'}}]};
}

export function canResumeReview(kind,tools) {
  const memory=getReviewMemory(kind);
  return Boolean(memory&&tools?.command(memory.topic)&&(!memory.read||tools.canRead(memory.read)));
}
