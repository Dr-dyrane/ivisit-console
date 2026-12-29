import { getTodayRoleCopy } from './todayRoleModel';

export function buildGlanceItems({
  roleKind,
  live,
  emergencyCount,
  emergencyReviewCount = emergencyCount,
  emergencyActiveCount = emergencyCount,
  approvalCount,
  visitCount,
  providerType,
  skippedOnboarding = false,
  orgUnlinked = false,
}) {
  const role = getTodayRoleCopy(roleKind, providerType);
  const requestReviewCount = Number(emergencyReviewCount) || 0;
  const requestActiveCount = Number(emergencyActiveCount) || 0;
  const requestValue = requestReviewCount > 0
    ? `${requestReviewCount} to review`
    : requestActiveCount > 0
      ? `${requestActiveCount} active`
      : 'Clear';
  const activeMetric = requestReviewCount > 0 && emergencyActiveCount != null
    ? { label: 'Active requests', value: String(requestActiveCount), tone: 'primary', requestScope: 'active' }
    : null;
  const requestTone = requestReviewCount > 0
    ? 'danger'
    : requestActiveCount > 0
      ? 'primary'
      : 'success';

  if (!live) {
    return [
      { label: 'Status', value: 'Retry needed', path: role.path, tone: 'muted' },
      { label: 'Role', value: role.label, path: '/settings', tone: 'muted' },
      { label: 'Next', value: role.primaryAction, path: role.path, tone: 'primary' },
    ];
  }

  if (roleKind === 'admin') {
    return [
      { label: 'Requests', value: requestValue, path: '/emergencies', tone: requestTone, requestScope: requestReviewCount > 0 ? 'pending' : requestActiveCount > 0 ? 'active' : 'all', activeMetric },
      { label: 'Approvals', value: approvalCount > 0 ? `${approvalCount} waiting` : approvalCount == null ? 'Unavailable' : 'Clear', path: '/verification', tone: approvalCount == null ? 'muted' : approvalCount > 0 ? 'warning' : 'success' },
      { label: 'Roster', value: 'Doctors', path: '/doctors', tone: 'muted' },
    ];
  }

  if (roleKind === 'org_admin') {
    if (orgUnlinked) {
      return [
        { label: 'Organization', value: 'Not linked', path: '/settings', tone: 'warning' },
        { label: 'Role', value: role.label, path: '/settings', tone: 'muted' },
        { label: 'Access', value: 'Ask admin', path: '/settings', tone: 'warning' },
      ];
    }
    return [
      { label: 'Requests', value: requestValue, path: '/emergencies', tone: requestTone, requestScope: requestReviewCount > 0 ? 'pending' : requestActiveCount > 0 ? 'active' : 'all', activeMetric },
      { label: 'Facilities', value: 'Review', path: '/hospitals', tone: 'muted' },
      { label: 'Roster', value: 'Doctors', path: '/doctors', tone: 'muted' },
    ];
  }

  if (roleKind === 'driver') {
    return [
      { label: 'Runs', value: requestValue, path: '/emergencies', tone: requestTone },
      { label: 'Live map', value: 'Open', path: '/map', tone: 'primary' },
      { label: 'Help', value: 'Available', path: '/support-tickets', tone: 'muted' },
    ];
  }

  if (roleKind === 'dispatcher') {
    return [
      { label: 'Requests', value: requestValue, path: '/emergencies', tone: requestTone, requestScope: requestReviewCount > 0 ? 'pending' : requestActiveCount > 0 ? 'active' : 'all', activeMetric },
      { label: 'Live map', value: 'Open', path: '/map', tone: 'primary' },
      { label: 'Role', value: role.label, path: '/settings', tone: 'muted' },
    ];
  }

  if (roleKind === 'provider' && providerType === 'pharmacy') {
    return [
      { label: 'Requests', value: requestValue, path: '/emergencies', tone: requestTone },
      { label: 'Help', value: 'Available', path: '/support-tickets', tone: 'muted' },
      { label: 'Account', value: role.label, path: '/settings', tone: 'muted' },
    ];
  }

  if (roleKind === 'provider') {
    return [
      { label: 'Visits', value: visitCount == null ? 'Unavailable' : visitCount > 0 ? `${visitCount} today` : 'Clear', path: '/visits', tone: visitCount == null ? 'warning' : visitCount > 0 ? 'primary' : 'muted' },
      { label: 'Requests', value: requestValue, path: '/emergencies', tone: requestTone, requestScope: requestReviewCount > 0 ? 'pending' : requestActiveCount > 0 ? 'active' : 'all', activeMetric },
      { label: 'Help', value: 'Available', path: '/support-tickets', tone: 'muted' },
    ];
  }

  if (roleKind === 'sponsor') {
    return [
      { label: 'Impact', value: 'Open report', path: '/analytics', tone: 'primary' },
      { label: 'Requests', value: 'In impact', path: '/analytics', tone: 'primary' },
      { label: 'Access', value: 'Read only', path: '/settings', tone: 'muted' },
    ];
  }

  if (skippedOnboarding) {
    return [
      { label: 'Setup', value: 'Resume', path: '/onboarding', tone: 'warning' },
      { label: 'Role', value: 'Limited', path: '/settings', tone: 'muted' },
      { label: 'Access', value: 'After setup', path: '/onboarding', tone: 'muted' },
    ];
  }

  return [
    { label: 'Setup', value: 'Settings', path: '/settings', tone: 'primary' },
    { label: 'Role', value: 'Limited', path: '/settings', tone: 'muted' },
    { label: 'Access', value: 'Ask admin', path: '/settings', tone: 'warning' },
  ];
}
