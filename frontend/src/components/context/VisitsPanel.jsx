import React from 'react';
import {BarChart3,Calendar,CalendarClock,Filter,ChevronRight} from 'lucide-react';
import {useNavigate} from 'react-router-dom';
import {GroupPanel,OverviewGroup,ROW_IDENTITY_TONES} from '../mobile/canon/GroupedList';
import {TapCard} from '../mobile/canon/Tap';
import {MobileVisitRow} from '../mobile/visits/MobileVisitRows';
import {afterPanelClose} from './afterQuickActionsClose';
const Action=({icon:Icon,label,onClick,tone='muted'})=><TapCard onClick={onClick} aria-label={label} className="w-full min-h-[52px] flex items-center gap-3 px-2 py-2.5 text-left rounded-inner hover:bg-foreground/[0.05]"><span className={'h-9 w-9 rounded-icon shrink-0 flex items-center justify-center '+ROW_IDENTITY_TONES[tone]}><Icon size={18}/></span><span className="text-sm font-medium text-foreground flex-1">{label}</span><ChevronRight data-row-chevron size={16} className="shrink-0 text-muted-foreground/60" aria-hidden="true"/></TapCard>;
export const VisitsPanel = ({ visitContext }) => {
 const ref=React.useRef(null);
 const navigate=useNavigate();
 const context=visitContext||{};
 const recent=Array.isArray(context.recent)?context.recent:[];
 const dispatch=name=>afterPanelClose(ref.current?.closest('[role="dialog"]'),()=>window.dispatchEvent(new CustomEvent(name)));
 const open=visit=>afterPanelClose(ref.current?.closest('[role="dialog"]'),()=>navigate('/visits?id='+encodeURIComponent(visit.id)+(visit.sourceKind==='scheduled_visit'?'&source=scheduled':'')));
 return <div ref={ref} className="space-y-5 px-1" data-visit-quick-actions>
 <GroupPanel label={context.viewMode==='scheduled'?'Appointment actions':'Visit actions'} frosted={false} surface="canvas" count={null}>
 <Action icon={BarChart3} label="Statistics" onClick={()=>dispatch('openVisitAnalytics')}/>
 <Action icon={Filter} label="Filters" onClick={()=>dispatch('openFilters')}/>
 {context.canManageFocused&&<Action icon={CalendarClock} label="Manage selected appointment" tone="primary" onClick={()=>dispatch('manageFocusedScheduledVisit')}/>}
 </GroupPanel>
 {context.errorMessage&&<p className="px-1 text-sm text-muted-foreground" role="alert">{context.errorMessage}</p>}
 {recent.length?<OverviewGroup label="Recent visits" count={recent.length} items={recent} render={visit=><MobileVisitRow visit={visit} onOpen={open}/>}/>:<GroupPanel label="Recent visits" frosted={false} count={null}><p className="flex items-center gap-2 px-2 py-4 text-sm text-muted-foreground"><Calendar size={18}/>{context.loading?'Loading visits.':'No visits in this view.'}</p></GroupPanel>}
 </div>;
};
