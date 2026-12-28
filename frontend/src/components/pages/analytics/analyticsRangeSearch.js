export const ANALYTICS_SEARCH_WINDOWS = Object.freeze(['7d', '30d', '90d']);

// A failed, incomplete or ambiguous response cannot prove an empty period.
export const isConfirmedEmptyRequestWindow = (snapshot) =>
  snapshot?.requestSample?.complete === true
  && snapshot.requestSample.totalCount === 0
  && snapshot.requestSample.returnedCount === 0
  && snapshot.stats?.totalEmergencies === 0
  && !snapshot.sourceIssues?.some((issue) => issue.source === 'requests');

export const hasAnalyticsTrendActivity = (series = []) =>
  series.some((row) => Number.isFinite(Number(row?.requests)) && Number(row.requests) > 0);
