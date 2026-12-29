import { scheduledCareRelease } from '../../../config/scheduledCareRelease';
import { getScheduledVisitTodayCount, getVisitsPageData } from '../../../services/visitsService';

export const loadVisitsPageData = async (actor) => {
  if (actor?.role === 'provider' && scheduledCareRelease.scheduledVisitReads) {
    const today = await getScheduledVisitTodayCount(actor);
    return { stats: { today }, recent: [] };
  }
  const page = await getVisitsPageData({
    quiet: true,
    range: { start: 0, end: 4 },
    sortConfig: { key: 'date', direction: 'desc' },
  });

  return {
    stats: page?.stats || null,
    recent: page?.visits || [],
  };
};
