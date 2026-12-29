import { useCallback } from 'react';
import { consoleUserCreationEnabled } from '../../../services/consoleUserActivation';
import { usePendingTrigger } from './DemoRosterSheet';

export function useUsersAddActions({ canManage, isIsolatedDemo, modalMode, roster, openPending, handleInvite, setSelectedUser, setInvitePreset, setModalMode }) {
  const pendingTrigger = usePendingTrigger(modalMode);
  const canCreate = canManage && consoleUserCreationEnabled && !isIsolatedDemo;
  const openCreate = useCallback(() => {
    if (!canCreate) return false;
    setSelectedUser(null);
    setInvitePreset(null);
    setModalMode('create-account');
    return true;
  }, [canCreate, setSelectedUser, setInvitePreset, setModalMode]);
  // Direct Create and secondary Invite are rendered in the directory chrome.
  // Retain the original menu only for invite-only and isolated roster cases.
  const addActions = canManage && !canCreate ? [
    ...(roster ? [{ label: 'Add user', onSelect: () => openPending('roster-add'), afterMenuClose: true, returnFocusRef: pendingTrigger }] : []),
    { label: 'Invite user', onSelect: handleInvite, afterMenuClose: Boolean(roster) },
    ...(roster ? [{ label: 'Pending people', onSelect: () => openPending('roster'), afterMenuClose: true, returnFocusRef: pendingTrigger }] : []),
  ] : undefined;
  return { canCreate, openCreate, addActions };
}
