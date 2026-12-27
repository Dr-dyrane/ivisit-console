import {
  formatAnalyticsCurrency,
  getAnalyticsAudienceLabel,
  getAnalyticsPagination,
  getAnalyticsSignal,
  getBreakdownColor,
  SOURCE_UNAVAILABLE,
} from './analyticsDesktopModel';

describe('analytics desktop presentation model', () => {
  const icons = { alert: 'alert-icon', activity: 'activity-icon' };

  it('maps role context without broadening the audience', () => {
    expect(getAnalyticsAudienceLabel({ isProvider: true, isAdmin: true })).toBe('Provider activity');
    expect(getAnalyticsAudienceLabel({ isSponsor: true })).toBe('Sponsor view');
    expect(getAnalyticsAudienceLabel({ isOrgAdmin: true })).toBe('Organization activity');
    expect(getAnalyticsAudienceLabel({ isAdmin: true })).toBe('Platform activity');
    expect(getAnalyticsAudienceLabel({})).toBe('Available activity');
  });

  it('formats only currencies that can be identified', () => {
    expect(formatAnalyticsCurrency(12, 'usd')).toBe('$12.00');
    expect(formatAnalyticsCurrency(12, null)).toBe(SOURCE_UNAVAILABLE);
    expect(formatAnalyticsCurrency(12, 'not-a-currency')).toBe(SOURCE_UNAVAILABLE);
  });

  it('keeps the activity sheet pagination fixed to the selected window', () => {
    expect(getAnalyticsPagination('30d')).toEqual(expect.objectContaining({
      currentPage: 1,
      totalPages: 1,
      totalCount: 30,
      hasPrevPage: false,
      hasNextPage: false,
    }));
    expect(getAnalyticsPagination('unknown').totalCount).toBe(7);
  });

  it('distinguishes failed, unavailable, partial, and empty request signals', () => {
    expect(getAnalyticsSignal({
      failedEmpty: true,
      requestSourceReady: false,
      audienceLabel: 'Platform activity',
      totalRequests: 0,
      completedRequests: 0,
      returnedRequestCount: 0,
      requestSampleComplete: false,
      windowLabel: '7 days',
      icons,
    })).toEqual(expect.objectContaining({ tone: 'danger', headline: 'Statistics did not load' }));

    expect(getAnalyticsSignal({
      failedEmpty: false,
      requestSourceReady: false,
      audienceLabel: 'Platform activity',
      totalRequests: 0,
      completedRequests: 0,
      returnedRequestCount: 0,
      requestSampleComplete: false,
      windowLabel: '7 days',
      icons,
    })).toEqual(expect.objectContaining({ tone: 'warning', headline: 'Request activity is unavailable' }));

    expect(getAnalyticsSignal({
      failedEmpty: false,
      requestSourceReady: true,
      audienceLabel: 'Platform activity',
      totalRequests: 1000,
      completedRequests: 800,
      returnedRequestCount: 1000,
      requestSampleComplete: false,
      windowLabel: '90 days',
      icons,
    })).toEqual(expect.objectContaining({
      tone: 'primary',
      headline: 'Latest 1,000 requests',
      subhead: '800 completed in the loaded sample for 90 days.',
    }));

    expect(getAnalyticsSignal({
      failedEmpty: false,
      requestSourceReady: true,
      audienceLabel: 'Platform activity',
      totalRequests: 0,
      completedRequests: 0,
      returnedRequestCount: 0,
      requestSampleComplete: true,
      windowLabel: '7 days',
      icons,
    })).toEqual(expect.objectContaining({ tone: 'muted', headline: 'No requests in 7 days' }));
  });

  it('reserves destructive tone for failed or cancelled lifecycle evidence', () => {
    expect(getBreakdownColor('Completed')).toBe('#047857');
    expect(getBreakdownColor('Cancelled')).toBe('#64748B');
    expect(getBreakdownColor('Pending approval')).toBe('#EF4444');
    expect(getBreakdownColor('In Progress')).toBe('#B45309');
    expect(getBreakdownColor('Payment Declined')).toBe('#EF4444');
    expect(getBreakdownColor('Accepted')).toBe('#0891B2');
    expect(getBreakdownColor('Ambulance', true)).toBe('#0ea5e9');
    expect(getBreakdownColor('Bed', true)).toBe('#06b6d4');
  });
});
