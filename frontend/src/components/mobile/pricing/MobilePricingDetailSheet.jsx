import React,{useState} from 'react';
import { MobileDetailSheet } from '../MobileDetailSheet';
import { useResolvedPricePreview } from '../../pages/pricing/useResolvedPricePreview';
import { PricingRuleFacts } from '../../pages/pricing/PricingRuleFacts';
import { FacilityPriceEditor } from '../../pages/pricing/FacilityPriceEditor';
import { getMobilePricingTitle } from './mobilePricingModel';

export const MobilePricingDetailSheet = ({ activeItem, onClose, canEdit, onPriceConfirmed }) => {
  const resolvedPreview = useResolvedPricePreview(activeItem);
  const [editing,setEditing]=useState(false);
  const [saving,setSaving]=useState(false);
  if (!activeItem) return null;
  const hospitalId=activeItem.hospital_id||activeItem.hospitalId;
  const close=()=>{if(!saving){setEditing(false);onClose();}};
  return (
    <MobileDetailSheet isOpen onClose={close}
      title={getMobilePricingTitle(activeItem)}
      summaryWorkflow workflowActive={editing} workflowCloseDisabled={saving} onWorkflowClose={close}
      workflow={editing?<FacilityPriceEditor hospitalId={hospitalId} price={activeItem} onBack={()=>setEditing(false)} onSavingChange={setSaving} onConfirmed={row=>{setEditing(false);onPriceConfirmed?.(row);}}/>:null}
    >
      <PricingRuleFacts price={activeItem} resolvedPreview={resolvedPreview} onEditPrice={canEdit&&hospitalId?()=>setEditing(true):undefined} />
    </MobileDetailSheet>
  );
};
