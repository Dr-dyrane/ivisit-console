import { supabase } from '../../lib/supabase';
import {
  classifyScheduleError,
  isValidIanaTimezone,
  normalizeIanaTimezone,
  unwrapScheduleMutationRow,
  validateScheduleDraft,
} from './projection';

const assertValidDraft = (scheduleData) => {
  const errors = validateScheduleDraft(scheduleData);
  if (Object.keys(errors).length) {
    const error = new Error(Object.values(errors)[0]);
    error.code = 'invalid_schedule_draft';
    throw error;
  }
};

const upsertSchedule = async (scheduleData, scheduleId = null, original = null) => {
  try {
    assertValidDraft(scheduleData);
    if (scheduleId && (!original || original.id !== scheduleId ||
      original.doctor_id !== scheduleData.doctor_id || !original.updated_at)) {
      throw new Error('SCHEDULE_REFRESH_REQUIRED: reopen the shift');
    }
    const args = {
      p_doctor_id: scheduleData.doctor_id,
      p_date: scheduleData.date,
      p_start_time: scheduleData.start_time,
      p_end_time: scheduleData.end_time,
      p_shift_type: scheduleData.shift_type,
      p_is_available: scheduleData.is_available !== false,
      p_schedule_id: scheduleId,
      p_expected_revision: scheduleId ? {
        updated_at: original.updated_at,
        date: original.date,
        start_time: original.start_time,
        end_time: original.end_time,
        shift_type: original.shift_type,
        is_available: original.is_available !== false,
      } : {},
    };
    const { data, error } = await supabase.rpc('upsert_doctor_schedule_checked', args);
    if (error) throw error;
    const row = unwrapScheduleMutationRow(data);
    if (!(row?.id || row?.schedule_id) || row.doctor_id !== scheduleData.doctor_id || (scheduleId && (row.id || row.schedule_id) !== scheduleId)) throw new Error("Schedule change could not be verified.");
    return row;
  } catch (error) {
    if (error?.code === 'invalid_schedule_draft') throw error;
    throw classifyScheduleError(error);
  }
};

export async function createStaffSchedule(scheduleData) {
  return upsertSchedule(scheduleData, null);
}

export async function updateStaffSchedule(scheduleId, scheduleData, original) {
  return upsertSchedule(scheduleData, scheduleId, original);
}

export async function deleteStaffSchedule(scheduleId) {
  try {
    const { data, error } = await supabase.rpc('delete_doctor_schedule', {
      p_schedule_id: scheduleId,
    });
    if (error) throw error;
    if (data !== true) throw new Error("Schedule removal could not be verified.");
    return data;
  } catch (error) {
    throw classifyScheduleError(error);
  }
}

export async function confirmHospitalTimezone(hospitalId, timezone) {
  try {
    const normalizedTimezone = normalizeIanaTimezone(timezone);
    if (!hospitalId || !isValidIanaTimezone(normalizedTimezone)) {
      throw new Error('Enter a valid IANA timezone before confirming.');
    }
    const { data, error } = await supabase.rpc('confirm_hospital_timezone', {
      p_hospital_id: hospitalId,
      p_timezone: normalizedTimezone,
    });
    if (error) throw error;
    return data;
  } catch (error) {
    throw classifyScheduleError(error);
  }
}
