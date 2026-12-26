import React,{useState} from 'react';
import {Clock} from 'lucide-react';
import {CopilotActionButton,createPricingStatisticsRequest} from '../../../features/copilot';
import {MobileDetailSheet} from '../MobileDetailSheet';
import {MobileKPIStrip} from '../MobileKPIStrip';
import {WorkflowSheetHeader} from '../canon/WorkflowSheetNavigation';
import {GroupPanel,MetricRow} from '../canon/GroupedList';
import {getMobilePricingKpis} from './mobilePricingModel';
import {PRICING_KPI_DEFINITIONS} from '../../pages/pricing/pricingPageModel';
const identity=id=>{const {icon,tone}=PRICING_KPI_DEFINITIONS.find(option=>option.id===id);return {icon,tone};};
const valid=n=>n!==null&&n!==undefined&&n!==''&&Number.isSafeInteger(Number(n))&&Number(n)>=0?Number(n):null;
const sum=(a,b)=>a===null||b===null?null:a+b;
export const getPricingStats=(summary,facet,loadingOrError=false)=>{
 const available=!loadingOrError&&summary?.exactCounts===true;
 const get=(family,key)=>available?valid(summary?.facetBreakdown?.[family]?.[key]):null;
 const family=facet==='services'?'service':facet==='rooms'?'room':null;
 const scope=facet==='global'?'globalFallbackCount':facet==='override'?'facilityPriceCount':null;
 const metric=key=>family?get(family,key):sum(get('service',key),get('room',key));
 return {counts:Object.fromEntries(['all','services','rooms','global','override'].map(id=>[id,available?valid(summary?.facetCounts?.[id]):null])),familyRows:family?[]:[{label:'Care services',value:get('service',scope||'totalCount'),...identity('services')},{label:'Room rates',value:get('room',scope||'totalCount'),...identity('rooms')}],scopeRows:scope?[]:[{label:'Platform fallback',value:metric('globalFallbackCount'),...identity('global')},{label:'Facility price',value:metric('facilityPriceCount'),...identity('override')}],recent:scope?null:metric('recentCount'),showRecent:!scope,unavailable:!available||!summary?.facetBreakdown};
};
export const PricingStatisticsSheet=({open,onClose,summary,loading,error})=>{
 const [facet,setFacet]=useState('all'); if(!open)return null;
 const data=getPricingStats(summary,facet,loading||error);
 const group=(label,rows)=>rows.length>0&&<GroupPanel label={label} count={null} family="metric">{rows.map(row=><React.Fragment key={row.label}><MetricRow {...row}/></React.Fragment>)}</GroupPanel>;
 return <MobileDetailSheet isOpen onClose={onClose} title="Pricing statistics" workflowActive onWorkflowClose={onClose} workflow={<><WorkflowSheetHeader title="Pricing statistics"/><div data-pricing-statistics className="space-y-4 pb-5"><MobileKPIStrip kpis={getMobilePricingKpis(data.counts)} activeKpi={facet} onKpiClick={setFacet} animateOnMount={false} dataAttr="data-pricing-stat-filter"/><div className="px-2 pt-1"><p className="text-xs font-medium text-muted-foreground">Matching price rules</p><p className="mt-1 text-4xl font-semibold tracking-tight tabular-nums text-foreground" data-pricing-stats-total>{data.counts[facet]??'—'}</p>{data.unavailable&&<p role="status" className="mt-1 text-xs text-muted-foreground">{loading?'Updating statistics…':'Statistics unavailable. Refresh Pricing to try again.'}</p>}</div><CopilotActionButton label="Explain these numbers" request={createPricingStatisticsRequest({data,facet,facetLabel:PRICING_KPI_DEFINITIONS.find(item=>item.id===facet)?.label})} onBeforeOpen={onClose}/>{group('Services',data.familyRows)}{group('Price source',data.scopeRows)}{data.showRecent&&group('Activity',[{label:'Updated recently',value:data.recent,icon:Clock,tone:'muted'}])}</div></>}/>;
};
