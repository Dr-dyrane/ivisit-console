import React, { useCallback, useMemo, useState } from 'react';
import { useAuth } from '../../../contexts/AuthContext';
import { useAmbulancesQuery } from '../../../hooks/useAmbulancesQuery';
import { isValidUUID } from '../../../lib/utils';
import { WorkflowActions, WorkflowBack, WorkflowHeading } from '../../modals/hospital/HospitalWorkflowLayout';
import { AMBULANCE_DEFAULT_SORT, AMBULANCE_PAGE_SIZE, buildAmbulanceQueryFilter } from './ambulancePageModel';
import { HospitalFleetWorkspace } from './HospitalFleetWorkspace';

// This adapter owns only the existing hospital-filtered list and local modal
// state. It deliberately does not mount the route controller, header, atlas,
// global listeners, navigation, or a second command implementation.
function ScopedHospitalFleet({hospital, initialCreate, onBack, onLockChange, onDismissLockChange}) {
  const [limit,setLimit]=useState(AMBULANCE_PAGE_SIZE);
  const [modalMode,setModalMode]=useState(initialCreate?'create':null);
  const queryFilter=useMemo(()=>buildAmbulanceQueryFilter({
    filters:{hospital:hospital.id}, kpiFilter:'all', sortConfig:AMBULANCE_DEFAULT_SORT,
    isMobile:true,currentPage:1,itemsPerPage:limit,offset:0,
  }),[hospital.id,limit]);
  const query=useAmbulancesQuery(queryFilter);
  const handleCreate=useCallback(()=>setModalMode('create'),[]);
  const handleModalClose=useCallback(()=>setModalMode(null),[]);
  const nextPage=useCallback(()=>setLimit(previous=>previous+AMBULANCE_PAGE_SIZE),[]);
  // Do not display cached/placeholder rows from another hospital.
  const ambulances=query.ambulances.filter(unit=>unit.hospital_id===hospital.id);
  const controller={
    state:{hospitalWorkspaceId:hospital.id,stationFilterName:hospital.name||'Selected hospital',modalMode},
    data:{ambulances,loading:query.loading,isFetching:query.isFetching,loadError:query.error?'Ambulances could not be loaded.':null,fetchAmbulances:query.refetch},
    actions:{handleCreate,handleModalClose},queryFilter,
    pagination:{hasNextPage:Number.isFinite(query.count)&&query.count>limit,nextPage},
  };
  return <HospitalFleetWorkspace controller={controller} embedded onBack={onBack} onLockChange={onLockChange} onDismissLockChange={onDismissLockChange}/>;
}

export function HospitalFleetEmbedded({hospital,initialCreate=false,onBack,onLockChange,onDismissLockChange}){
  const {isAdmin,isOrgAdmin,orgId,profile}=useAuth();
  const organizationId=profile?.organization_id||orgId;
  const allowed=isValidUUID(hospital?.id)&&(isAdmin()||(isOrgAdmin()&&organizationId&&hospital.organization_id===organizationId));
  if(!allowed)return <section className="space-y-3"><WorkflowHeading title="Ambulances"/><p role="alert" className="text-sm text-muted-foreground">This hospital fleet is not available to your account.</p><WorkflowActions><WorkflowBack onClick={onBack}>Back to hospital</WorkflowBack></WorkflowActions></section>;
  return <ScopedHospitalFleet key={hospital.id} hospital={hospital} initialCreate={initialCreate} onBack={onBack} onLockChange={onLockChange} onDismissLockChange={onDismissLockChange}/>;
}
