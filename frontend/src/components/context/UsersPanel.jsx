import React, { useRef } from 'react';
import { BarChart3, ChevronRight, Filter, UserPlus, Check, X, Users } from 'lucide-react';
import { GroupPanel, MobileListRow, ROW_IDENTITY_TONES } from '../mobile/canon/GroupedList';
import { TapCard } from '../mobile/canon/Tap';
import { afterPanelClose } from './afterQuickActionsClose';
import { getRoleMeta, getUserInitials, formatLastSignIn } from '../pages/users/usersPageModel';
import { formatRelativeTime } from '../../utils/activityUtils';

export const UsersPanel = ({ usersContext }) => {
  const panelRef=useRef(null), context=usersContext||{};
  const recent=Array.isArray(context.recent)&&!context.loading?context.recent.filter(user=>user?.id).slice(0,4):[];
  const handoff=action=>afterPanelClose(panelRef.current?.closest('[role="dialog"]'),action);
  const dispatch=name=>handoff(()=>window.dispatchEvent(new CustomEvent(name)));
  const actions=[context.canManage===true&&{label:'Invite user',icon:UserPlus,tone:'invitation',action:()=>dispatch('openInviteUserModal')},{label:'Stats',icon:BarChart3,disabled:!context.stats,action:()=>dispatch('openUserAnalytics')},{label:'Filters',icon:Filter,disabled:!usersContext,action:()=>dispatch('openFilters')}].filter(Boolean);
  return <div ref={panelRef} className="space-y-5 px-1" data-users-quick-actions>
    <GroupPanel label="User actions" frosted={false}>{actions.map(({label,icon:Icon,tone='muted',disabled,action})=><TapCard key={label} aria-label={label} disabled={disabled} onClick={action} className="w-full min-h-[52px] flex items-center gap-3 px-2 py-2.5 text-left rounded-inner transition-colors enabled:hover:bg-foreground/[0.05] disabled:opacity-45"><span className={`h-9 w-9 rounded-icon shrink-0 flex items-center justify-center ${ROW_IDENTITY_TONES[tone]}`}><Icon size={18}/></span><span className="min-w-0 flex-1 text-sm font-medium text-foreground">{label}</span><ChevronRight size={16} className="shrink-0 text-muted-foreground/60"/></TapCard>)}</GroupPanel>
    {context.statsError&&<p role="status" className="px-1 text-xs text-muted-foreground">User totals could not refresh. Retry from the list.</p>}
    <GroupPanel label="Users" count={!context.loading&&Number.isFinite(context.count)?context.count:undefined} frosted={false}>{recent.map(user=><MobileListRow key={user.id} item={user} dataAttr="data-users-panel-row" title={user.full_name||user.username||'Unnamed user'} icon={Users} avatarUrl={(user.avatar_url||user.image_uri||undefined)} avatarInitials={getUserInitials(user.full_name||user.username)} meta={[getRoleMeta(user.role).label,user.organization_name].filter(Boolean).join(' · ')} compactTrailing showStatusRail={false} orbMarker={{status:user.bvn_verified?'verified':'unverified',label:user.bvn_verified?'Verified':'Unverified',className:user.bvn_verified?ROW_IDENTITY_TONES.success:ROW_IDENTITY_TONES.muted,icon:user.bvn_verified?<Check size={11}/>:<X size={11}/>}} trailing={formatLastSignIn(user.last_sign_in_at)?<span className="text-xs font-normal text-muted-foreground" title="Last sign-in">{formatLastSignIn(user.last_sign_in_at)}</span>:user.created_at?<span className="text-xs font-normal text-muted-foreground" title="Joined">{formatRelativeTime(user.created_at)}</span>:null} onOpen={()=>handoff(()=>window.dispatchEvent(new CustomEvent('openUserRecord',{detail:{id:user.id}})))}/>)}{!recent.length&&<p className="px-2 py-3 text-xs text-muted-foreground">{context.loading?'Loading users…':'No users to show'}</p>}</GroupPanel>
  </div>;
};
