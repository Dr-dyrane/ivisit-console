import { supabase } from '../../lib/supabase';
import { TABLE_NAME } from './constants';

/**
 * Get health news analytics.
 */
export async function getHealthNewsAnalytics() {
  try {
    const { data, count, error } = await supabase
      .from(TABLE_NAME)
      .select('source, category, published, created_at', { count: 'exact' })
      .eq('published', true);

    if (error) throw error;
    // PostgREST may cap a result window; never label an incomplete sample as
    // the complete patient feed. The route's visible-row fallback stays honest.
    if (!Number.isInteger(count) || count < 0 || !Array.isArray(data) || data.length !== count) {
      return { available: false, reason: 'analytics_projection_incomplete' };
    }

    const analytics = {
      available: true,
      total: data?.length || 0,
      published: data?.filter((item) => item.published).length || 0,
      bySource: {},
      byCategory: {},
      recent: data?.filter((item) => {
        const createdAt = new Date(item.created_at);
        const weekAgo = new Date();
        weekAgo.setDate(weekAgo.getDate() - 7);
        return createdAt > weekAgo;
      }).length || 0,
    };

    data?.forEach((item) => {
      if (item.source) {
        analytics.bySource[item.source] = (analytics.bySource[item.source] || 0) + 1;
      }
    });

    data?.forEach((item) => {
      if (item.category) {
        analytics.byCategory[item.category] = (analytics.byCategory[item.category] || 0) + 1;
      }
    });

    return analytics;
  } catch (error) {
    console.error('Error fetching health news analytics:', error);
    return { available: false, reason: 'analytics_query_failed' };
  }
}
