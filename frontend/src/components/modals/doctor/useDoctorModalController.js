import { useEffect, useMemo, useState } from 'react';
import { toast } from 'sonner';

import { useAuth } from '../../../contexts/AuthContext';
import {
  assertDoctorWriteScope,
  createDoctor,
  filterDoctorFacilityOptions,
  updateDoctor,
} from '../../../services/doctorsService';
import { getHospitals } from '../../../services/hospitalsService';
import { handleApiError } from '../../../utils/errorHandler';
import { useDoctorsMutations, applyOptimisticUpsert } from '../../../hooks/useDoctorsMutations';
import {
  buildStaffPayload,
  cleanText,
  getFacilityName,
  getStaffStatusMeta,
  normalizeForm,
} from './doctorModalModel';

export const useDoctorModalController = ({ isOpen, onClose, doctor:providedDoctor, mode, listFilter, onSchedule, embedded=false }) => {
  const [confirmedRecord,setConfirmedRecord] = useState(null);
  // Retain the exact write receipt while the directory query converges. A newer
  // record from the existing query supersedes it; no second persistence layer.
  const doctor = confirmedRecord?.id===providedDoctor?.id && confirmedRecord && (!providedDoctor?.updated_at || !confirmedRecord.updated_at || Date.parse(confirmedRecord.updated_at)>=Date.parse(providedDoctor.updated_at)) ? confirmedRecord : providedDoctor;
  useEffect(()=>setConfirmedRecord(null),[providedDoctor?.id,isOpen]);
  const [editingField,setEditingField] = useState(null);
  useEffect(()=>setEditingField(null),[doctor?.id,isOpen]);
  const resolvedMode = editingField ? 'edit' : (mode || (doctor ? 'view' : 'create'));
  const isView = resolvedMode === 'view';
  const isEdit = resolvedMode === 'edit';
  const isCreate = resolvedMode === 'create';
  const isProfileLinked = Boolean(doctor?.profile_id);
  const { isAdmin, isOrgAdmin, profile } = useAuth();
  const isAdminRole = Boolean(isAdmin?.());
  const isOrgAdminRole = Boolean(isOrgAdmin?.());
  const canManageStaff = isAdminRole || isOrgAdminRole;
  const actorScope = useMemo(() => ({
    role: isAdminRole ? 'admin' : (isOrgAdminRole ? 'org_admin' : profile?.role),
    organization_id: profile?.organization_id || null,
    hospital_ids: profile?.hospital_ids || [],
    organization_scope: profile?.organization_scope || null,
  }), [isAdminRole, isOrgAdminRole, profile]);

  const [formData, setFormData] = useState(() => normalizeForm(doctor));
  const [facilities, setFacilities] = useState([]);
  const [loadingFacilities, setLoadingFacilities] = useState(false);
  const [facilityError, setFacilityError] = useState('');
  const [facilitiesPartial, setFacilitiesPartial] = useState(false);
  const [saving, setSaving] = useState(false);

  // Keep writes on the existing React Query mutation boundary. The exact list
  // filter preserves optimistic update ownership for DoctorsPage callers.
  const createDoctorMutation = useDoctorsMutations({
    mutationFn: payload => createDoctor(payload, {id:profile?.id,role:actorScope.role,organization_id:actorScope.organization_id}),
    filter: listFilter,
  });
  const updateDoctorMutation = useDoctorsMutations({
    mutationFn: ({ id, ...changes }) => updateDoctor(id, changes),
    applyOptimistic: applyOptimisticUpsert,
    filter: listFilter,
  });

  useEffect(() => {
    if (!isOpen) return;
    setFormData(normalizeForm(doctor));
  // Do not replace in-progress local edits during a same-record query refresh.
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [doctor?.id, isOpen, resolvedMode]);

  useEffect(() => {
    if (isOpen && isView) setFormData(normalizeForm(doctor));
  }, [doctor, isOpen, isView]);

  useEffect(() => {
    if (!isOpen) return;

    let cancelled = false;

    const loadFacilities = async () => {
      setLoadingFacilities(true);
      setFacilityError('');
      setFacilitiesPartial(false);

      try {
        const rows = await getHospitals({ quiet: true, limit: 500 });
        const visibleFacilities = Array.isArray(rows) ? rows : rows?.data || [];
        if (cancelled) return;

        const scopedFacilities = filterDoctorFacilityOptions(visibleFacilities, actorScope);
        setFacilitiesPartial(visibleFacilities.length >= 500);
        setFacilities(scopedFacilities);
        if (isCreate && scopedFacilities.length === 1) {
          setFormData((current) => ({
            ...current,
            hospital_id: current.hospital_id || scopedFacilities[0].id,
          }));
        }
      } catch (error) {
        if (cancelled) return;
        setFacilityError('Facilities are unavailable right now.');
      } finally {
        if (!cancelled) {
          setLoadingFacilities(false);
        }
      }
    };

    loadFacilities();

    return () => {
      cancelled = true;
    };
  }, [actorScope, isCreate, isOpen]);

  const status = getStaffStatusMeta(formData.status, doctor?.is_available);
  const facilityName = useMemo(
    () => getFacilityName(doctor, facilities, formData.hospital_id),
    [doctor, facilities, formData.hospital_id]
  );
  const selectedFacilityIsInScope = isAdminRole
    || !formData.hospital_id
    || facilities.some((facility) => facility.id === formData.hospital_id);
  const facilityOutOfScope = isOrgAdminRole
    && Boolean(formData.hospital_id)
    && !loadingFacilities
    && !selectedFacilityIsInScope;
  const title = isCreate ? 'Add doctor' : formData.name || 'Doctor profile';
  const subtitle = isCreate ? 'Create a directory record' : formData.specialization || 'Staff member';

  const closeModal = (shouldRefresh = false) => {
    if (saving) return;
    onClose?.(shouldRefresh);
  };

  const updateField = (field, value) => {
    if (field === 'hospital_id' && !isCreate) return;
    setFormData((current) => ({
      ...current,
      [field]: value,
    }));
  };

  const handleSubmit = async (event) => {
    event.preventDefault();

    if (isView) return;
    if (!canManageStaff) {
      toast.error('Your account cannot edit staff.');
      return;
    }

    const fullPayload = buildStaffPayload(formData, { isCreate, isProfileLinked });
    // Progressive editors save only the selected authorized field. Do not
    // resubmit hidden fields or require an unrelated legacy field to exist.
    const singleField = !isCreate && Boolean(editingField);
    const editableFields = ['name','specialization','email','phone','license_number','experience','about'];
    if (singleField && (!editableFields.includes(editingField) || !Object.hasOwn(fullPayload,editingField))) {
      toast.error('This field cannot be changed here.');
      return;
    }
    const payload = singleField ? { [editingField]:fullPayload[editingField] } : fullPayload;
    if ((!singleField && (!cleanText(formData.name) || !cleanText(formData.email) || !payload.specialization)) || (singleField && ['name','email','specialization'].includes(editingField) && !payload[editingField])) {
      toast.error('Name, email, and specialty are required.');
      return;
    }
    if ((!singleField || editingField==='email') && !isProfileLinked && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(formData.email).trim())) {
      toast.error('Enter a valid email address.');
      return;
    }
    if ((!singleField || editingField==='experience') && formData.experience !== '' && (!Number.isInteger(Number(formData.experience)) || Number(formData.experience) < 0)) {
      toast.error('Enter a whole number of years of experience, zero or greater.');
      return;
    }
    if (loadingFacilities || facilityError || facilityOutOfScope) {
      toast.error('Select an available facility in your authorized scope.');
      return;
    }
    if (isCreate && !payload.hospital_id) {
      toast.error('Select a facility first.');
      return;
    }

    try {
      assertDoctorWriteScope(payload, actorScope, { requireFacility: isCreate && isOrgAdminRole });
    } catch (scopeError) {
      toast.error(scopeError.message);
      return;
    }

    setSaving(true);

    try {
      if (isCreate) {
        await createDoctorMutation.mutateAsync(payload);
        toast.success('Doctor added.');
      } else if (isEdit && doctor?.id) {
        // The id is mutation metadata only; the adapter strips it before the
        // existing updateDoctor(id, changes) receiver is called.
        const receipt=await updateDoctorMutation.mutateAsync({ id: doctor.id, ...payload });
        if (singleField) {
          if (receipt?.id!==doctor.id) throw new Error('Staff change could not be confirmed.');
          setConfirmedRecord({...doctor,...payload,...receipt});
          setEditingField(null);
        }
        toast.success('Staff changes saved.');
      }

      if (embedded || singleField) setEditingField(null);
      else closeModal(true);
    } catch (error) {
      handleApiError(error, isCreate ? 'create' : 'update');
    } finally {
      setSaving(false);
    }
  };

  return {
    actorScope,
    canManageStaff,
    closeModal, editingField, setEditingField, doctor, onSchedule, embedded,
    facilities,
    facilityError,
    facilitiesPartial,
    facilityName,
    facilityOutOfScope,
    formData,
    handleSubmit,
    isAdminRole,
    isCreate,
    isEdit,
    isOpen,
    isProfileLinked,
    isView,
    loadingFacilities,
    resolvedMode,
    saving,
    selectedFacilityIsInScope,
    status,
    subtitle,
    title,
    updateField,
  };
};

export default useDoctorModalController;
