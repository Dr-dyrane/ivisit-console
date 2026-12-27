import React,{useState} from 'react';
import { BadgeDollarSign } from 'lucide-react';
import { DetailRailShell } from '../../console/WorkspaceStage';
import { Shimmer } from '../../console/primitives';
import { getPricingRuleName } from './pricingPageModel';
import { PricingRuleFacts } from './PricingRuleFacts';
import { FacilityPriceRemoval } from './FacilityPriceRemoval';
import { canRemoveFacilityPrice } from '../../../services/pricing/facilityPricing';
import { FacilityPriceEditor } from './FacilityPriceEditor';
import {WorkflowSheetHeader} from '../../mobile/canon/WorkflowSheetNavigation';
import { useResolvedPricePreview } from './useResolvedPricePreview';

export const PricingDetailRail = ({ price, loading, hasFilter, canEdit, onPriceConfirmed, embedded = false, canvas = false }) => {
  const resolvedPreview = useResolvedPricePreview(price);
  const [editingId,setEditingId]=useState(null);
  const [detailsId,setDetailsId]=useState(null);
  const details=Boolean(price&&detailsId===price.id);
  const editing=Boolean(price&&editingId===price.id);
  const [removingId,setRemovingId]=useState(null);
  const removing=Boolean(price&&removingId===price.id);

  if (loading && !price) {
    return (
      <DetailRailShell embedded={embedded} canvas={canvas}>
        <Shimmer className="h-32 rounded-modal" />
        <div className="mt-4 space-y-2">
          {[0, 1, 2, 3, 4, 5].map((index) => (
            <Shimmer key={index} className="h-[52px] rounded-inner" />
          ))}
        </div>
      </DetailRailShell>
    );
  }

  if (!price) {
    return (
      <DetailRailShell embedded={embedded} canvas={canvas}>
        <div className="flex min-h-[360px] flex-col items-center justify-center text-center">
          <BadgeDollarSign className="mb-4 h-10 w-10 text-muted-foreground/60" />
          <h2 className="text-xl font-semibold">No rule selected</h2>
          <p className="mt-2 max-w-[260px] text-sm text-muted-foreground">
            {hasFilter
              ? 'Rules matching the current filters will appear here.'
              : 'Select a pricing rule to view its details.'}
          </p>
        </div>
      </DetailRailShell>
    );
  }

  return (
    <DetailRailShell embedded={embedded} canvas={canvas}>
      {removing?<FacilityPriceRemoval hospitalId={price.hospital_id||price.hospitalId} price={price} onBack={()=>setRemovingId(null)} onConfirmed={row=>{setRemovingId(null);onPriceConfirmed?.(row);}}/>:editing?<FacilityPriceEditor hospitalId={price.hospital_id||price.hospitalId} price={price} onBack={()=>setEditingId(null)} onConfirmed={row=>{setEditingId(null);onPriceConfirmed?.(row);}}/>:details?<><WorkflowSheetHeader title="View details" onBack={()=>setDetailsId(null)}/><PricingRuleFacts price={price} resolvedPreview={resolvedPreview} details/></>:<>
      {canvas ? <WorkflowSheetHeader title={getPricingRuleName(price)} /> : <h2 className="mb-4 px-2 text-xl font-semibold">{getPricingRuleName(price)}</h2>}
      <PricingRuleFacts price={price} resolvedPreview={resolvedPreview} onDetails={()=>setDetailsId(price.id)} onRemovePrice={canEdit&&canRemoveFacilityPrice(price)?()=>setRemovingId(price.id):undefined} onEditPrice={canEdit&&(price.hospital_id||price.hospitalId)?()=>setEditingId(price.id):undefined}/>
      </>}
    </DetailRailShell>
  );
};
