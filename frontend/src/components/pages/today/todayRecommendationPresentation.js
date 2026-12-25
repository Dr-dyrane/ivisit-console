// Today is an action surface, not another dashboard. The source models remain
// role-scoped and unchanged; this selector gives each destination one owner in
// each disclosure state, retaining independent/disabled guidance.
export function getTodayRecommendationPresentation({ hero, rows = [], quickActions = [], glanceItems = [], expanded = false, persistentGlance = false }) {
  const seen = new Set(hero?.path ? [hero.path] : []);
  // In split view the left summary has its own stable pane. Reserve those
  // routes before projecting right-pane actions, rather than hiding the left
  // cards when the recommendation pane expands.
  const stableGlance = new Set(persistentGlance ? glanceItems.filter(item => item.label !== 'Role' && item.path && item.path !== hero?.path).map(item => item.path) : []);
  stableGlance.forEach(path => seen.add(path));
  const recommendations = rows.filter(row => {
    if (!row.path || row.disabled) return true;
    if (seen.has(row.path)) return false;
    seen.add(row.path);
    return true;
  });
  const shortcuts = quickActions.filter(item => {
    if (!item.path || seen.has(item.path)) return false;
    seen.add(item.path);
    return true;
  });
  const glancePaths = new Set(hero?.path ? [hero.path] : []);
  const glance = glanceItems.filter(item => {
    if (item.label === 'Role' || !item.path || glancePaths.has(item.path)) return false;
    if (expanded && !persistentGlance && seen.has(item.path)) return false;
    glancePaths.add(item.path);
    return true;
  });
  // The urgent request headline already contains its count. The action card
  // supplies the affordance; it need not repeat the same instruction twice.
  const conciseRequest = hero?.path === '/emergencies' && ['danger','primary'].includes(hero?.tone);
  return { recommendations, shortcuts, glance, subhead: conciseRequest ? null : hero?.subhead };
}
