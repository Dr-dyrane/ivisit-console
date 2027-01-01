#!/bin/sh
# 0 = skip this deployment; 1 = build normally.
sync_subject='Reconcile public Console source with verified build [ivisit-sync-20261229-5019ebf6]'
commit_subject=$(printf '%s' "${VERCEL_GIT_COMMIT_MESSAGE-}" | sed -n '1p')
if [ "${VERCEL_GIT_COMMIT_REF-}" = main ] && [ "$commit_subject" = "$sync_subject" ]; then
  printf '%s\n' 'Skip duplicate Git build for the manually promoted Console reconciliation.'
  exit 0
fi
# A separate one-off source sync for the already verified v1.0.81 release.
# Must be used with the reviewed single-parent, full-tree commit, never a merge
# that can add content. Vercel's ignore worker can run without .git on disk.
series_sync_subject='Reconcile public Console source with verified v1.0.81 [ivisit-sync-d8557362]'
if [ "${VERCEL_GIT_COMMIT_REF-}" = main ] && [ "$commit_subject" = "$series_sync_subject" ]; then
  printf '%s\n' 'Skip duplicate Git build for the manually promoted Console v1.0.81 source reconciliation.'
  exit 0
fi

# One source reconciliation for the already verified v1.0.82 release.
# Keep the previous two exact-subject exceptions and do not assume .git exists.
series_category_subject='Reconcile public Console source with verified v1.0.82 [ivisit-sync-15f1823f]'
if [ "${VERCEL_GIT_COMMIT_REF-}" = main ] && [ "$commit_subject" = "$series_category_subject" ]; then
  printf '%s\n' 'Skip duplicate Git build for the manually promoted Console v1.0.82 source reconciliation.'
  exit 0
fi

# Exact source reconciliation for the manually promoted v1.0.83 notice.
notice_subject='Reconcile public Console source with verified v1.0.83 [ivisit-sync-c239e22d]'
if [ "${VERCEL_GIT_COMMIT_REF-}" = main ] && [ "$commit_subject" = "$notice_subject" ]; then
  printf '%s\n' 'Skip duplicate Git build for the manually promoted Console v1.0.83 source reconciliation.'
  exit 0
fi
# Exact source reconciliation for the manually promoted v1.0.84 release.
fresh_subject='Reconcile public Console source with verified v1.0.84 [ivisit-sync-46ab0dd9]'
if [ "${VERCEL_GIT_COMMIT_REF-}" = main ] && [ "$commit_subject" = "$fresh_subject" ]; then
  printf '%s\n' 'Skip duplicate Git build for the manually promoted Console v1.0.84 source reconciliation.'
  exit 0
fi
# Exact source reconciliation for the manually promoted v1.0.85 release.
atlas_subject='Reconcile public Console source with verified v1.0.85 [ivisit-sync-b5a8b4a4]'
if [ "${VERCEL_GIT_COMMIT_REF-}" = main ] && [ "$commit_subject" = "$atlas_subject" ]; then
  printf '%s\n' 'Skip duplicate Git build for the manually promoted Console v1.0.85 source reconciliation.'
  exit 0
fi
# Exact source reconciliation for the manually promoted v1.0.86 release.
bloom_subject='Reconcile public Console source with verified v1.0.86 [ivisit-sync-b28f5398]'
if [ "${VERCEL_GIT_COMMIT_REF-}" = main ] && [ "$commit_subject" = "$bloom_subject" ]; then
  printf '%s\n' 'Skip duplicate Git build for the manually promoted Console v1.0.86 source reconciliation.'
  exit 0
fi
# Exact source reconciliation for the manually promoted v1.0.87 release.
focus_subject='Reconcile public Console source with verified v1.0.87 [ivisit-sync-a497eadd]'
if [ "${VERCEL_GIT_COMMIT_REF-}" = main ] && [ "$commit_subject" = "$focus_subject" ]; then
  printf '%s\n' 'Skip duplicate Git build for the manually promoted Console v1.0.87 source reconciliation.'
  exit 0
fi
# Exact source reconciliation for the manually promoted v1.0.88 release.
ivi_subject='Reconcile public Console source with verified v1.0.88 [ivisit-sync-57e978c8]'
if [ "${VERCEL_GIT_COMMIT_REF-}" = main ] && [ "$commit_subject" = "$ivi_subject" ]; then
  printf '%s\n' 'Skip duplicate Git build for the manually promoted Console v1.0.88 source reconciliation.'
  exit 0
fi
# Exact source reconciliation for the manually promoted v1.0.89 release.
receiver_subject='Reconcile public Console source with verified v1.0.89 [ivisit-sync-3ff75fe1]'
if [ "${VERCEL_GIT_COMMIT_REF-}" = main ] && [ "$commit_subject" = "$receiver_subject" ]; then
  printf '%s\n' 'Skip duplicate Git build for the manually promoted Console v1.0.89 source reconciliation.'
  exit 0
fi
# Exact source reconciliation for the manually promoted v1.0.90 release.
routing_subject='Reconcile public Console source with verified v1.0.90 [ivisit-sync-f811c93c]'
if [ "${VERCEL_GIT_COMMIT_REF-}" = main ] && [ "$commit_subject" = "$routing_subject" ]; then
  printf '%s\n' 'Skip duplicate Git build for the manually promoted Console v1.0.90 source reconciliation.'
  exit 0
fi
# Exact source reconciliation for the manually promoted v1.0.91 release.
mission_subject='Reconcile public Console source with verified v1.0.91 [ivisit-sync-c2a3dddc]'
if [ "${VERCEL_GIT_COMMIT_REF-}" = main ] && [ "$commit_subject" = "$mission_subject" ]; then
  printf '%s\n' 'Skip duplicate Git build for the manually promoted Console v1.0.91 source reconciliation.'
  exit 0
fi
# Exact source reconciliation for the manually promoted v1.0.92 release.
guide09_subject='Reconcile public Console source with verified v1.0.92 [ivisit-sync-108bf934]'
if [ "${VERCEL_GIT_COMMIT_REF-}" = main ] && [ "$commit_subject" = "$guide09_subject" ]; then
  printf '%s\n' 'Skip duplicate Git build for the manually promoted Console v1.0.92 source reconciliation.'
  exit 0
fi
# Exact source reconciliation for the manually promoted v1.0.92 login spacing hotfix.
login_gap_subject='Reconcile public Console source with verified v1.0.92 login spacing hotfix [ivisit-sync-f7e71d81]'
if [ "${VERCEL_GIT_COMMIT_REF-}" = main ] && [ "$commit_subject" = "$login_gap_subject" ]; then
  printf '%s\n' 'Skip duplicate Git build for the manually promoted Console v1.0.92 source reconciliation.'
  exit 0
fi
# Exact source reconciliation for the already verified v1.0.93 release.
atlas93_subject='Reconcile public Console source with verified v1.0.93 [ivisit-sync-67fef26f]'
if [ "${VERCEL_GIT_COMMIT_REF-}" = main ] && [ "$commit_subject" = "$atlas93_subject" ]; then
  printf '%s\n' 'Skip duplicate Git build for the manually promoted Console v1.0.93 source reconciliation.'
  exit 0
fi
# Exact source reconciliation for the already verified v1.0.94 UI release.
ivi94_subject='Reconcile public Console source with verified v1.0.94 [ivisit-sync-d27c34e4]'
if [ "${VERCEL_GIT_COMMIT_REF-}" = main ] && [ "$commit_subject" = "$ivi94_subject" ]; then
  printf '%s\n' 'Skip duplicate Git build for the manually promoted Console v1.0.94 source reconciliation.'
  exit 0
fi
# Exact source reconciliation for the manually promoted v1.0.95 resume release.
resume95_subject='Reconcile public Console source with verified v1.0.95 [ivisit-sync-cd7e9dd8]'
if [ "${VERCEL_GIT_COMMIT_REF-}" = main ] && [ "$commit_subject" = "$resume95_subject" ]; then
  printf '%s\n' 'Skip duplicate Git build for the manually promoted Console v1.0.95 source reconciliation.'
  exit 0
fi
# Exact source reconciliation for the manually promoted v1.0.97 core release.
core97_subject='Reconcile public Console source with verified v1.0.97 [ivisit-sync-6ba3e32e]'
if [ "${VERCEL_GIT_COMMIT_REF-}" = main ] && [ "$commit_subject" = "$core97_subject" ]; then
  printf '%s\n' 'Skip duplicate Git build for the manually promoted Console v1.0.97 source reconciliation.'
  exit 0
fi
# Exact source reconciliation for manually promoted Console v1.0.98 identity-only release.
identity98_subject='Reconcile public Console source with verified v1.0.98 [ivisit-sync-42ff9ff3]'
if [ "${VERCEL_GIT_COMMIT_REF-}" = main ] && [ "$commit_subject" = "$identity98_subject" ]; then
  printf '%s\n' 'Skip duplicate Git build for the manually promoted Console v1.0.98 identity reconciliation.'
  exit 0
fi
# Exact source reconciliation for manually promoted Console v1.0.99 identity-only coverage release.
identity99_subject='Reconcile public Console source with verified v1.0.99 [ivisit-sync-9d1d1699]'
if [ "${VERCEL_GIT_COMMIT_REF-}" = main ] && [ "$commit_subject" = "$identity99_subject" ]; then
  printf '%s\n' 'Skip duplicate Git build for the manually promoted Console v1.0.99 identity reconciliation.'
  exit 0
fi
# Exact source reconciliation for manually promoted Console v1.0.100 Users and Quiet Ivi release.
quiet100_subject='Reconcile public Console source with verified v1.0.100 [ivisit-sync-a61522a4]'
if [ "${VERCEL_GIT_COMMIT_REF-}" = main ] && [ "$commit_subject" = "$quiet100_subject" ]; then
  printf '%s\n' 'Skip duplicate Git build for the manually promoted Console v1.0.100 Users and Quiet Ivi reconciliation.'
  exit 0
fi
# Exact source reconciliation for manually promoted Console v1.1.0 Push, Genflix and Quiet Ivi release.
minor110_subject='Reconcile public Console source with verified v1.1.0 [ivisit-sync-c9678561]'
if [ "${VERCEL_GIT_COMMIT_REF-}" = main ] && [ "$commit_subject" = "$minor110_subject" ]; then
  printf '%s\n' 'Skip duplicate Git build for the manually promoted Console v1.1.0 reconciliation.'
  exit 0
fi
exit 1
