import React from 'react';
import { HospitalSpatialGlyph } from './HospitalSpatialGlyph';
import { getHospitalStatus, orbClassFor } from '../../mobile/hospitals/mobileHospitalsModel';

export const HospitalAvatar = ({ hospital, size = 'h-9 w-9', iconSize = 'h-4 w-4' }) => (
  <span className={`relative flex ${size} shrink-0 items-center justify-center overflow-hidden rounded-pill spatial-identity ${orbClassFor(getHospitalStatus(hospital))}`} style={{background:"transparent"}}>
    <HospitalSpatialGlyph size={size.includes("h-14")?50:34} />
    {hospital?.image && (
      <img
        src={hospital.image}
        alt=""
        className="absolute inset-0 h-full w-full rounded-pill object-cover"
        onError={(event) => { event.currentTarget.style.display = 'none'; }}
      />
    )}
  </span>
);
