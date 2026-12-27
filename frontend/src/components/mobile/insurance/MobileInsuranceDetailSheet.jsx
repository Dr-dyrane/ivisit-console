import React from 'react';
import { InsuranceModal } from '../../modals/InsuranceModal';

// Phone record opens the same progressive read workflow as desktop and tablet.
export const MobileInsuranceDetailSheet = ({ denied, activePolicy, setActivePolicy }) => {
  if (denied || !activePolicy) return null;
  return <InsuranceModal isOpen canRead={!denied} mode="view" policy={activePolicy} onClose={()=>setActivePolicy(null)}/>;
};
