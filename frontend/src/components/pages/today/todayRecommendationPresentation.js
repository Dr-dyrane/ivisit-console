// Today is a role-scoped work surface, not a second navigation directory.
export function getTodayRecommendationPresentation({ hero, rows = [], quickActions = [], glanceItems = [], metricCards = null, readinessRecommendation = null }) {
  const used = new Set(hero?.path ? [hero.path] : []);
  const glance = [];
  if (Array.isArray(metricCards)) {
    // The exact cards rendered, not discarded legacy glance items, own dedupe.
    glance.push(...metricCards.slice(0, 2));
  } else {
    for (const item of glanceItems) {
      if (glance.length >= 2) break;
      if (item.label === 'Role' || !item.path) continue;
      if (used.has(item.path)) {
        if (item.path === hero?.path && item.activeMetric && hero?.tone === 'danger') glance.push({...item, ...item.activeMetric});
        continue;
      }
      if (item.label === 'Facilities' && quickActions.some(action => action.path === item.path)) continue;
      used.add(item.path);
      glance.push(item);
    }
  }
  glance.forEach(item => { if (item.path) used.add(item.path); });
  // A verified readiness warning is a fact, not a route. A hero or tile
  // pointing to the same destination does not make the condition disappear.
  const proactive = readinessRecommendation?.path ? readinessRecommendation : null;
  if (proactive) used.add(proactive.path);
  const shortcuts = quickActions.filter(item => {
    if (!item.path || used.has(item.path)) return false;
    used.add(item.path);
    return true;
  });
  // Existing model only supplies real blockers as explicit disabled reasons.
  // All other action rows are routine navigation, zero/completed work, or
  // already covered by the live hero/cards. Never promote them to intelligence.
  const recommendations = rows.filter(row => row.disabled === true && Boolean(row.disabledReason));
  const needsGuidance = ['Not linked', 'Limited access', 'Setup incomplete'].includes(hero?.status);
  return { proactive, recommendations, shortcuts, glance, subhead: needsGuidance ? hero?.subhead : null };
}
