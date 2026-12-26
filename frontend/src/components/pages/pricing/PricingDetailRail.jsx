import React from 'react';
import { BadgeDollarSign } from 'lucide-react';
import { DetailRailShell } from '../../console/WorkspaceStage';
import { Shimmer } from '../../console/primitives';
import { getPricingRuleName } from './pricingPageModel';
import { PricingRuleFacts } from './PricingRuleFacts';
import {Button} from '../../ui/button';
import {WorkflowSheetHeader} from '../../mobile/canon/WorkflowSheetNavigation';
import { useResolvedPricePreview } from './useResolvedPricePreview';

export const PricingDetailRail = ({ price, loading, hasFilter, onOpenFacilityPricing, embedded = false, canvas = false }) => {
  const resolvedPreview = useResolvedPricePreview(price);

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
      {canvas ? <WorkflowSheetHeader title={getPricingRuleName(price)} /> : <h2 className="mb-4 px-2 text-xl font-semibold">{getPricingRuleName(price)}</h2>}
      <PricingRuleFacts price={price} resolvedPreview={resolvedPreview} />
      {onOpenFacilityPricing&&<Button variant="navbar" className="w-full mt-4" onClick={()=>onOpenFacilityPricing(price)}>Configure facility pricing</Button>}
      <div
        role="note"
        className="mt-5 rounded-inner bg-muted/25 px-4 py-3 text-sm text-muted-foreground"
      >
        Select a facility before changing prices.
      </div>
    </DetailRailShell>
  );
};
