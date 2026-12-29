import { useEffect, useState } from 'react';
import { toast } from 'sonner';
import { useAuth } from '../../../contexts/AuthContext';
import { handleApiError } from '../../../utils/errorHandler';
import {
  buildEmergencyRequestSubmission,
  createEmergencyRequestDraft,
  getRequestCoordinates,
  mergeEmergencyRequestDraft,
} from './requestModel';
import { buildEmergencyLifecyclePresentation } from '../../pages/requests/emergencyLifecyclePresentation';
import { saveEmergencyRequest } from './requestCommands';
import { useEmergencyRequestOptions } from './useEmergencyRequestOptions';

export const useEmergencyRequestModalController = ({
  isOpen,
  onClose,
  request,
  mode,
}) => {
  const { isAdmin, isOrgAdmin } = useAuth();
  const resolvedMode = mode || (request ? 'view' : 'create');
  const isView = resolvedMode === 'view';
  const isEdit = resolvedMode === 'edit';
  const isCreate = resolvedMode === 'create';
  const formId = 'emergency-request-form';
  const [formData, setFormData] = useState(() => createEmergencyRequestDraft(request));
  const [loading, setLoading] = useState(false);
  const [manualPickup, setManualPickup] = useState(null);
  const [pickupNeedsConfirmation, setPickupNeedsConfirmation] = useState(false);
  const options = useEmergencyRequestOptions({
    isOpen,
    isView,
    isCreate,
    isAdmin,
    isOrgAdmin,
  });

  useEffect(() => {
    if (!isOpen) return;
    setManualPickup(null);
    setPickupNeedsConfirmation(false);
    setFormData(request
      ? mergeEmergencyRequestDraft(createEmergencyRequestDraft(), request)
      : createEmergencyRequestDraft());
    // Realtime refreshes of this record must not overwrite the operator's edits.
    // Reinitialize only when the modal opens or the record identity changes.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isOpen, request?.id, resolvedMode]);

  useEffect(() => {
    if (isOpen && isView && request) {
      setFormData(mergeEmergencyRequestDraft(createEmergencyRequestDraft(), request));
    }
  }, [isOpen, isView, request]);

  const handleChange = (event) => {
    const { name, value } = event.target;
    if (name === 'location' && getRequestCoordinates(formData).hasLatitude && value !== formData.location) {
      setPickupNeedsConfirmation(true);
    }
    setFormData((previous) => ({ ...previous, [name]: value }));
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    if (manualPickup) {
      toast.error('Use or cancel the manual pickup address first.');
      return;
    }
    const facilityRequiredForSubmit = isCreate && isOrgAdmin();
    if (facilityRequiredForSubmit && !formData.hospital_id) {
      toast.error('Select a facility in your organization before creating this request.');
      return;
    }

    const coordinates = getRequestCoordinates(formData);
    if (pickupNeedsConfirmation) {
      toast.error('Confirm the pickup coordinates after changing the address.');
      return;
    }
    if (isEdit && getRequestCoordinates(createEmergencyRequestDraft(request)).hasLatitude && !coordinates.hasLatitude) {
      toast.error('Enter replacement pickup coordinates to change a saved pickup point.');
      return;
    }
    if (!coordinates.isValid) {
      toast.error('Enter a valid latitude and longitude together.');
      return;
    }

    setLoading(true);

    try {
      const submission = buildEmergencyRequestSubmission(formData, isCreate, coordinates);
      await saveEmergencyRequest({
        isCreate,
        isEdit,
        request,
        ...submission,
      });
      onClose(true);
    } catch (error) {
      console.error('Error saving emergency request:', error);
      handleApiError(error, 'create');
    } finally {
      setLoading(false);
    }
  };

  const selectedUser = options.users.find((user) => user.id === formData.user_id)
    || request?.profiles
    || request?.profile
    || null;
  const lifecyclePresentation = buildEmergencyLifecyclePresentation(formData);
  const modalTitle = isCreate ? 'New request' : isEdit ? 'Edit request' : 'Request details';
  const modalSubtitle = isCreate
    ? 'Create a request and send it to the care queue.'
    : isEdit
      ? 'Update request details.'
      : 'Review request details.';
  const submitLabel = loading ? 'Saving...' : isCreate ? 'Create request' : 'Save changes';
  const facilityRequired = isCreate && isOrgAdmin();
  const showFacilityControl = isCreate && (isAdmin() || isOrgAdmin());
  const submitDisabled = loading || Boolean(manualPickup) || (
    facilityRequired && (
      options.facilitiesLoading
      || Boolean(options.facilitiesError)
      || !formData.hospital_id
    )
  );

  return {
    ...options,
    formId,
    formData,
    setFormData,
    loading,
    isView,
    isEdit,
    isCreate,
    selectedUser,
    lifecyclePresentation,
    modalTitle,
    modalSubtitle,
    submitLabel,
    facilityRequired,
    showFacilityControl,
    submitDisabled,
    manualPickup, setManualPickup,
    pickupNeedsConfirmation,
    setPickupNeedsConfirmation,
    handleChange,
    handleSubmit,
  };
};
