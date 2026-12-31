import React,{useState,useCallback} from 'react';
import { Trash2 } from 'lucide-react';
import { Button } from '../../ui/button';
import { BulkActionBar } from '../../common/BulkActionBar';
import { FilterSheet } from '../../common/FilterSheet';
import { SEOHead } from '../../common/SEOHead';
import { AmbulanceModal } from '../../modals/AmbulanceModal';
import { StandaloneFleetUnitSheet } from './StandaloneFleetUnitSheet';
import { FleetStatisticsSheet } from '../../mobile/ambulances/FleetStatisticsSheet';
import { MobileAmbulances } from '../../mobile/MobileAmbulances';
import { useCompactDetailHandoff } from '../../tablet/useCompactDetailHandoff';
import { CanonicalDirectoryLayout } from '../../tablet/CanonicalDirectoryLayout';
import { WorkflowSheetNavigationProvider } from '../../mobile/canon/WorkflowSheetNavigation';
import { useNavigation } from '../../../contexts/NavigationContext';
import { AmbulanceDetailRail } from './AmbulanceDetailRail';
import { AmbulancesDesktopWorkspace } from './AmbulancesDesktopWorkspace';
import {useMapRecordReturn} from '../../../app/mapRecordReturn';

export const AmbulancesPageView = ({ controller }) => {
  const { isPhone, isTablet } = useNavigation();
  const returnToMap=useMapRecordReturn();
  const {
    isMobile,
    role,
    data,
    state,
    setters,
    actions,
    selection,
    pagination,
    queryFilter,
    filterSchema,
    wayfinding,
  } = controller;

  const [lockedRecord,setLockedRecord]=useState(null);
  const handoff = useCompactDetailHandoff({
    records:data.ambulances, compact:isPhone || isTablet, phone:isPhone,
    blocked:Boolean(state.modalMode || lockedRecord), rowAttribute:'data-mobile-ambulance-row',
  });
  const detailMode = state.modalMode || (handoff.record ? 'view' : null);
  const detailRecord = state.modalMode ? state.selectedAmbulance : handoff.record;
  const closeDetail = state.modalMode ? (returnToMap || actions.handleModalClose) : handoff.dismiss;
  const [desktopCollapsed,setDesktopCollapsed]=useState(false);
  const onRecordLock=useCallback((record,locked)=>setLockedRecord(previous=>locked?record:previous?.id===record?.id?null:previous),[]);
  const renderCanonical=(record,desktop=false)=>{
    if(!record||!role.canManageFleet)return null;
    return <StandaloneFleetUnitSheet key={record.id} ambulance={record} latestProjection={data.ambulances.find(row=>row.id===record.id)} embedded desktop={desktop}
      queryFilter={queryFilter} refreshFleet={data.fetchAmbulances}
      onRecordLock={onRecordLock}/>;
  };
  const focusDesktop=id=>{if(lockedRecord)return;setDesktopCollapsed(false);actions.setFocused(id);};
  const railRecord=lockedRecord||state.focusedAmbulance;
  const directory = (selectRecord, activeRecordId) => (
    <MobileAmbulances
          ambulances={data.ambulances}
          onSelectRecord={selectRecord} activeRecordId={activeRecordId}
          loading={data.loading}
          isFetching={data.isFetching}
          statistics={data.ambulancePageStats}
          exactCount={data.ambulanceCount}
          filters={state.filters}
          setFilters={actions.handleApplyFilters}
          kpiFilter={state.kpiFilter}
          setKpiFilter={actions.handleKpiFilterChange}
          onView={actions.handleView}
          onEdit={actions.handleEdit}
          onRefresh={data.fetchAmbulances}
          onViewAnalytics={actions.handleOpenAnalytics}
          onOpenAdd={actions.handleCreate} onClearFilters={actions.handleClearFilters}
          isAdmin={role.admin}
          isOrgAdmin={role.orgAdmin}
          onOpenFilters={actions.handleOpenFilters}
          filterSheetOpen={state.filterSheetOpen}
          analyticsOpen={state.analyticsModalOpen}
          hasMore={pagination.hasNextPage}
          onLoadMore={pagination.nextPage}
          errorMessage={data.loadError}
          onRetry={data.fetchAmbulances}
          selectionEnabled={role.canManageFleet}
          selectedIds={selection.selectedIds}
          onSelect={selection.handleToggleSelect}
          onSelectAll={selection.handleSelectAll}
        />
  );

  return (
    <div className={isTablet ? 'min-h-0' : isPhone ? 'min-h-screen' : 'min-h-screen text-foreground'}>
      <SEOHead title="Ambulances" description="Manage ambulance units, status, and tracking." />

      {isPhone ? (
        directory(actions.handleView)
      ) : isTablet ? (
        <CanonicalDirectoryLayout pairedDirectory
          name="Fleet" records={data.ambulances} initialRecordId={handoff.id} onRecordChange={handoff.select}
          focused={state.focusedAmbulance}
          onFocus={actions.setFocused} detailLocked={Boolean(lockedRecord)} lockedRecord={lockedRecord}
          renderDirectory={directory}
          renderDetail={(ambulance, layout) => (
            renderCanonical(ambulance)||<AmbulanceDetailRail ambulance={ambulance} loading={data.loading}
              hasFilter={state.hasFilter} canEdit={role.canManageFleet}
              onView={actions.handleView} onEdit={actions.handleEdit}
              activeActionFeedback={state.activeActionFeedback} {...layout} />
          )}
        />
      ) : (
        <AmbulancesDesktopWorkspace
          ambulances={data.ambulances}
          loading={data.loading}
          isFetching={data.isFetching}
          stats={data.ambulancePageStats}
          exactCount={data.ambulanceCount} onOpenAdd={actions.handleCreate} onOpenStats={actions.handleOpenAnalytics} analyticsModalOpen={state.analyticsModalOpen}
          filters={state.filters}
          setFilters={actions.handleApplyFilters}
          kpiFilter={state.kpiFilter}
          setKpiFilter={actions.handleKpiFilterChange}
          focusedAmbulance={state.focusedAmbulance}
          setFocused={focusDesktop}
          recordLocked={Boolean(lockedRecord)} detailCollapsed={desktopCollapsed}
          recordWorkflow={!desktopCollapsed&&!state.modalMode&&railRecord&&role.canManageFleet?<WorkflowSheetNavigationProvider onCollapse={()=>{if(!returnToMap?.())setDesktopCollapsed(true);}} collapseAsClose collapseDisabled={Boolean(lockedRecord)}>{renderCanonical(railRecord,true)}</WorkflowSheetNavigationProvider>:null}
          isFocused={actions.isFocused}
          setKeyboardFocusedId={id=>{if(!lockedRecord){setDesktopCollapsed(false);actions.setKeyboardFocusedId(id);}}}
          canManageFleet={role.canManageFleet}
          onView={record=>{if(!lockedRecord){setDesktopCollapsed(false);if(record?.id!==railRecord?.id)actions.setFocused(record.id);}}}
          onEdit={record=>{if(!lockedRecord){setDesktopCollapsed(false);if(record?.id!==railRecord?.id)actions.setFocused(record.id);}}}
          onClearFilters={actions.handleClearFilters}
          pagination={pagination}
          openFilters={actions.handleOpenFilters}
          filterSheetOpen={state.filterSheetOpen}
          hasFilter={state.hasFilter}
          loadError={data.loadError}
          failedEmpty={data.failedEmpty}
          onRetry={data.fetchAmbulances}
          onRefresh={data.fetchAmbulances}
          moduleRailItems={wayfinding.visibleModuleRail}
          routingPath={wayfinding.routingPath}
          onRailNavigate={wayfinding.handleRailNavigate}
          sortConfig={state.sortConfig}
          onSort={actions.handleSort}
          activeActionFeedback={state.activeActionFeedback}
          selectable={role.canManageFleet}
          selectedIds={selection.selectedIds}
          onToggleSelect={selection.handleToggleSelect}
          onSelectClick={selection.handleSelectClick}
          onSelectAll={selection.handleSelectAll}
          allSelected={selection.allSelected}
          someSelected={selection.someSelected}
        />
      )}

      {!isPhone && !isTablet && role.canManageFleet && (
        <BulkActionBar
          selectedCount={selection.selectedIds.length}
          onClear={selection.clearSelection}
        >
          <Button
            variant="ghost"
            size="icon"
            disabled
            className="h-10 w-10 rounded-pill bg-destructive/15 text-destructive disabled:opacity-40"
            title="Bulk fleet deletion is locked until it is explicitly authorized"
            aria-label="Bulk fleet deletion is locked until it is explicitly authorized"
          >
            <Trash2 className="h-5 w-5" />
          </Button>
        </BulkActionBar>
      )}

      {detailMode && (detailMode !== 'create' && role.canManageFleet && detailRecord ? (
        <StandaloneFleetUnitSheet key={detailRecord.id} ambulance={detailRecord} latestProjection={data.ambulances.find(row=>row.id===detailRecord.id)} onClose={closeDetail} queryFilter={queryFilter} refreshFleet={data.fetchAmbulances}/>
      ) : (
        <AmbulanceModal
          isOpen={!!detailMode}
          onClose={closeDetail}
          ambulance={detailRecord}
          mode={detailMode}
          listFilter={queryFilter}
        />
      ))}

      <FilterSheet
        isOpen={state.filterSheetOpen}
        onOpenChange={setters.setFilterSheetOpen}
        filterSchema={filterSchema.filter(field=>!field.hidden)}
        onApply={actions.handleApplyFilters}
        initialValues={state.filters}
        resetValues={state.filters?.search?{search:state.filters.search}:{}}
        workflowPresentation={true}
        viewToggle={null}
        isMobile={isMobile}
      />

      <FleetStatisticsSheet
        open={state.analyticsModalOpen}
        onClose={() => setters.setAnalyticsModalOpen(false)}
        stats={data.ambulancePageStats} loading={data.loading||data.isFetching} error={data.loadError}

      />
    </div>
  );
};
