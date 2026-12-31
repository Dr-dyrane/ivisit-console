import React from 'react';
import { Ambulance, BarChart3, ChevronRight, Filter, Plus, FileCheck } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { GroupPanel, OverviewGroup, ROW_IDENTITY_TONES } from '../mobile/canon/GroupedList';
import { TapCard } from '../mobile/canon/Tap';
import { MobileAmbulanceRow } from '../mobile/ambulances/MobileAmbulanceRow';
import { afterPanelClose } from './afterQuickActionsClose';

const Action = ({icon:Icon,label,tone='muted',onClick,disabled=false}) => (
  <TapCard aria-label={label} disabled={disabled} onClick={onClick}
    className="w-full min-h-[52px] flex items-center gap-3 px-2 py-2.5 text-left rounded-inner transition-colors enabled:hover:bg-foreground/[0.05] disabled:opacity-45">
    <span className={`h-9 w-9 rounded-icon shrink-0 flex items-center justify-center ${ROW_IDENTITY_TONES[tone]}`}><Icon size={18} aria-hidden="true"/></span>
    <span className="min-w-0 flex-1 text-sm font-medium text-foreground">{label}</span>
    <ChevronRight size={16} className="shrink-0 text-muted-foreground/60" aria-hidden="true"/>
  </TapCard>
);

export const AmbulancesPanel = ({ambulanceContext}) => {
  const ref=React.useRef(null);
  const navigate=useNavigate();
  const context=ambulanceContext||{};
  const recent=context.recent||[];
  const loading=!ambulanceContext||context.loading;
  const handoff=action=>afterPanelClose(ref.current?.closest('[role="dialog"]'),action);
  const dispatchPanelEvent=eventName=>handoff(()=>window.dispatchEvent(new CustomEvent(eventName)));
  const openRecord=unit=>handoff(()=>window.dispatchEvent(new CustomEvent('openVisibleFleetRecord',{detail:{id:unit.id}})));
  const actions=[
    context.canEdit===true&&{label:'Add unit',icon:Plus,tone:'success',onClick:()=>dispatchPanelEvent('openAmbulanceModal')},
    context.canEdit===true&&{label:'Driver approvals',icon:FileCheck,tone:'primary',onClick:()=>handoff(()=>navigate('/verification?queue=providers&type=driver'))},
    {label:'Stats',icon:BarChart3,onClick:()=>dispatchPanelEvent('openAnalyticsModal'),disabled:!ambulanceContext},
    {label:'Filters',icon:Filter,onClick:()=>dispatchPanelEvent('openFilters'),disabled:!ambulanceContext}
  ].filter(Boolean);
  return <div ref={ref} className="space-y-5 px-1" data-fleet-quick-actions>
    <GroupPanel label="Fleet actions" frosted={false} surface="canvas">{actions.map(action=><Action key={action.label} {...action}/>)}</GroupPanel>
    {context.error&&<p role="alert" className="px-1 text-sm text-muted-foreground">{context.error}</p>}
    {recent.length>0?<OverviewGroup label="Recent units" count={recent.length} items={recent}
      render={unit=><MobileAmbulanceRow ambulance={unit} onOpen={openRecord} selectedIdSet={new Set()}/>}/>
      :<GroupPanel label="Recent units" frosted={false}><p className="flex items-center gap-2 px-2 py-4 text-sm text-muted-foreground"><Ambulance size={18}/>{loading?'Loading fleet.':'No units in the current view.'}</p></GroupPanel>}
  </div>;
};
