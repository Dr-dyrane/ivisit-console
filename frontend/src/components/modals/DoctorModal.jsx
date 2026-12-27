import React from 'react';

import { DoctorModalView } from './doctor/DoctorModalView';
import { useDoctorModalController } from './doctor/useDoctorModalController';

export { buildStaffPayload, normalizeForm } from './doctor/doctorModalModel';

export const DoctorModal = (props) => {
  const controller = useDoctorModalController({...props, mode: props.mode === 'edit' ? 'view' : props.mode});
  return <DoctorModalView {...controller} specialtyRows={props.specialtyRows} />;
};

export default DoctorModal;
