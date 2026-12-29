// The approved HTML separates the urgent action, outcome tiles, quick actions
// and optional recommendations. Keep each visible fact stable when expanding.
export function getTodayRecommendationPresentation({ hero, rows = [], quickActions = [], glanceItems = [], readinessRecommendation = null }) {
  const used = new Set(hero?.path ? [hero.path] : []);
  const glance = [];
  for (const item of glanceItems) {
    if (item.label === 'Role' || !item.path) continue;
    if (used.has(item.path)) {
      // Active work and requests needing review are different facts, even though
      // both navigate to the same scoped directory.
      if (item.path === hero?.path && item.activeMetric && hero?.tone === 'danger') {
        glance.push({...item, ...item.activeMetric});
      }
      continue;
    }
    if (glance.length >= 2 && rows.some(row => row.path === item.path)) continue;
    // Prefer a real metric to an auxiliary navigation-only card.
    if (item.label === 'Facilities' && quickActions.some(action => action.path === item.path)) continue;
    used.add(item.path);
    glance.push(item);
  }
  const proactive = readinessRecommendation?.path && !used.has(readinessRecommendation.path) ? readinessRecommendation : null;
  if(proactive) used.add(proactive.path);
  const shortcuts = quickActions.filter(item => {
    if (!item.path || used.has(item.path)) return false;
    used.add(item.path);
    return true;
  });
  const recommendations = rows.filter(row => {
    if (!row.path || row.disabled) return true;
    if (used.has(row.path)) return false;
    used.add(row.path);
    return true;
  });
  const needsGuidance = ['Not linked', 'Limited access', 'Setup incomplete'].includes(hero?.status);
  return { proactive, recommendations, shortcuts, glance, subhead: needsGuidance ? hero?.subhead : null };
}
