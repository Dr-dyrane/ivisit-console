// The App's last_availability_update is not bed-specific: ambulance status,
// initial facility creation and other shared availability writes can refresh it.
// Without a canonical bed verification timestamp, no age threshold can turn
// this snapshot into evidence that a particular bed is currently usable.
export function isIviBedRecommendationQuestion(question) {
  const q = String(question || '').toLowerCase().replace(/[^a-z0-9 ]/g, ' ')
    .trim().replace(/\s+/g, ' ').replace(/^(?:hey )?ivi /, '');
  const beds = '(?:(?:available|open|free|icu|standard|pediatric|maternity|isolation|private) )*beds?';
  const suffix = '(?: right now| now| today)?';
  return new RegExp('^(?:(?:recommend|find|show me|can you (?:find|recommend|check)|check for) (?:an? |any |some )?' + beds
    + '|(?:how many|which) ' + beds + ' (?:are (?:available|open|free)|do (?:we|you) have)'
    + '|(?:where (?:can i|do i) find|are there|do we have) (?:an? |any )?' + beds
    + '|(?:which|what) (?:hospitals?|facilit(?:y|ies)) (?:has|have) (?:an? |any )?' + beds
    + '|(?:check|verify) (?:current |live )?bed availability)' + suffix + '$').test(q);
}

export function getIviBedRecommendationReply(question, topics = []) {
  if (!isIviBedRecommendationQuestion(question)) return null;
  const canOpenBeds = topics.some(topic => topic.id === 'beds');
  return {
    kind: 'bed-recommendation',
    title: 'Bed availability unverified',
    body: 'I can’t verify current bed availability. Unverified doesn’t mean zero. '
      + (canOpenBeds ? 'Check the requested bed type in your hospital’s Beds workspace and confirm with the facility before relying on it.'
        : 'Ask an authorized facility operator to verify the requested bed type in Beds before relying on it.'),
    topicIds: canOpenBeds ? ['beds'] : [],
  };
}
