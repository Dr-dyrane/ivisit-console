import React, { useRef } from 'react';
import { BarChart3, ChevronRight, Filter, UserPlus, Sparkles, Mail, Users } from 'lucide-react';
import { GroupPanel, ROW_IDENTITY_TONES } from '../mobile/canon/GroupedList';
import { TapCard } from '../mobile/canon/Tap';
import { afterPanelClose } from './afterQuickActionsClose';
import { MobileUserRow } from '../mobile/users/MobileUserRow';
import { useConsoleCopilot } from '../../features/copilot';
import { createUsersStatisticsRequest } from '../../features/copilot/usersEvidence';

export const UsersPanel = ({ usersContext }) => {
  const panelRef=useRef(null), context=usersContext||{};
  const copilot=useConsoleCopilot();
  const recent=Array.isArray(context.recent)&&!context.loading?context.recent.filter(user=>user?.id).slice(0,4):[];
  const handoff=action=>afterPanelClose(panelRef.current?.closest('[role="dialog"]'),action);
  const dispatch=name=>handoff(()=>window.dispatchEvent(new CustomEvent(name)));
  const pending = context.canManage === true && context.canAddPending === true;
  const actions=[
    pending && {label:'Add user',icon:UserPlus,tone:'primary',action:()=>dispatch('openPendingPerson')},
    context.canManage===true&&{label:'Invite user',icon:pending?Mail:UserPlus,tone:'invitation',action:()=>dispatch('openInviteUserModal')},
    pending && {label:'Pending people',icon:Users,tone:'muted',action:()=>dispatch('openPendingPeople')},
    {label:'Stats',icon:BarChart3,disabled:!context.stats,action:()=>dispatch('openUserAnalytics')},{label:'Filters',icon:Filter,disabled:!usersContext,action:()=>dispatch('openFilters')},copilot.available&&context.stats&&{label:'Explain users',icon:Sparkles,action:()=>handoff(()=>copilot.openCopilot(createUsersStatisticsRequest({stats:context.stats})))}].filter(Boolean);
  return <div ref={panelRef} className="space-y-5 px-1" data-users-quick-actions>
    <GroupPanel label="User actions" frosted={false} surface="canvas">{actions.map(({label,icon:Icon,tone='muted',disabled,action})=><TapCard key={label} aria-label={label} disabled={disabled} onClick={action} className="w-full min-h-[52px] flex items-center gap-3 px-2 py-2.5 text-left rounded-inner transition-colors enabled:hover:bg-foreground/[0.05] disabled:opacity-45"><span className={`h-9 w-9 rounded-icon shrink-0 flex items-center justify-center ${ROW_IDENTITY_TONES[tone]}`}><Icon size={18}/></span><span className="min-w-0 flex-1 text-sm font-medium text-foreground">{label}</span><ChevronRight size={16} className="shrink-0 text-muted-foreground/60"/></TapCard>)}</GroupPanel>
    {context.statsError&&<p role="status" className="px-1 text-xs text-muted-foreground">User totals could not refresh. Retry from the list.</p>}
    <GroupPanel label="Users" count={!context.loading&&Number.isFinite(context.count)?context.count:undefined} frosted={false}>{recent.map(user=><MobileUserRow key={user.id} user={user} preferLastSignIn dataAttr="data-users-panel-row" onOpen={()=>handoff(()=>window.dispatchEvent(new CustomEvent('openUserRecord',{detail:{id:user.id}}))) }/>)}{!recent.length&&<p className="px-2 py-3 text-xs text-muted-foreground">{context.loading?'Loading users…':'No users to show'}</p>}</GroupPanel>
  </div>;
};
