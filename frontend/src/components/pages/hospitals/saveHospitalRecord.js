import { toast } from 'sonner';
import { createNotification, NotificationActions, NotificationTypes } from '../../../services/notificationService';

// Both directory and map use the same exact-record write and confirmed receipt.
export async function saveHospitalRecord(hospital, values, mutate, { quietReceipt = false } = {}) {
  try {
    if (!hospital?.id) throw new Error('Facility edit requires a selected facility');
    const updated = await mutate({ ...values, id: hospital.id });
    if (updated?.id !== hospital.id ||
        Object.entries(values).some(([key, value]) => JSON.stringify(updated[key]) !== JSON.stringify(value))) {
      throw new Error('Facility update not confirmed in returned record');
    }
    try {
      await createNotification(NotificationTypes.HOSPITAL, NotificationActions.UPDATED, updated.id, {
        message: `${values.name || hospital.name || 'Facility'} has been updated`,
      });
    } catch (error) { console.warn('Save succeeded but notification failed:', error); }
    if (!quietReceipt) toast.success('Facility updated');
    return updated;
  } catch (error) {
    console.error('Error saving hospital:', error);
    toast.error('Facility update could not be confirmed. Refresh the facility before trying again.');
    throw error;
  }
}
