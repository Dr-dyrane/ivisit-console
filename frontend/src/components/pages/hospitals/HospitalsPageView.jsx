import React, {useCallback,useEffect,useState} from 'react';
import { DetailRailActionHost } from '../../console/WorkspaceStage';
import { Trash2 } from 'lucide-react';
import { Button } from '../../ui/button';
import { BulkActionBar } from '../../common/BulkActionBar';
import { FilterSheet } from '../../common/FilterSheet';
import { SEOHead } from '../../common/SEOHead';
import { HospitalModal } from '../../modals/HospitalModal';
import { isHospitalEditField } from '../../modals/hospital/hospitalModalModel';
import { AnalyticsModal } from '../../modals/AnalyticsModal';
import { MobileHospitals } from '../../mobile/MobileHospitals';
import { HospitalStatisticsSheet } from '../../mobile/hospitals/HospitalStatisticsSheet';
import { WorkflowHeaderScope } from '../../mobile/canon/WorkflowSheetNavigation';
import {MobileHospitalDetailSheet} from '../../mobile/hospitals/MobileHospitalDetailSheet';
import {useFeedback} from '../../../hooks/useFeedback';
import { TabletHospitals } from '../../tablet/TabletHospitals';
import { useNavigation } from '../../../contexts/NavigationContext';
import { HospitalDetailRail } from './HospitalDetailRail';
import { HospitalRecordWorkspace } from './HospitalRecordWorkspace';
import { HospitalsDesktopWorkspace } from './HospitalsDesktopWorkspace';
import {OPEN_SCOPED_HOSPITAL_FROM_PANEL,openScopedHospitalFromPanel} from './hospitalPanelNavigation';

export const HospitalsPageView = ({ controller }) => {
  const { isPhone, isTablet } = useNavigation();
  const wide=!isPhone;
  const [recordLocked,setRecordLocked]=useState(false);
  const [dismissLocked,setDismissLocked]=useState(false);
  const [compactSelection,setCompactSelection]=useState(null);
  const [editSection,setEditSection]=useState('choose');
  const [editField,setEditField]=useState(null);
  const [workspaceSection,setWorkspaceSection]=useState('overview');
  const {triggerFromEvent}=useFeedback();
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
    wayfinding,
  } = controller;

  const recordOpen = isPhone && state.modalMode === 'view' && Boolean(state.selectedHospital?.id);
  const editingRecord=isPhone&&state.modalMode==='edit'&&Boolean(state.selectedHospital?.id);
  const record = recordOpen||editingRecord ? data.hospitals.find(hospital => hospital.id === state.selectedHospital.id) || state.selectedHospital : null;
  const intentSection=state.copilotIntent?.section;
  const intentIds=state.copilotIntent?.facilityIds;
  const initialSection=record&&intentSection&&intentIds?.includes(record.id)&&role.canEditHospital(record)&&workspaceSection==='overview'?intentSection:workspaceSection;
  const openRecord = useCallback((hospital,section='overview')=>{if(recordLocked||editingRecord)return false;if(!wide)setCompactSelection(hospital);setWorkspaceSection(!wide&&['beds','fleet'].includes(section)&&(section!=='fleet'||role.canEditHospital(hospital))?section:'overview');actions.handleView(hospital);return true;},[recordLocked,editingRecord,wide,actions.handleView,role.canEditHospital]);
  useEffect(()=>{if(!wide&&record)setCompactSelection(previous=>previous?.id===record.id?previous:record);},[wide,record]);
  useEffect(()=>{
    const openFromPanel=event=>openScopedHospitalFromPanel(event,{hospitals:data.hospitals,locked:recordLocked||editingRecord,loading:data.loading,onOpen:openRecord});
    window.addEventListener(OPEN_SCOPED_HOSPITAL_FROM_PANEL,openFromPanel);
    return()=>window.removeEventListener(OPEN_SCOPED_HOSPITAL_FROM_PANEL,openFromPanel);
  },[data.hospitals,data.loading,recordLocked,editingRecord,openRecord]);
  const closeRecord = () => {if(!recordLocked){setWorkspaceSection('overview');setCompactSelection(null);actions.handleModalClose();}};
  const closeWorkflow=()=>{if(!dismissLocked){setWorkspaceSection('overview');setCompactSelection(null);actions.handleModalClose();}};
  const editFacility = (section,field=null) => {if(!recordLocked&&!editingRecord&&record&&role.canEditHospital(record)&&['details','location','system'].includes(section)){
    if(section==='system'&&!role.admin)return;
    if(field&&!isHospitalEditField(section,field,role.admin))return;
    setEditSection(section);setEditField(field);setWorkspaceSection(section==='details'?'information':section);actions.handleEdit(record);
  }};
  const returnFromEdit=()=>{if(record&&!recordLocked)actions.handleView(record);};
  const selectCompact=hospital=>{if(hospital?.id)openRecord(hospital);};
  const closeCompact=()=>{if(!recordLocked&&!recordOpen&&!editingRecord)setCompactSelection(null);};
  const compactHospital=!wide&&(record||data.hospitals.find(item=>item.id===compactSelection?.id)||compactSelection);
  return (
    <div className={isPhone || isTablet ? 'min-h-screen' : 'min-h-screen text-foreground'}>
      <SEOHead title="Hospitals" description="Manage network hospitals, bed capacity, and facility status." />

      {isPhone ? (
        <MobileHospitals
          hospitals={data.hospitals}
          loading={data.loading}
          statistics={data.hospitalPageStats}
          filters={state.filters}
          setFilters={actions.handleApplyFilters}
          onView={openRecord}
          onSelectHospital={selectCompact}
          onEdit={actions.handleEdit}
          errorMessage={data.hospitalPageError}
          onRetry={data.fetchHospitals}
          onRefresh={data.fetchHospitals}
          isAdmin={role.admin}
          isOrgAdmin={role.orgAdmin}
          onOpenFilters={actions.handleOpenFilters}
          onOpenStats={()=>setters.setAnalyticsModalOpen(true)}
          statsOpen={state.analyticsModalOpen}
          filterSheetOpen={state.filterSheetOpen}
          hasMore={pagination.hasNextPage}
          onLoadMore={pagination.nextPage}
          isFetching={data.isFetching}
          canDelete={false}
          selectionEnabled={role.admin}
          selectedIds={selection.selectedIds}
          onSelect={selection.handleToggleSelect}
          onSelectAll={selection.handleSelectAll}
        />
      ) : isTablet ? (
        <TabletHospitals
          hospitals={data.hospitals}
          loading={data.loading}
          isFetching={data.isFetching}
          statistics={data.hospitalPageStats}
          filters={state.filters}
          setFilters={actions.handleApplyFilters}
          kpiFilter={state.kpiFilter}
          setKpiFilter={actions.handleKpiFilterChange}
          focusedHospital={state.focusedHospital}
          onFocus={actions.setFocused}
          onView={actions.handleView}
          onRefresh={data.fetchHospitals}
          onRetry={data.fetchHospitals}
          errorMessage={data.hospitalPageError}
          onOpenFilters={actions.handleOpenFilters}
          filterSheetOpen={state.filterSheetOpen}
          onViewAnalytics={actions.handleOpenAnalytics}
          selectionEnabled={role.admin}
          selectedIds={selection.selectedIds}
          onSelect={selection.handleToggleSelect}
          onSelectClick={selection.handleSelectClick}
          onSelectAll={selection.handleSelectAll}
          allSelected={selection.allSelected}
          someSelected={selection.someSelected}
          pagination={pagination}
          detail={(
            <HospitalDetailRail
              hospital={state.focusedHospital}
              loading={data.loading}
              hasFilter={state.kpiFilter !== 'all' || Object.values(state.filters || {}).some(Boolean)}
              canEdit={state.focusedHospital ? role.canEditHospital(state.focusedHospital) : false}
              onView={actions.handleView}
              onEdit={actions.handleEdit}
              activeActionFeedback={state.activeActionFeedback}
              embedded
            />
          )}
        />
      ) : (
        <HospitalsDesktopWorkspace
          hospitals={data.hospitals}
          loading={data.loading}
          isFetching={data.isFetching}
          stats={data.hospitalPageStats}
          filters={state.filters}
          setFilters={actions.handleApplyFilters}
          kpiFilter={state.kpiFilter}
          setKpiFilter={actions.handleKpiFilterChange}
          focusedHospital={state.focusedHospital}
          setFocused={actions.setFocused}
          isFocused={actions.isFocused}
          setKeyboardFocusedId={actions.setKeyboardFocusedId}
          canEditFocused={state.focusedHospital ? role.canEditHospital(state.focusedHospital) : false}
          onView={actions.handleView}
          onEdit={actions.handleEdit}
          onClearFilters={actions.handleClearFilters}
          pagination={pagination}
          openFilters={actions.handleOpenFilters}
          filterSheetOpen={state.filterSheetOpen}
          loadError={data.hospitalPageError}
          onRetry={data.fetchHospitals}
          onRefresh={data.fetchHospitals}
          moduleRailItems={wayfinding.visibleModuleRail}
          routingPath={wayfinding.routingPath}
          onRailNavigate={wayfinding.handleRailNavigate}
          sortConfig={state.sortConfig}
          onSort={actions.handleSort}
          activeActionFeedback={state.activeActionFeedback}
          selectable={role.admin}
          selectedIds={selection.selectedIds}
          onToggleSelect={selection.handleToggleSelect}
          onSelectClick={selection.handleSelectClick}
          onSelectAll={selection.handleSelectAll}
          allSelected={selection.allSelected}
          someSelected={selection.someSelected}
        />
      )}

      {!wide&&compactHospital&&<MobileHospitalDetailSheet controlled activeHospital={compactHospital} setActiveHospital={closeCompact}
        canManage={role.canEditHospital(compactHospital)} triggerFromEvent={triggerFromEvent} onView={openRecord} onOpenSection={openRecord}
        workflowActive={recordOpen||editingRecord} onWorkflowClose={closeWorkflow} workflowCloseDisabled={dismissLocked} workflow={(recordOpen||editingRecord)&&record?<>
          <div hidden={editingRecord}><WorkflowHeaderScope hidden={editingRecord}><DetailRailActionHost disabled={editingRecord}>
            <HospitalRecordWorkspace key={record.id} hospital={record} loadedHospitals={data.hospitals} canManage={role.canEditHospital(record)} onClose={closeRecord} onEditFacility={editFacility} initialSection={initialSection} embedded onLockChange={setRecordLocked} onDismissLockChange={setDismissLocked} onRefresh={data.fetchHospitals}/>
          </DetailRailActionHost></WorkflowHeaderScope></div>
          {editingRecord&&<HospitalModal inlineSheet isOpen hospital={record} mode="edit" initialEditStage={editSection} initialField={editField} onClose={returnFromEdit} onSave={payload=>actions.handleSave(payload,{quietReceipt:Boolean(editField)})}/>}
        </>:null}/>}

      {!recordOpen && !isPhone && role.admin && (
        <BulkActionBar selectedCount={selection.selectedIds.length} onClear={selection.clearSelection}>
          <Button
            variant="ghost"
            size="icon"
            disabled
            className="h-10 w-10 rounded-pill bg-destructive/15 text-destructive disabled:opacity-40"
            title="Facility deletion is not available"
            aria-label="Facility deletion is not available"
          >
            <Trash2 className="h-5 w-5" />
          </Button>
        </BulkActionBar>
      )}

      {state.modalMode && !recordOpen && !editingRecord && (
        <HospitalModal
          isOpen={!!state.modalMode}
          onClose={actions.handleModalClose}
          hospital={state.selectedHospital}
          mode={state.modalMode}
          onSave={actions.handleSave}
        />
      )}

      <FilterSheet
        isOpen={state.filterSheetOpen}
        onOpenChange={setters.setFilterSheetOpen}
        filterSchema={filterSchema}
        onApply={actions.handleApplyFilters}
        initialValues={state.filters}
        resetValues={isPhone?(state.filters?.search?{search:state.filters.search}:{}):undefined}
        workflowPresentation={isPhone}
        viewToggle={null}
        isMobile={isMobile}
      />

      {isPhone?<HospitalStatisticsSheet open={state.analyticsModalOpen}
        onClose={()=>setters.setAnalyticsModalOpen(false)} stats={data.hospitalPageStats} hospitals={data.hospitals} profile={role.hospitalOperatorProfile}
        loading={data.loading||data.isFetching} error={Boolean(data.hospitalPageError)} />:<AnalyticsModal
        open={state.analyticsModalOpen}
        onClose={() => setters.setAnalyticsModalOpen(false)}
        analytics={data.hospitalPageStats}
        type="hospital"
      />}
    </div>
  );
};
