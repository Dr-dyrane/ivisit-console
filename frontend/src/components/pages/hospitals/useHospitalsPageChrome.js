import { useMemo } from 'react';
import { FileCheck } from 'lucide-react';
import { usePageFooter, usePageHeader, usePageShell } from '../../../contexts/LayoutContext';
import { Button } from '../../ui/button';
import { ActionTooltip } from '../../ui/ActionTooltip';
import { useNavigation } from '../../../contexts/NavigationContext';

export const useHospitalsPageChrome = (controller) => {
  const { role, state, actions } = controller;
  const { isDesktop,isPhone }=useNavigation();

  const headerActions = useMemo(() => {
    if (state.modalMode === 'view' && isPhone) return null;
    if (!role.canReviewFacilityApprovals) return null;

    const opening = state.activeActionFeedback === 'facility-approvals';
    return (
      <ActionTooltip label="Review pending facility approvals"><Button variant="navbar"
        onClick={actions.handleFacilityApprovals}
        aria-busy={opening}
        data-state={opening ? 'opening' : 'idle'}
        className={` ${opening ? 'scale-95' : ''}`}
        aria-label="Facility approvals"
      >
        <FileCheck className="mr-2 h-4 w-4" />
        Facility approvals
      </Button></ActionTooltip>
    );
  }, [actions.handleFacilityApprovals, role.canReviewFacilityApprovals, state.activeActionFeedback, state.modalMode,isDesktop,isPhone]);

  const recordName = state.modalMode === 'view' && state.selectedHospital?.name;
  usePageHeader(recordName ? `Hospitals / ${recordName}` : 'Hospitals', headerActions, null, null, recordName ? 'breadcrumb' : 'page');
  usePageFooter(null, 'status', false);
  usePageShell({ bleed: true, hideFab: true });
};
