import React from 'react';
import { BarChart3, ChevronRight, Download, Filter, Plus } from 'lucide-react';
import { GroupPanel, ROW_IDENTITY_TONES, RowTrailingValue } from '../mobile/canon/GroupedList';
import { TapCard } from '../mobile/canon/Tap';
import { formatPricingAmount, getPricingRuleName, getPricingRateIdentity, getPricingSourceIdentity } from '../pages/pricing/pricingPageModel';
import { afterPanelClose } from './afterQuickActionsClose';

const PRICING_EXPORT_UNAVAILABLE_MESSAGE = 'Pricing export is not available yet.';
const Action = ({ icon: Icon, label, tone='muted', onClick, unavailable=false, reason }) => {
  const reasonId = React.useId();
  return <TapCard aria-label={label} aria-disabled={unavailable} disabled={unavailable} aria-describedby={reason ? reasonId : undefined}
    data-state={unavailable ? 'unavailable' : 'available'} onClick={onClick}
    className="w-full min-h-[52px] flex items-center gap-3 px-2 py-2.5 text-left rounded-inner transition-colors enabled:hover:bg-foreground/[0.05] disabled:opacity-45">
    <span className={`h-9 w-9 rounded-icon shrink-0 flex items-center justify-center ${ROW_IDENTITY_TONES[tone]}`}><Icon size={18} aria-hidden="true"/></span>
    <span className="min-w-0 flex-1 text-sm font-medium text-foreground">{label}{reason&&<span id={reasonId} className="block text-xs font-normal text-muted-foreground">{reason}</span>}</span>
    {!unavailable&&<ChevronRight size={16} className="shrink-0 text-muted-foreground/60" aria-hidden="true"/>}
  </TapCard>;
};

export const PricingContextPanel = ({ pricingContext = null }) => {
  const ref=React.useRef(null);
  const rows=pricingContext?.recentPricing || [];
  const summary=pricingContext?.summary || {};
  const loading=pricingContext?.loading ?? !pricingContext;
  const focused=pricingContext?.focusedPrice;
  const open=event=>afterPanelClose(ref.current?.closest('[role="dialog"]'),()=>window.dispatchEvent(new CustomEvent(event)));
  const actions=[
    pricingContext?.canCreate===true&&{label:'Add price',icon:Plus,tone:'success',onClick:()=>open('openPricingModal')},
    {label:'Stats',icon:BarChart3,onClick:()=>open('openPricingAnalytics'),unavailable:!pricingContext},
    {label:'Filters',icon:Filter,onClick:()=>open('openPricingFilters'),unavailable:!pricingContext},
    {label:'Export',icon:Download,unavailable:true,reason:PRICING_EXPORT_UNAVAILABLE_MESSAGE},
  ].filter(Boolean);
  const rateRow=item=>{
    const rate=getPricingRateIdentity(item);
    const Icon=rate.icon;
    const source=getPricingSourceIdentity(item);
    const SourceIcon=source.icon;
    return <div className="flex min-h-[52px] items-center gap-3 px-2 py-2.5">
      <span className="relative shrink-0"><span className={`flex h-9 w-9 items-center justify-center rounded-pill identity-orb ${ROW_IDENTITY_TONES[rate.tone]}`}><Icon size={18} aria-hidden="true"/></span>{source.id==='facility'&&<span className="absolute -bottom-1 -right-1 bg-background rounded-icon p-0.5" aria-label={source.label}><SourceIcon size={11}/></span>}</span>
      <span className="min-w-0 flex-1 text-sm font-medium text-foreground truncate">{getPricingRuleName(item)}</span>
      <RowTrailingValue primary>{formatPricingAmount(item)}</RowTrailingValue>
    </div>;
  };
  return <div ref={ref} className="space-y-5 px-1" data-pricing-quick-actions>
    {pricingContext?.error&&<p role="alert" className="px-1 text-sm text-muted-foreground">{pricingContext.error}</p>}
    <GroupPanel label="Pricing actions" frosted={false} surface="canvas">
      {actions.map((action,index)=><React.Fragment key={action.label}><Action {...action}/></React.Fragment>)}
    </GroupPanel>
    {focused&&<GroupPanel label="Current rule" frosted={false}>{rateRow(focused)}</GroupPanel>}
    <GroupPanel label="Recent rules" count={loading?undefined:summary.totalCount??pricingContext?.totalCount} frosted={false}>
      {rows.map((item)=><React.Fragment key={`${item.family||item._pricingType}-${item.id}`}>{rateRow(item)}</React.Fragment>)}
      {rows.length===0&&<p className="px-2 py-4 text-sm text-muted-foreground">{loading?'Loading pricing rules.':'No pricing rules in the current view.'}</p>}
    </GroupPanel>
  </div>;
};
