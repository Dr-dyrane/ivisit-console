import React,{useState} from 'react';
import { MobileDetailSheet } from '../MobileDetailSheet';
import { useResolvedPricePreview } from '../../pages/pricing/useResolvedPricePreview';
import { PricingRuleFacts } from '../../pages/pricing/PricingRuleFacts';
import { FacilityPriceRemoval } from '../../pages/pricing/FacilityPriceRemoval';
import { canRemoveFacilityPrice } from '../../../services/pricing/facilityPricing';
import { FacilityPriceEditor } from '../../pages/pricing/FacilityPriceEditor';
import { WorkflowSheetHeader } from '../canon/WorkflowSheetNavigation';
import { getMobilePricingTitle } from './mobilePricingModel';

export const MobilePricingDetailSheet = ({ activeItem, onClose, canEdit, onPriceConfirmed }) => {
  const resolvedPreview = useResolvedPricePreview(activeItem);
  const [editing,setEditing]=useState(false);
  const [details,setDetails]=useState(false);
  const [removing,setRemoving]=useState(false);
  const [saving,setSaving]=useState(false);
  if (!activeItem) return null;
  const hospitalId=activeItem.hospital_id||activeItem.hospitalId;
  const close=()=>{if(!saving){setEditing(false);setRemoving(false);setDetails(false);onClose();}};
  return (
    <MobileDetailSheet isOpen onClose={close}
      title={getMobilePricingTitle(activeItem)}
      summaryWorkflow workflowActive={editing||removing||details} mobileStack={editing} recoverCompactStepFocus={details} workflowCloseDisabled={saving} onWorkflowClose={close}
      workflow={removing?<FacilityPriceRemoval hospitalId={hospitalId} price={activeItem} onBack={()=>setRemoving(false)} onSavingChange={setSaving} onConfirmed={row=>{setRemoving(false);onPriceConfirmed?.(row);}}/>:editing?<FacilityPriceEditor hospitalId={hospitalId} price={activeItem} onBack={()=>setEditing(false)} onSavingChange={setSaving} onConfirmed={row=>{setEditing(false);onPriceConfirmed?.(row);}}/>:details?<><WorkflowSheetHeader title="View details" onBack={()=>setDetails(false)}/><PricingRuleFacts price={activeItem} resolvedPreview={resolvedPreview} details/></>:null}
    >
      <PricingRuleFacts price={activeItem} resolvedPreview={resolvedPreview} onDetails={()=>setDetails(true)} onRemovePrice={canEdit&&canRemoveFacilityPrice(activeItem)?()=>setRemoving(true):undefined} onEditPrice={canEdit&&hospitalId?()=>setEditing(true):undefined} />
    </MobileDetailSheet>
  );
};
