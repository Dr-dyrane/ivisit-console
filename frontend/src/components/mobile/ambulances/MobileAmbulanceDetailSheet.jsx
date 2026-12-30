import React from 'react';
import {
  Ambulance,
  Car,
  Clock,
  Edit,
  Eye,
  Hash,
  MapPin,
  Radio,
} from 'lucide-react';
import { MobileDetailSheet } from '../MobileDetailSheet';
import { useFeedback } from '../../../hooks/useFeedback';
import { FEEDBACK_TYPES } from '../../../contexts/FeedbackContext';
import { getAmbulanceStatusIcon } from '../../../constants/ambulanceStatus';
import { statusPill } from '../../../constants/vitalTracks';
import { getMobileAmbulanceDetailModel } from './mobileAmbulancesModel';

export const MobileAmbulanceDetailSheet = ({
  ambulance,
  canManage,
  onClose,
  onView,
  onEdit,
  hostScroll = false,
}) => {
  const { triggerFromEvent } = useFeedback();
  const model = getMobileAmbulanceDetailModel(ambulance);
  if (!model) return null;

  return (
    <MobileDetailSheet
      isOpen={!!ambulance}
      hostScroll={hostScroll}
      hostFlush={hostScroll}
      onClose={onClose}
      icon={Ambulance}
      iconTone={model.color}
      eyebrow={model.typeLabel}
      title={ambulance.call_sign || 'Unknown Unit'}
      statusPill={statusPill(model.status, model.availabilityLabel)}
      islands={[
        { icon: MapPin, label: 'Station', value: model.station },
        model.activeRun && { icon: Clock, label: 'ETA', value: model.etaLabel },
        model.vehicleLabel && { icon: Car, label: 'Vehicle', value: model.vehicleLabel },
        model.currentCallLabel && {
          icon: Radio,
          label: 'Active call',
          value: model.currentCallLabel,
        },
        { icon: getAmbulanceStatusIcon(model.status), label: 'Reported status', value: model.availabilityLabel },
        {
          icon: Hash,
          label: 'Unit ID',
          value: model.unitId,
          onPress: (event) => {
            navigator.clipboard?.writeText(model.unitId)?.catch(() => {});
            triggerFromEvent(event, {
              variant: FEEDBACK_TYPES.SUCCESS,
              color: 'hsl(var(--spark))',
              haptic: true,
              sound: true,
            });
          },
        },
      ]}
      primary={onView ? {
        label: 'Details',
        icon: Eye,
        onClick: () => {
          onClose?.();
          onView(ambulance);
        },
      } : undefined}
      secondary={canManage && onEdit ? {
        icon: Edit,
        onClick: () => {
          onClose();
          onEdit(ambulance);
        },
        'aria-label': `Edit ${ambulance.call_sign || 'unit'}`,
      } : undefined}
    />
  );
};
