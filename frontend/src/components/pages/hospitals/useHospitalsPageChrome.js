import { useMemo } from 'react';
import { FileCheck, Filter, Plus } from 'lucide-react';
import { usePageFooter, usePageHeader, usePageShell } from '../../../contexts/LayoutContext';
import { Button } from '../../ui/button';
import { useNavigation } from '../../../contexts/NavigationContext';
import { hasActiveHospitalFilters } from './hospitalPageModel';

export const useHospitalsPageChrome = (controller) => {
  const { role, state, actions, createJourney } = controller;
  const { isDesktop,isPhone }=useNavigation();

  const filterButtonComponent = useMemo(() => state.modalMode === 'view' && !isDesktop ? null : (
    <Button
      variant="ghost"
      size="icon"
      onClick={actions.handleOpenFilters}
      data-state={state.filterSheetOpen ? 'open' : 'idle'}
      className="squircle h-9 w-9 bg-muted/20 text-muted-foreground transition-all hover:bg-foreground/10 hover:text-foreground active:scale-95"
      aria-label="Filter hospitals"
      aria-haspopup="dialog"
      aria-expanded={state.filterSheetOpen}
    >
      <Filter className="h-4 w-4" />
      {hasActiveHospitalFilters(state.filters) && (
        <span className="absolute right-2 top-2 h-2 w-2 rounded-pill bg-sky-500" />
      )}
    </Button>
  ), [actions.handleOpenFilters, state.filterSheetOpen, state.filters, state.modalMode,isDesktop]);

  const headerActions = useMemo(() => {
    if (state.modalMode === 'view' && isPhone) return null;
    if (role.canPreviewCreate && isDesktop) return <Button variant="navbar" aria-label="Add hospital" onClick={()=>createJourney.setOpen(true)}><Plus className="h-4 w-4"/>Add hospital</Button>;
    if (!role.canReviewFacilityApprovals) return null;

    const opening = state.activeActionFeedback === 'facility-approvals';
    return (
      <Button variant="navbar"
        onClick={actions.handleFacilityApprovals}
        title="Review pending facility approvals"
        aria-busy={opening}
        data-state={opening ? 'opening' : 'idle'}
        className={` ${opening ? 'scale-95' : ''}`}
        aria-label="Facility approvals"
      >
        <FileCheck className="mr-2 h-4 w-4" />
        Facility approvals
      </Button>
    );
  }, [actions.handleFacilityApprovals, role.canReviewFacilityApprovals, role.canPreviewCreate, createJourney.setOpen, state.activeActionFeedback, state.modalMode,isDesktop,isPhone]);

  const recordName = state.modalMode === 'view' && state.selectedHospital?.name;
  usePageHeader(recordName ? `Hospitals / ${recordName}` : 'Hospitals', headerActions, null, filterButtonComponent, recordName ? 'breadcrumb' : 'page');
  usePageFooter(null, 'status', false);
  usePageShell({ bleed: true, hideFab: true });
};
