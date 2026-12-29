#!/bin/sh
# 0 = skip this deployment; 1 = build normally.
sync_subject='Reconcile public Console source with verified build [ivisit-sync-20261229-5019ebf6]'
commit_subject=$(printf '%s' "${VERCEL_GIT_COMMIT_MESSAGE-}" | sed -n '1p')
if [ "${VERCEL_GIT_COMMIT_REF-}" = main ] && [ "$commit_subject" = "$sync_subject" ]; then
  printf '%s\n' 'Skip duplicate Git build for the manually promoted Console reconciliation.'
  exit 0
fi
exit 1
