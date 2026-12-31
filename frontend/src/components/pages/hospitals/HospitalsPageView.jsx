import React, {useCallback,useEffect,useLayoutEffect,useRef,useState} from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import {useMapRecordReturn} from '../../../app/mapRecordReturn';
import { useScrollEdgeFade } from '../../../hooks/useScrollEdgeFade';
import { DetailRailActionHost } from '../../console/WorkspaceStage';
import { Trash2 } from 'lucide-react';
import { Button } from '../../ui/button';
import { BulkActionBar } from '../../common/BulkActionBar';
import { FilterSheet } from '../../common/FilterSheet';
import { SEOHead } from '../../common/SEOHead';
import { HospitalCreateSheet } from './HospitalCreateSheet';
import { HospitalModal } from '../../modals/HospitalModal';
import { isHospitalEditField } from '../../modals/hospital/hospitalModalModel';
import { MobileHospitals } from '../../mobile/MobileHospitals';
import { HospitalStatisticsSheet } from '../../mobile/hospitals/HospitalStatisticsSheet';
import { WorkflowHeaderScope, WorkflowSheetNavigationProvider } from '../../mobile/canon/WorkflowSheetNavigation';
import {MobileHospitalDetailSheet} from '../../mobile/hospitals/MobileHospitalDetailSheet';
import {useFeedback} from '../../../hooks/useFeedback';
import { usePaneFocus, useTabletLayoutMode } from '../../tablet/useTabletLayoutMode';
import { useNavigation } from '../../../contexts/NavigationContext';
import { HospitalRecordWorkspace } from './HospitalRecordWorkspace';
import { HospitalsDesktopWorkspace } from './HospitalsDesktopWorkspace';
import {OPEN_SCOPED_HOSPITAL_FROM_PANEL,openScopedHospitalFromPanel,restoreHospitalDirectoryReturn} from './hospitalPanelNavigation';

// Reported by the retained record workspace (never a second workflow state).
// Compact review/summary and the existing map host do not opt into this plane.
const deepHospitalSections=new Set(['beds','capacity','erwait','pricing','fleet','location-edit','retirement','evidence-upload']);

export const HospitalsPageView = ({ controller }) => {
  const { isPhone, isTablet, usesCompactNavigation } = useNavigation();
  const location=useLocation(); const navigate=useNavigate();
  const returnToMap=useMapRecordReturn();
  const compact=isPhone||isTablet;
  const wide=!compact;
  const tabletMode=useTabletLayoutMode({ pairedDirectory: true });
  const directoryScrollRef=useRef(null), detailScrollRef=useRef(null);
  usePaneFocus(isTablet ? tabletMode : null, directoryScrollRef);
  useScrollEdgeFade(directoryScrollRef,isTablet);
  const [tabletFooter,setTabletFooter]=useState(null);
  const [detailCollapsed,setDetailCollapsed]=useState(false);
  const [recordLocked,setRecordLocked]=useState(false);
  const [dismissLocked,setDismissLocked]=useState(false);
  const [compactSelection,setCompactSelection]=useState(null);
  const [editSection,setEditSection]=useState('choose');
  const [editField,setEditField]=useState(null);
  const [workspaceSection,setWorkspaceSection]=useState('overview');
  const [activeWorkspaceSection,setActiveWorkspaceSection]=useState('overview');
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

  const recordOpen = state.modalMode === 'view' && Boolean(state.selectedHospital?.id);
  const editingRecord=state.modalMode==='edit'&&Boolean(state.selectedHospital?.id);
  const record = recordOpen||editingRecord ? data.hospitals.find(hospital => hospital.id === state.selectedHospital.id) || state.selectedHospital : null;
  useScrollEdgeFade(detailScrollRef,isTablet&&Boolean(record));
  const intentSection=state.copilotIntent?.section;
  const intentIds=state.copilotIntent?.facilityIds;
  const scopedIntent=record&&intentSection&&intentIds?.includes(record.id)&&role.canEditHospital(record);
  const initialSection=scopedIntent&&workspaceSection==='overview'?intentSection:workspaceSection;
  const workspaceIntentKey=scopedIntent?location.key+':'+record.id+':'+intentSection:null;
  const directoryReturn=useRef(null);
  const obscuresDirectory=isPhone||(isTablet&&tabletMode==='stacked');
  const captureDirectory=useCallback(hospital=>{
    if(!obscuresDirectory||directoryReturn.current)return;
    const port=isPhone?document.getElementById('main-content'):directoryScrollRef.current;
    if(port)directoryReturn.current={port,top:port.scrollTop,phoneRowId:isPhone?hospital?.id:null};
  },[obscuresDirectory,isPhone]);
  useLayoutEffect(()=>{
    if(recordOpen||editingRecord||!directoryReturn.current)return;
    const previous=directoryReturn.current;
    directoryReturn.current=null;
    restoreHospitalDirectoryReturn(previous);
  },[recordOpen,editingRecord]);
  const openRecord = useCallback((hospital,section='overview')=>{if(recordLocked||dismissLocked||editingRecord)return false;captureDirectory(hospital);if(!isPhone)setDetailCollapsed(false);if(!wide)setCompactSelection(hospital);const destination=['beds','fleet'].includes(section)&&(section!=='fleet'||role.canEditHospital(hospital))?section:'overview';setWorkspaceSection(destination);setActiveWorkspaceSection(destination);actions.handleView(hospital);return true;},[isPhone,recordLocked,dismissLocked,editingRecord,wide,actions.handleView,role.canEditHospital,captureDirectory]);
  useEffect(()=>{if(!wide&&record)setCompactSelection(previous=>previous?.id===record.id?previous:record);},[wide,record]);
  useEffect(()=>{
    const openFromPanel=event=>openScopedHospitalFromPanel(event,{hospitals:data.hospitals,locked:recordLocked||editingRecord,loading:data.loading,onOpen:openRecord});
    window.addEventListener(OPEN_SCOPED_HOSPITAL_FROM_PANEL,openFromPanel);
    return()=>window.removeEventListener(OPEN_SCOPED_HOSPITAL_FROM_PANEL,openFromPanel);
  },[data.hospitals,data.loading,recordLocked,editingRecord,openRecord]);
  const closeRecord = () => {if(!recordLocked){if(returnToMap?.())return;setWorkspaceSection('overview');setActiveWorkspaceSection('overview');setCompactSelection(null);actions.handleModalClose();}};
  const closeWorkflow=()=>{if(!dismissLocked){if(returnToMap?.())return;setWorkspaceSection('overview');setActiveWorkspaceSection('overview');setCompactSelection(null);actions.handleModalClose();}};
  const editFacility = (section,field=null) => {if(!recordLocked&&!editingRecord&&record&&role.canEditHospital(record)&&['details','location','system'].includes(section)){
    if(section==='system'&&!role.admin)return;
    if(field&&!isHospitalEditField(section,field,role.admin))return;
    setEditSection(section);setEditField(field);setWorkspaceSection(section==='details'?'information':section);actions.handleEdit(record);
  }};
  const returnFromEdit=()=>{if(record&&!recordLocked)actions.handleView(record);};
  const selectCompact=hospital=>{if(!hospital?.id)return;if(isTablet&&detailCollapsed&&hospital.id===record?.id){setDetailCollapsed(false);return;}openRecord(hospital);};
  const explicitHospital=new URLSearchParams(location.search).has('id')||Boolean(state.copilotIntent?.hospitalId);
  // Never override a manually chosen record, an in-progress edit, or a scoped deep link.
  // Desktop preserves the existing urgency-aware focus and opens the same
  // record workflow; bulk selection remains a separate table concern.
  useEffect(()=>{
    if(!wide||explicitHospital||detailCollapsed||data.loading||data.isFetching||data.hospitalPageError||recordLocked||dismissLocked||editingRecord)return;
    if(!recordOpen&&state.focusedHospital){openRecord(state.focusedHospital);return;}
    if(recordOpen&&!data.hospitals.some(item=>item.id===record?.id)){
      if(state.focusedHospital)openRecord(state.focusedHospital);
      else actions.handleModalClose();
    }
  },[wide,explicitHospital,detailCollapsed,data.loading,data.isFetching,data.hospitalPageError,recordLocked,dismissLocked,editingRecord,recordOpen,state.focusedHospital,record?.id,data.hospitals,actions.handleModalClose,openRecord]);
  const autoSelect=isTablet&&tabletMode==='split'&&!detailCollapsed&&!recordOpen&&!editingRecord&&!explicitHospital&&!data.hospitalPageError;
  const selectInitial=useCallback((hospital,visibleRows)=>{
    if(autoSelect&&hospital){openRecord(hospital);return;}
    // A settled, fully loaded filter can remove the selected record. Do not
    // change explicit deep links, active edits, or a deliberately collapsed pane.
    if(isTablet&&tabletMode==='split'&&!detailCollapsed&&!explicitHospital&&!editingRecord&&!recordLocked&&!dismissLocked&&recordOpen&&!pagination.hasNextPage&&!visibleRows.some(row=>row.id===record?.id)){
      if(hospital)openRecord(hospital);
      else{setWorkspaceSection('overview');setActiveWorkspaceSection('overview');setCompactSelection(null);actions.handleModalClose();}
    }
  },[autoSelect,openRecord,isTablet,tabletMode,detailCollapsed,explicitHospital,editingRecord,recordLocked,dismissLocked,recordOpen,pagination.hasNextPage,record?.id,actions.handleModalClose]);
  const closeCompact=()=>{if(!recordLocked&&!recordOpen&&!editingRecord)setCompactSelection(null);};
  const compactHospital=!wide&&(record||data.hospitals.find(item=>item.id===compactSelection?.id)||compactSelection);
  const recordWorkflow=(recordOpen||editingRecord)&&record?<>
    <div hidden={editingRecord}><WorkflowHeaderScope hidden={editingRecord}><DetailRailActionHost disabled={editingRecord}>
      <HospitalRecordWorkspace key={record.id} hospital={record} loadedHospitals={data.hospitals} canManage={role.canEditHospital(record)} onClose={closeRecord} onEditFacility={editFacility} initialSection={initialSection} intentSection={scopedIntent?intentSection:null} intentKey={workspaceIntentKey} embedded onSectionChange={isPhone?setActiveWorkspaceSection:undefined} onLockChange={setRecordLocked} onDismissLockChange={setDismissLocked} onRefresh={data.fetchHospitals} onOpenRequest={id=>navigate("/emergencies?id="+encodeURIComponent(id))}/>
    </DetailRailActionHost></WorkflowHeaderScope></div>
    {editingRecord&&<HospitalModal inlineSheet isOpen hospital={record} mode="edit" initialEditStage={editSection} initialField={editField} onClose={returnFromEdit} onSave={payload=>actions.handleSave(payload,{quietReceipt:Boolean(editField)})}/>}
  </>:null;
  const showTabletDetail=Boolean(recordWorkflow)&&!detailCollapsed;
  const collapseTabletDetail=()=>{
    if(recordLocked||dismissLocked||editingRecord||returnToMap?.())return;
    setDetailCollapsed(true);
    requestAnimationFrame(()=>{
      const directory=directoryScrollRef.current;
      const row=Array.from(directory?.querySelectorAll('[data-mobile-hospital-row]')||[])
        .find(node=>node.dataset.mobileHospitalRow===record?.id);
      (row||directory)?.focus({preventScroll:true});
    });
  };
  const directory=(
        <MobileHospitals
          hospitals={data.hospitals}
          pagingScope={data.pagingScope}
          loading={data.loading}
          statistics={data.hospitalPageStats}
          filters={state.filters}
          setFilters={actions.handleApplyFilters}
          onView={openRecord}
          onSelectHospital={selectCompact}
          onInitialHospital={isTablet&&tabletMode==='split'?selectInitial:undefined}
          adaptiveTablet={isTablet}
          activeHospitalId={isTablet&&tabletMode==='split'?record?.id:undefined}
          inlineDetail={isTablet}
          onEdit={actions.handleEdit}
          errorMessage={data.hospitalPageError}
          onRetry={data.fetchHospitals}
          onRefresh={data.fetchHospitals}
          isAdmin={role.admin}
          isOrgAdmin={role.orgAdmin}
          onCreateHospital={role.canPreviewCreate?actions.handleOpenCreate:undefined}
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
  );
  return (
    <div className={isTablet ? 'min-h-0' : isPhone ? 'min-h-screen' : 'min-h-0 text-foreground'}>
      <SEOHead title="Hospitals" description="Manage network hospitals, bed capacity, and facility status." />

      {isPhone ? directory : isTablet ? (
        <div data-tablet-hospital-layout={tabletMode} data-tablet-dock={usesCompactNavigation?true:undefined} data-tablet-detail-collapsed={detailCollapsed?true:undefined} className="tablet-hospital-layout">
          <section ref={directoryScrollRef} tabIndex={-1} data-scroll-edge-fade aria-label="Hospital directory" data-tablet-primary-pane data-scroll-owner="primary" inert={tabletMode==='stacked'&&showTabletDetail} hidden={tabletMode==='stacked'&&showTabletDetail} className="min-w-0 min-h-0 overflow-y-auto overflow-x-hidden overscroll-contain no-scrollbar">
            {directory}
          </section>
          <section aria-label="Hospital management" data-tablet-detail-pane data-scroll-owner="detail" inert={detailCollapsed} hidden={detailCollapsed||tabletMode==='stacked'&&!showTabletDetail} className="min-w-0 min-h-0 flex flex-col overflow-hidden">
            {recordWorkflow?<DetailRailActionHost host={tabletFooter}><WorkflowSheetNavigationProvider onClose={tabletMode==='stacked'?closeWorkflow:undefined} closeDisabled={dismissLocked} onCollapse={tabletMode==='split'?collapseTabletDetail:undefined} collapseAsClose={!usesCompactNavigation} collapseDisabled={recordLocked||dismissLocked||editingRecord}>
              <div ref={detailScrollRef} data-scroll-edge-fade data-tablet-hospital-workflow className="min-w-0 min-h-0 flex-1 overflow-y-auto overflow-x-hidden overscroll-contain no-scrollbar px-4 py-3">{recordWorkflow}</div>
              <div ref={setTabletFooter} data-tablet-hospital-footer className="shrink-0 px-4 pb-3 space-y-1"/>
            </WorkflowSheetNavigationProvider></DetailRailActionHost>:<div className="flex min-h-48 flex-1 items-center justify-center text-sm text-muted-foreground" role="status">{data.loading||data.isFetching||autoSelect&&data.hospitals.length?'Loading hospital…':data.hospitalPageError?'Hospitals could not load':data.hospitals.length?'No hospital selected':'No hospitals found'}</div>}
          </section>
        </div>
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
          focusedHospital={record||(!explicitHospital?state.focusedHospital:null)}
          recordWorkflow={recordWorkflow?<WorkflowSheetNavigationProvider onCollapse={collapseTabletDetail} collapseAsClose collapseDisabled={recordLocked||dismissLocked||editingRecord}>{recordWorkflow}</WorkflowSheetNavigationProvider>:null}
          detailCollapsed={detailCollapsed}
          onOpenRecord={hospital=>{if(hospital?.id===record?.id){setDetailCollapsed(false);return;}openRecord(hospital);}}
          setFocused={actions.setFocused}
          isFocused={id=>record?record.id===id:actions.isFocused(id)}
          setKeyboardFocusedId={id=>{if(id){const hospital=data.hospitals.find(item=>item.id===id);if(hospital&&record?.id!==id)openRecord(hospital);}else actions.setKeyboardFocusedId(null);}}
          canEditFocused={state.focusedHospital ? role.canEditHospital(state.focusedHospital) : false}
          onView={openRecord}
          onEdit={actions.handleEdit}
          onClearFilters={actions.handleClearFilters}
          pagination={pagination}
          onCreateHospital={role.canPreviewCreate?actions.handleOpenCreate:undefined}
          openFilters={actions.handleOpenFilters}
          openStats={()=>setters.setAnalyticsModalOpen(true)}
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

      {isPhone&&compactHospital&&<MobileHospitalDetailSheet controlled activeHospital={compactHospital} setActiveHospital={closeCompact}
        canManage={role.canEditHospital(compactHospital)} triggerFromEvent={triggerFromEvent} onView={openRecord} onOpenSection={openRecord}
        workflowActive={recordOpen||editingRecord} mobileStack={editingRecord||(recordOpen&&deepHospitalSections.has(activeWorkspaceSection))} onWorkflowClose={closeWorkflow} workflowCloseDisabled={dismissLocked} workflow={recordWorkflow}/>}


      {!compact && role.admin && (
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
          onClose={returnToMap||actions.handleModalClose}
          hospital={state.selectedHospital}
          mode={state.modalMode}
          onSave={actions.handleSave}
        />
      )}

      {role.canPreviewCreate && controller.createJourney.open && <HospitalCreateSheet profile={controller.createJourney.profile}
        onClose={()=>controller.createJourney.setOpen(false)}
        onOpenExisting={hospital=>{const record=data.hospitals.find(item=>item.id===hospital.id);controller.createJourney.setOpen(false);if(record)openRecord(record);else navigate('/hospitals?id='+encodeURIComponent(hospital.id));}}/>}
      <FilterSheet
        isOpen={state.filterSheetOpen}
        onOpenChange={setters.setFilterSheetOpen}
        filterSchema={filterSchema}
        onApply={actions.handleApplyFilters}
        initialValues={state.filters}
        resetValues={state.filters?.search?{search:state.filters.search}:{}}
        workflowPresentation={true}
        viewToggle={null}
        isMobile={isMobile}
      />

      {<HospitalStatisticsSheet open={state.analyticsModalOpen}
        onClose={()=>setters.setAnalyticsModalOpen(false)} stats={data.hospitalPageStats} hospitals={data.hospitals} profile={role.hospitalOperatorProfile}
        loading={data.loading||data.isFetching} error={Boolean(data.hospitalPageError)} />}
    </div>
  );
};
