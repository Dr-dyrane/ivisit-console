import React from 'react';
import {Calendar,CalendarClock,CheckCircle,Clock,LayoutGrid,PlayCircle,XCircle} from 'lucide-react';
import {MobileDetailSheet} from '../../mobile/MobileDetailSheet';
import {WorkflowSheetHeader} from '../../mobile/canon/WorkflowSheetNavigation';
import {GroupPanel,MetricRow} from '../../mobile/canon/GroupedList';
import {CopilotActionButton} from '../../../features/copilot';
import {createVisitStatisticsRequest} from './visitCopilot';

const rows=[
 ['Scheduled','scheduled',CalendarClock,'primary'],['Active','inProgress',PlayCircle,'warning'],
 ['Completed','completed',CheckCircle,'success'],['Cancelled','cancelled',XCircle,'muted'],
 ['Today','today',Calendar,'primary']
];
const exact=(value)=>value!==null&&value!==undefined&&Number.isSafeInteger(Number(value))&&Number(value)>=0?Number(value):null;
export function VisitStatisticsSheet({open,onClose,stats,viewMode,loading,error}){
 if(!open)return null;
 const unavailable=!!(loading||error||!stats);
 const number=key=>unavailable?null:exact(stats[key]);
 return <MobileDetailSheet isOpen onClose={onClose} title="Visit statistics" workflowActive onWorkflowClose={onClose}
 workflow={<><WorkflowSheetHeader title="Visit statistics"/><div className="space-y-4 pb-5" data-visit-statistics>
 <div className="px-2"><p className="text-xs text-muted-foreground">{viewMode==='scheduled'?'Appointments':'Visit history'} · matching records</p><p className="text-4xl font-semibold tabular-nums">{number('total')??'—'}</p>{unavailable&&<p role="status" className="text-xs text-muted-foreground">{loading?'Updating statistics…':'Statistics unavailable. Refresh to retry.'}</p>}</div>
 <CopilotActionButton label="Explain these numbers" request={createVisitStatisticsRequest({stats,viewMode,unavailable})} onBeforeOpen={onClose}/>
 <GroupPanel label="Lifecycle" count={null} family="metric" frosted={false}>{rows.map(([label,key,icon,tone])=><MetricRow key={key} label={key==='cancelled'&&viewMode==='scheduled'?'Cancelled or missed':label} value={number(key)} icon={icon} tone={tone}/>)}{viewMode==='scheduled'&&<MetricRow label="No-show (included above)" value={number('noShow')} icon={Clock} tone="muted"/>}</GroupPanel>
 </div></>}/>;
}
