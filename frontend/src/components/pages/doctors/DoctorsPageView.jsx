import React from 'react';
import { StaffStatisticsSheet } from './StaffStatisticsSheet';
import { DoctorModal } from '../../modals/DoctorModal';
import { BulkActionBar } from '../../common/BulkActionBar';
import { FilterSheet } from '../../common/FilterSheet';
import { SEOHead } from '../../common/SEOHead';
import { MobileDoctors } from '../../mobile/MobileDoctors';
import { useCompactDetailHandoff } from '../../tablet/useCompactDetailHandoff';
import { CanonicalDirectoryLayout } from '../../tablet/CanonicalDirectoryLayout';
import { useNavigation } from '../../../contexts/NavigationContext';
import StaffSchedulingModal from '../../modals/StaffSchedulingModal';
import { StaffDesktopWorkspace, StaffDetailRail } from './StaffDesktopWorkspace';

export const DoctorsPageView = ({ controller }) => {
  const { isPhone, isTablet } = useNavigation();
  const {
    isMobile,
    role,
    data,
    state,
    setters,
    actions,
    selection,
    pagination,
    filterSchema,
    queryFilter,
    wayfinding,
  } = controller;

  const handoff = useCompactDetailHandoff({
    records:data.staffRows, compact:isPhone || isTablet, phone:isPhone,
    blocked:Boolean(state.modalMode || state.scheduleModalOpen), rowAttribute:'data-mobile-doctor-row',
  });
  const directory = (selectRecord, activeRecordId) => (
        <MobileDoctors
          doctors={data.staffRows}
          loading={data.loading}
          statistics={data.derivedStats}
          filters={state.filters}
          setFilters={setters.setFilters}
          onView={selectRecord}
          activeRecordId={activeRecordId}
          exactCount={data.count}
          onEdit={actions.handleEdit}
          onCreate={actions.handleCreate}
          onRefresh={data.fetchDoctors}
          onViewAnalytics={actions.handleOpenAnalytics}
          isAdmin={role.admin}
          isOrgAdmin={role.orgAdmin}
          canManage={role.canManageStaff}
          selectionEnabled={role.canManageStaff}
          selectedIds={selection.selectedIds}
          onSelect={selection.handleToggleSelect}
          onSelectAll={selection.handleSelectAll}
          onOpenFilters={actions.handleOpenFilters}
          filterSheetOpen={state.filterSheetOpen}
          analyticsOpen={state.analyticsModalOpen}
          isFetching={data.isFetching}
          errorMessage={data.loadError}
          onRetry={data.fetchDoctors}
          onSchedule={actions.handleSchedule}
          scheduleEnabled={role.canManageSchedules}
          hasMore={pagination.hasNextPage}
          onLoadMore={pagination.nextPage}
        />
  );

  if (isPhone) {
    return (
      <div className="min-h-screen">
        <SEOHead title="Roster" description="Review and update clinical directory records." />

        {directory(actions.handleView)}

        {(state.modalMode || handoff.record) && (
          <DoctorModal specialtyRows={data.staffRows}
            isOpen
            onClose={state.modalMode ? actions.handleModalClose : handoff.dismiss}
            doctor={state.modalMode ? state.selectedDoctor : handoff.record}
            mode={state.modalMode || 'view'}
            listFilter={queryFilter}
            onSchedule={role.canManageSchedules ? actions.handleSchedule : undefined}
          />
        )}

        <FilterSheet workflowPresentation
          isOpen={state.filterSheetOpen}
          onOpenChange={setters.setFilterSheetOpen}
          filterSchema={filterSchema}
          onApply={setters.setFilters}
          initialValues={state.filters}
          resetValues={{kpiFilter:state.filters.kpiFilter||'all',...(state.filters.search?{search:state.filters.search}:{})}}
          resetLabel="Clear"
          viewToggle={null}
          isMobile
        />

        <StaffStatisticsSheet
          open={state.analyticsModalOpen}
          onClose={() => setters.setAnalyticsModalOpen(false)}
          stats={data.derivedStats}
          loading={data.loading || data.isFetching} error={data.loadError}
        />

        <BulkActionBar selectedCount={selection.selectedIds.length} onClear={selection.clearSelection} />

        {state.scheduleModalOpen && (
          <StaffSchedulingModal
            isOpen
            onClose={actions.handleScheduleClose}
            hospitalId={state.scheduleInitialDoctor?.hospital_id || null}
            initialDoctor={state.scheduleInitialDoctor}
            scheduleId={state.scheduleId}
          />
        )}
      </div>
    );
  }

  if (isTablet) {
    return (
      <div className="min-h-screen">
        <SEOHead title="Roster" description="Review and update clinical directory records." />

        <CanonicalDirectoryLayout pairedDirectory name="Doctor" records={data.staffRows} initialRecordId={handoff.id} onRecordChange={handoff.select} focused={state.focusedStaff} onFocus={actions.setFocused} renderDirectory={directory}
          renderDetail={(staff, layout)=>staff?<DoctorModal specialtyRows={data.staffRows} key={staff.id} doctor={staff} isOpen embedded listFilter={queryFilter} onSchedule={role.canManageSchedules ? actions.handleSchedule : undefined}/>:<StaffDetailRail staff={staff} loading={data.loading} hasFilter={state.hasFilter} canManage={role.canManageStaff} onView={actions.handleView} onEdit={actions.handleEdit} onSchedule={actions.handleSchedule} scheduleEnabled={role.canManageSchedules} {...layout}/>}/>


        {state.modalMode && (
          <DoctorModal specialtyRows={data.staffRows}
            isOpen={!!state.modalMode}
            onClose={actions.handleModalClose}
            doctor={state.selectedDoctor}
            mode={state.modalMode}
            listFilter={queryFilter}
            onSchedule={role.canManageSchedules ? actions.handleSchedule : undefined}
          />
        )}

        <FilterSheet workflowPresentation
          isOpen={state.filterSheetOpen}
          onOpenChange={setters.setFilterSheetOpen}
          filterSchema={filterSchema}
          onApply={setters.setFilters}
          initialValues={state.filters}
          resetValues={{kpiFilter:state.filters.kpiFilter||'all',...(state.filters.search?{search:state.filters.search}:{})}}
          resetLabel="Clear"
          viewToggle={null}
          isMobile
        />

        <StaffStatisticsSheet
          open={state.analyticsModalOpen}
          onClose={() => setters.setAnalyticsModalOpen(false)}
          stats={data.derivedStats}
          loading={data.loading || data.isFetching} error={data.loadError}
        />

        {selection.selectable && (
          <BulkActionBar selectedCount={selection.selectedIds.length} onClear={selection.clearSelection} />
        )}

        {state.scheduleModalOpen && (
          <StaffSchedulingModal
            isOpen
            onClose={actions.handleScheduleClose}
            hospitalId={state.scheduleInitialDoctor?.hospital_id || null}
            initialDoctor={state.scheduleInitialDoctor}
            scheduleId={state.scheduleId}
          />
        )}
      </div>
    );
  }

  return (
    <div className="min-h-screen text-foreground">
      <SEOHead title="Roster" description="Review and update clinical directory records." />

      <StaffDesktopWorkspace
        items={data.staffRows}
        stats={data.derivedStats}
        loading={data.loading}
        isFetching={data.isFetching}
        loadError={data.loadError}
        canManage={role.canManageStaff}
        focusedStaff={state.focusedStaff}
        setFocused={actions.setFocused}
        filters={state.filters}
        kpiFilter={state.activeStaffFilter}
        setKpiFilter={actions.setKpiFilter}
        setSearchFilter={actions.setSearchFilter}
        onResetFilters={actions.resetFilters}
        hasFilter={state.hasFilter}
        filterSheetOpen={state.filterSheetOpen}
        openFilters={actions.handleOpenFilters}
        onRetry={data.fetchDoctors}
        pagination={pagination}
        sortConfig={state.sortConfig}
        onSort={actions.handleSort}
        selectable={selection.selectable}
        selectedIds={selection.selectedIds}
        allSelected={selection.allSelected}
        someSelected={selection.someSelected}
        onToggleSelect={selection.handleToggleSelect}
        onSelectClick={selection.handleSelectClick}
        onSelectAll={selection.handleSelectAll}
        onView={actions.handleView}
        onEdit={actions.handleEdit}
        onSchedule={actions.handleSchedule}
        scheduleEnabled={role.canManageSchedules}
        onCreate={actions.handleCreate}
        recordWorkflow={state.focusedStaff?<DoctorModal specialtyRows={data.staffRows} key={state.focusedStaff.id} doctor={state.focusedStaff} isOpen embedded listFilter={queryFilter} onSchedule={role.canManageSchedules ? actions.handleSchedule : undefined}/>:null}
        exactCount={data.count}
        onOpenStats={actions.handleOpenAnalytics}
        analyticsOpen={state.analyticsModalOpen}
        moduleRailItems={wayfinding.visibleModuleRail}
        routingPath={wayfinding.routingPath}
        onRailNavigate={wayfinding.handleRailNavigate}
      />

      {selection.selectable && (
        <BulkActionBar selectedCount={selection.selectedIds.length} onClear={selection.clearSelection} />
      )}

      {state.modalMode && (
        <DoctorModal specialtyRows={data.staffRows}
          isOpen={!!state.modalMode}
          onClose={actions.handleModalClose}
          doctor={state.selectedDoctor}
          mode={state.modalMode}
          listFilter={queryFilter}
            onSchedule={role.canManageSchedules ? actions.handleSchedule : undefined}
        />
      )}

      <FilterSheet workflowPresentation
        isOpen={state.filterSheetOpen}
        onOpenChange={setters.setFilterSheetOpen}
        filterSchema={filterSchema}
        onApply={setters.setFilters}
        initialValues={state.filters}
          resetValues={{kpiFilter:state.filters.kpiFilter||'all',...(state.filters.search?{search:state.filters.search}:{})}}
          resetLabel="Clear"
        viewToggle={null}
        isMobile={isMobile}
      />

      <StaffStatisticsSheet
        open={state.analyticsModalOpen}
        onClose={() => setters.setAnalyticsModalOpen(false)}
        stats={data.derivedStats}
        loading={data.loading || data.isFetching} error={data.loadError}
      />

      {state.scheduleModalOpen && (
        <StaffSchedulingModal
          isOpen
          onClose={actions.handleScheduleClose}
          hospitalId={state.scheduleInitialDoctor?.hospital_id || null}
          initialDoctor={state.scheduleInitialDoctor}
          scheduleId={state.scheduleId}
        />
      )}
    </div>
  );
};
