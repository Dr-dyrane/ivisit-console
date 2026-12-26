import { useEffect, useMemo, useRef, useState } from 'react';
import { toast } from 'sonner';
import { driverManagementService as staffService } from '../../../services/driverManagementService';
import { registrationRoster, registrationStaffed } from './registrationStaffing';

import { useAuth } from '../../../contexts/AuthContext';
import { useAmbulancesMutations } from '../../../hooks/useAmbulancesMutations';
import {canEditMetadata,parseMetadataDraft} from '../../pages/ambulances/fleetMetadataModel';
import {
  assertAmbulanceWriteScope,
  createAmbulance,
  filterAmbulanceStationOptions,
  getAmbulances, getAmbulance,
  updateAmbulance,
} from '../../../services/ambulancesService';
import { getHospitals, getHospital } from '../../../services/hospitalsService';
import {
  createNotification,
  NotificationActions,
  NotificationTypes,
} from '../../../services/notificationService';
import {
  buildAmbulancePayload,
  getAmbulanceStationName,
  normalizeAmbulanceForm,
  matchesHospitalFleetRegistration, hasMatchingFleetIdentity,
  TRIP_OWNED_STATUSES, crewToArray,
  AMBULANCE_EDIT_FIELDS,buildAmbulanceEditPatch,unchangedAmbulanceEditFields,matchesAmbulanceEdit,
} from './ambulanceModalModel';

export const useAmbulanceModalController = ({ isOpen, onClose, ambulance, mode, listFilter, stationId, onCreated, onEdited }) => {
  const isView = mode === 'view';
  const isCreate = mode === 'create';
  const scopedCreate = Boolean(isCreate && stationId);
  const { isAdmin, isOrgAdmin, orgId, profile } = useAuth();
  const isAdminRole = isAdmin();
  const isOrgAdminRole = isOrgAdmin();
  const actorScope = useMemo(() => ({
    role: isAdminRole ? 'admin' : (isOrgAdminRole ? 'org_admin' : profile?.role),
    organization_id: profile?.organization_id || orgId || null,
    hospital_ids: profile?.hospital_ids || [],
    organization_scope: profile?.organization_scope || null,
  }), [isAdminRole, isOrgAdminRole, orgId, profile]);

  const initialForm = () => ({...normalizeAmbulanceForm(ambulance, orgId, isCreate, isOrgAdminRole), ...(scopedCreate ? {hospital_id:stationId,type:'',status:'available'} : {})});
  const [formData, setFormData] = useState(() => (
    initialForm()
  ));
  const [hospitals, setHospitals] = useState([]);
  const [loadingHospitals, setLoadingHospitals] = useState(false);
  const [loading, setLoading] = useState(false);
  const [registrationError,setRegistrationError]=useState('');
  const [unconfirmed,setUnconfirmed]=useState(null);
  const [roster,setRoster]=useState([]);
  const [rosterLoading,setRosterLoading]=useState(false);
  const [rosterError,setRosterError]=useState('');
  const [driver,setDriver]=useState(null);
  const [rosterRevision,setRosterRevision]=useState(0);
  const inFlight=useRef(false);
  const lockAfterWrite=useRef(false);
  const baseline=useRef(ambulance);
  const originalForm=useRef(initialForm());
  const [editReceipt,setEditReceipt]=useState(null);
  const [editNeedsRefresh,setEditNeedsRefresh]=useState(false);
  const scopeKey=JSON.stringify(actorScope);
  const sessionKey=JSON.stringify([isOpen,mode,ambulance?.id,scopeKey]);
  const activeSession=useRef(sessionKey);activeSession.current=sessionKey;

  // Keep writes on the existing query owner so list-scoped optimistic updates,
  // rollback, and root invalidation retain their current behavior.
  const createAmbulanceMutation = useAmbulancesMutations({
    mutationFn: createAmbulance,
    filter: listFilter,
  });
  const updateAmbulanceMutation = useAmbulancesMutations({
    mutationFn: ({ id, ...changes }) => updateAmbulance(id, changes),
    filter: listFilter,
  });

  useEffect(() => {
    setFormData(initialForm());
    baseline.current=ambulance;originalForm.current=initialForm();setEditReceipt(null);setEditNeedsRefresh(false);
    setRegistrationError('');setUnconfirmed(null);lockAfterWrite.current=false;
  // The scope and open state define the lifetime of a registration draft.
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ambulance?.id, orgId, isCreate, isOrgAdminRole, stationId, isOpen,scopeKey,mode]);

  useEffect(() => {
    if (!isOpen) return undefined;

    let cancelled = false;
    setLoadingHospitals(true);

    const stationRead=scopedCreate ? getHospital(stationId,{organizationId:isOrgAdminRole?orgId:undefined}).then(row=>row?[row]:[]) : getHospitals({ quiet: true, limit: 500 });
    stationRead
      .then((rows) => {
        if (!cancelled) {
          setHospitals(filterAmbulanceStationOptions(Array.isArray(rows) ? rows : [], actorScope));
        }
      })
      .catch((error) => {
        if (!cancelled) {
          console.error('Error loading ambulance station options:', error);
          setHospitals([]);
        }
      })
      .finally(() => {
        if (!cancelled) setLoadingHospitals(false);
      });

    return () => {
      cancelled = true;
    };
  }, [actorScope, isOpen, scopedCreate, stationId, isOrgAdminRole, orgId]);

  const stationName = useMemo(
    () => getAmbulanceStationName(ambulance, hospitals, formData.hospital_id),
    [ambulance, formData.hospital_id, hospitals]
  );
  const status = String(formData.status || 'unknown').toLowerCase();
  const lockedStation = hospitals.find(hospital=>hospital.id===stationId);
  const scopedStationReady = Boolean(scopedCreate && lockedStation?.organization_id && !loadingHospitals && (isAdminRole || (isOrgAdminRole && lockedStation.organization_id===orgId)));
  const selectedStation=hospitals.find(row=>row.id===formData.hospital_id);
  const registrationOrg=isOrgAdminRole?orgId:selectedStation?.organization_id||null;
  useEffect(()=>{
    let cancelled=false;
    setRoster([]);setDriver(null);setRosterError('');setRosterLoading(false);
    if(!isOpen||!isCreate||!registrationOrg||loadingHospitals)return undefined;
    setRosterLoading(true);
    staffService.getEligibleResponders(registrationOrg).then(rows=>{
      if(!cancelled)setRoster(registrationRoster(rows));
    }).catch(()=>{if(!cancelled)setRosterError('Drivers could not be loaded. Try again.');})
      .finally(()=>{if(!cancelled)setRosterLoading(false);});
    return ()=>{cancelled=true;};
  },[isOpen,isCreate,registrationOrg,formData.hospital_id,loadingHospitals,rosterRevision]);
  const selectDriver=id=>{if(!inFlight.current&&!lockAfterWrite.current)setDriver(roster.find(row=>row.responder_id===id)||null);};
  const staffingReady=Boolean(driver&&crewToArray(formData.crew).length&&registrationOrg&&(isAdminRole||isOrgAdminRole)&&!rosterLoading&&!rosterError);
  const tripOwnedStatus = TRIP_OWNED_STATUSES.has(status);
  const selectedStationIsInScope = !formData.hospital_id
    || hospitals.some((hospital) => hospital.id === formData.hospital_id);
  const stationOutOfScope = isOrgAdminRole
    && Boolean(formData.hospital_id)
    && !loadingHospitals
    && !selectedStationIsInScope;
  const editRecord=baseline.current;
  const editOwner=editRecord?.organization_id;
  const sourceStation=editRecord?.hospital_id||'';
  const editStations=hospitals.filter(row=>row.organization_id===editOwner);
  const editScopeReady=Boolean(editRecord?.id&&editOwner&&!loadingHospitals&&(isAdminRole||(isOrgAdminRole&&editOwner===actorScope.organization_id&&(!sourceStation||hospitals.some(row=>row.id===sourceStation)))));
  const canEditField=key=>editScopeReady&&!editNeedsRefresh&&!editReceipt&&(key==='hospital_id'?Boolean(!editRecord.current_call&&['available','offline','maintenance'].includes(String(editRecord.status||'').toLowerCase())&&editStations.some(row=>row.id!==sourceStation)):canEditMetadata(editRecord,key));
  const editPatch=buildAmbulanceEditPatch(formData,originalForm.current);
  const editValid=Object.entries(editPatch).every(([key,value])=>canEditField(key)&&(key==='hospital_id'?editStations.some(row=>row.id===value):parseMetadataDraft(key,formData[key]).valid));
  const canSubmit = !isCreate&&!isView?Boolean(editScopeReady&&Object.keys(editPatch).length&&editValid&&!loading&&!editReceipt&&!editNeedsRefresh):!isView
    && formData.call_sign?.trim()
    && formData.type
    && !stationOutOfScope
    && !loading
    && (!isCreate || (staffingReady && formData.license_plate?.trim() && !unconfirmed && (!scopedCreate || scopedStationReady)));
  const modalTitle = isCreate ? 'New unit' : formData.call_sign || 'Ambulance unit';

  const updateField = (name, value) => {
    if ((scopedCreate && ['hospital_id','organization_id'].includes(name)) || name==='status' || name==='eta') return;
    if (inFlight.current || lockAfterWrite.current) return;
    if(!isCreate&&(!AMBULANCE_EDIT_FIELDS.includes(name)||!canEditField(name)))return;
    setRegistrationError('');setFormData((current) => ({ ...current, [name]: value }));
  };

  const handleChange = (event) => {
    const { name, value } = event.target;
    updateField(name, value);
  };

  const closeModal = (shouldRefresh = false) => {
    if(inFlight.current)return;
    onClose(shouldRefresh);
  };

  const readNewUnit=async(receipt)=>{
    const record=await getAmbulance(receipt.id);
    if(!matchesHospitalFleetRegistration(record,receipt.payload,receipt.id))throw new Error('Unconfirmed record');
    return record;
  };
  const confirmRegistration=async(receipt,record)=>{
    const active=await staffService.getActiveStaffing(record.id,receipt.payload.organization_id);
    if(!registrationStaffed(record,active,receipt.payload.organization_id,receipt.driverId))return false;
    try { await createNotification(NotificationTypes.AMBULANCE,NotificationActions.CREATED,record.id,{message:`${receipt.payload.call_sign} was added`}); } catch { /* best effort */ }
    setUnconfirmed(null);setRegistrationError('');
    if(scopedCreate)onCreated?.(record);
    else{toast.success('Unit added');onClose(true);}
    return true;
  };
  const staffSavedUnit=async(receipt)=>{
    const current=await readNewUnit(receipt);
    if(await confirmRegistration(receipt,current))return;
    const active=await staffService.getActiveStaffing(current.id,receipt.payload.organization_id);
    if(current.profile_id||active||current.current_call||current.status!=='available')throw new Error('Unit changed');
    const fresh=registrationRoster(await staffService.getEligibleResponders(receipt.payload.organization_id));
    if(!fresh.some(row=>row.responder_id===receipt.driverId))throw new Error('Driver no longer available');
    await staffService.staffResponder(current.id,receipt.driverId);
    if(!await confirmRegistration(receipt,await readNewUnit(receipt)))throw new Error('Staffing not confirmed');
  };
  const checkRegistration=async()=>{
    if(inFlight.current||!unconfirmed?.id)return;
    inFlight.current=true;setLoading(true);
    try{
      const current=await readNewUnit(unconfirmed);
      if(await confirmRegistration(unconfirmed,current))return;
      const active=await staffService.getActiveStaffing(current.id,unconfirmed.payload.organization_id);
      if(!current.profile_id&&!active&&!current.current_call&&current.status==='available'){
        setUnconfirmed({...unconfirmed,canFinish:true});
        setRegistrationError('The vehicle was saved. Finish driver assignment to complete registration.');
      }else setRegistrationError('The vehicle or staffing has changed. Open the existing unit to review it.');
    }catch{setRegistrationError('The registration could not be confirmed. Check the fleet before adding another unit.');}
    finally{inFlight.current=false;setLoading(false);}
  };
  const finishRegistration=async()=>{
    if(inFlight.current||!unconfirmed?.canFinish)return;
    inFlight.current=true;setLoading(true);setUnconfirmed({...unconfirmed,canFinish:false});
    try{await staffSavedUnit(unconfirmed);}
    catch{setRegistrationError('Driver assignment could not be confirmed. Check the saved unit again; do not add another.');}
    finally{inFlight.current=false;setLoading(false);}
  };
  const submitRegistration=async()=>{
    if(!canSubmit||inFlight.current||lockAfterWrite.current)return;
    inFlight.current=true;setLoading(true);setRegistrationError('');
    let receipt, attempted=false, committed=false;
    try{
      const requestedStation=formData.hospital_id;
      const currentStation=requestedStation?await getHospital(requestedStation,{organizationId:isOrgAdminRole?orgId:undefined}):null;
      if(requestedStation&&(!currentStation||currentStation.id!==requestedStation||currentStation.organization_id!==registrationOrg))throw new Error('Station not verified');
      const payload=buildAmbulancePayload({...formData,organization_id:registrationOrg},{isCreate:true,isOrgAdmin:isOrgAdminRole,orgId});
      assertAmbulanceWriteScope(payload, actorScope);
      const rows=await getAmbulances({hospital_id:requestedStation||undefined,quiet:true});
      if(hasMatchingFleetIdentity(rows,formData,requestedStation||null)){
        setRegistrationError('That unit label or vehicle registration is already in this hospital. Choose a different one.');return;
      }
      const fresh=registrationRoster(await staffService.getEligibleResponders(registrationOrg));
      if(!fresh.some(row=>row.responder_id===driver.responder_id)){
        setRoster(fresh);setDriver(null);setRegistrationError('The selected driver is no longer available. Go back and choose another.');return;
      }
      // The allowed insert accepts an id. A generated operation id permits a
      // read-only recovery if transport fails after commit, without retrying create.
      const id=globalThis.crypto.randomUUID();
      receipt={id,payload:{...payload,id},driverId:driver.responder_id,canFinish:false};
      lockAfterWrite.current=true;attempted=true;
      const record=await createAmbulanceMutation.mutateAsync(receipt.payload);
      committed=true;
      if(!matchesHospitalFleetRegistration(record,receipt.payload,id))throw new Error('Unconfirmed record');
      await staffSavedUnit(receipt);
    }catch(error){
      const rejected=!committed&&['42501','23505','23514','23503','23502','22P02'].includes(error?.code);
      if(!attempted||rejected){lockAfterWrite.current=false;setRegistrationError(rejected?'The unit was not added. Review the details and try again.':'Could not verify the hospital, fleet or driver. Try again.');}
      else{setUnconfirmed(receipt);setRegistrationError('Registration is not complete. Check the saved unit before attempting another.');}
    }finally{inFlight.current=false;setLoading(false);}
  };

  const verifyEditScope=async(current)=>{
    if(!current||current.id!==editRecord.id||current.organization_id!==editOwner||(current.hospital_id||'')!==sourceStation)throw new Error('Scope changed');
    if(!(isAdminRole||(isOrgAdminRole&&editOwner===actorScope.organization_id)))throw new Error('Scope changed');
    if(sourceStation){const station=await getHospital(sourceStation,{organizationId:editOwner});if(!station||station.id!==sourceStation||station.organization_id!==editOwner)throw new Error('Scope changed');}
  };
  const finishEdit=async(receipt)=>{
    const verified=await getAmbulance(receipt.id);
    if(!matchesAmbulanceEdit(verified,receipt)||activeSession.current!==receipt.session)throw new Error('Unconfirmed record');
    setEditReceipt(null);setRegistrationError('');
    try{await createNotification(NotificationTypes.AMBULANCE,NotificationActions.UPDATED,receipt.id,{message:`${receipt.label} was updated`});}catch(error){console.warn('Ambulance notification was not created:',error);}
    if(activeSession.current===receipt.session){toast.success('Unit updated');onEdited?.(verified);onClose(true);}
  };
  const checkEdit=async()=>{
    if(inFlight.current||!editReceipt)return;
    inFlight.current=true;setLoading(true);
    try{await finishEdit(editReceipt);}catch{setRegistrationError('The change could not be confirmed. Return to the fleet before making another change.');}
    finally{inFlight.current=false;setLoading(false);}
  };
  const handleSubmit = async (event) => {
    event.preventDefault();
    if (isCreate) return submitRegistration();
    if (isView || !canSubmit || inFlight.current || lockAfterWrite.current) return;
    inFlight.current=true;
    setLoading(true);

    let attempted=false,committed=false,receipt;
    setRegistrationError('');
    try {
      const validateCurrent=current=>{
        if(!unchangedAmbulanceEditFields(current,editRecord,editPatch)||Object.keys(editPatch).some(key=>key==='hospital_id'?Boolean(current.current_call||!['available','offline','maintenance'].includes(current.status)):!canEditMetadata(current,key)))throw new Error('Unit changed');
      };
      const current=await getAmbulance(editRecord.id);await verifyEditScope(current);validateCurrent(current);
      const destination=editPatch.hospital_id||sourceStation;
      if(destination!==sourceStation){const station=await getHospital(destination,{organizationId:editOwner});if(!station||station.id!==destination||station.organization_id!==editOwner)throw new Error('Scope changed');}
      assertAmbulanceWriteScope({organization_id:editOwner,hospital_id:destination},actorScope);
      if(editPatch.call_sign||editPatch.license_plate||destination!==sourceStation){
        const rows=await getAmbulances({hospital_id:destination||undefined,quiet:true});
        const collisionRows=rows.filter(row=>row.id!==current.id&&(destination||row.organization_id===editOwner));
        const comparable=key=>String(editPatch[key]??current[key]??'').trim().toLowerCase();
        if(collisionRows.some(row=>(row.hospital_id||'')===destination&&['call_sign','license_plate'].some(key=>(destination!==sourceStation||key in editPatch)&&comparable(key)&&String(row[key]??'').trim().toLowerCase()===comparable(key)))){setRegistrationError('That unit label or registration already exists in the destination.');return;}
      }
      if(destination!==sourceStation){const station=await getHospital(destination,{organizationId:editOwner});if(!station||station.id!==destination||station.organization_id!==editOwner)throw new Error('Scope changed');}
      const fresh=await getAmbulance(current.id);await verifyEditScope(fresh);validateCurrent(fresh);
      if(activeSession.current!==sessionKey)return;
      receipt={id:fresh.id,organization_id:editOwner,hospital_id:destination,patch:editPatch,label:editPatch.call_sign||fresh.call_sign||'Unit',session:sessionKey};
      attempted=true;lockAfterWrite.current=true;
      const saved=await updateAmbulanceMutation.mutateAsync({id:fresh.id,...editPatch});committed=true;
      if(!matchesAmbulanceEdit(saved,receipt))throw new Error('Unconfirmed record');
      await finishEdit(receipt);
    } catch (error) {
      if(activeSession.current!==sessionKey)return;
      const rejected=!committed&&['42501','23505','23514','23503','23502','22P02'].includes(error?.code);
      if(!attempted||rejected){lockAfterWrite.current=false;if(['Scope changed','Unit changed'].includes(error?.message)){setEditNeedsRefresh(true);setRegistrationError('This unit or its permissions changed. Return to the fleet and review again.');}else setRegistrationError(rejected?'The change was not saved. Review and try again.':'Could not verify the unit. Try again.');}
      else{setEditReceipt(receipt);setRegistrationError('The save could not be confirmed. Check the saved change before trying again.');}
    } finally {
      inFlight.current=false;setLoading(false);
    }
  };

  return {
    ambulance,
    canSubmit,
    scopedStationReady, registrationError, unconfirmed, checkRegistration, finishRegistration,
    roster, rosterLoading, rosterError, driver, selectDriver, staffingReady, reloadRoster:()=>setRosterRevision(n=>n+1),
    closeModal,
    formData,
    handleChange,
    handleSubmit,
    hospitals,
    isAdminRole,
    isCreate,
    isOpen,
    isView,
    loading,
    loadingHospitals,
    modalTitle,
    selectedStationIsInScope,
    stationName,
    stationOutOfScope,
    status,
    tripOwnedStatus,
    updateField,
    editScopeReady,canEditField,editStations,editPatch,editValid,editReceipt,editNeedsRefresh,checkEdit,editOriginal:originalForm.current,
  };
};
