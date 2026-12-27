import React from 'react';
import { SupportStatisticsSheet } from './SupportStatisticsSheet';
import { ConfirmationModal } from '../../modals/ConfirmationModal';
import { SupportTicketModal } from '../../modals/SupportTicketModal';
import { FilterSheet } from '../../common/FilterSheet';
import { SUPPORT_CATEGORIES, SUPPORT_PRIORITIES } from './supportTicketsModel';

export const SupportPageModals = ({
  modalMode,
  selectedTicket,
  setModalMode,
  onSave,
  filterSheetOpen,
  setFilterSheetOpen,
  filterSchema,
  filters,
  onApplyFilters,
  analyticsModalOpen,
  setAnalyticsModalOpen,
  analytics,
  stats,
  statsLoading,
  statsError,
  confirmationModal,
  onCloseConfirmation,
  deletePending,
  isMobile,
}) => (
  <>
    {modalMode && (
      <SupportTicketModal
        ticket={selectedTicket}
        mode={modalMode}
        onClose={() => setModalMode(null)}
        onSave={onSave}
        priorities={SUPPORT_PRIORITIES}
        categories={SUPPORT_CATEGORIES}
      />
    )}
    <FilterSheet
      isOpen={filterSheetOpen}
      onOpenChange={setFilterSheetOpen}
      filterSchema={filterSchema}
      workflowPresentation
      resetValues={filters?.search ? {search:filters.search} : {}}
      onApply={onApplyFilters}
      initialValues={filters}
      isMobile={isMobile}
    />
    <SupportStatisticsSheet
      open={analyticsModalOpen}
      onClose={() => setAnalyticsModalOpen(false)}
      analytics={analytics}
      stats={stats} loading={statsLoading} error={statsError}
    />
    <ConfirmationModal
      isOpen={confirmationModal?.isOpen || false}
      onClose={onCloseConfirmation}
      onConfirm={confirmationModal?.onConfirm || undefined}
      title={confirmationModal?.title}
      description={confirmationModal?.description}
      confirmLabel="Delete"
      variant="destructive"
      isLoading={deletePending}
    />
  </>
);
