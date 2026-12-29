import React from 'react';
import { Check, X, Users } from 'lucide-react';
import { MobileListRow, ROW_IDENTITY_TONES } from '../canon/GroupedList';
import { formatRelativeTime } from '../../../utils/activityUtils';
import { getRoleMeta, getUserInitials, formatLastSignIn, getUserRowContext, staffRecordFreshness } from '../../pages/users/usersPageModel';
export function MobileUserRow({user,onOpen,dataAttr='data-mobile-user-row',preferLastSignIn=false,groupFactor,groupKey,...selection}) {
  const name=user.full_name||user.username||'Unnamed user';
  const role=user.role==='provider'&&user.provider_type?String(user.provider_type).replace(/_/g,' ').replace(/^./,c=>c.toUpperCase()):getRoleMeta(user.role).label;
  const verified=user.bvn_verified===true;
  const tone=verified?ROW_IDENTITY_TONES.success:ROW_IDENTITY_TONES.muted;
  const signIn=preferLastSignIn&&formatLastSignIn(user.last_sign_in_at);
  const timestamp=signIn||(user.created_at?formatRelativeTime(user.created_at):null);
  return <MobileListRow item={user} dataAttr={dataAttr} onOpen={onOpen} ariaLabel={`${name}, ${role}`} icon={Users} avatarUrl={user.avatar_url||user.image_uri||undefined} avatarInitials={getUserInitials(name)} title={name} meta={[getUserRowContext(user,groupFactor,groupKey),staffRecordFreshness(user.updated_at)].filter(Boolean).join(" · ")} compactTrailing showStatusRail={false} orbMarker={{status:verified?'verified':'unverified',label:verified?'Verified':'Unverified',className:tone,icon:verified?<Check size={11}/>:<X size={11}/>}} trailing={timestamp?<span title={signIn?'Last sign-in':'Joined'} className="text-xs font-normal text-muted-foreground">{timestamp}</span>:null} {...selection}/>;
}
