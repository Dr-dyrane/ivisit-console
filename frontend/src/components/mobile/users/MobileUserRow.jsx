import React from 'react';
import { Check, X, Users } from 'lucide-react';
import { MobileListRow, RowTrailingValue, ROW_IDENTITY_TONES } from '../canon/GroupedList';
import { UserIdentityFallback } from '../../pages/users/UserIdentityFallback';
import { formatRelativeTime } from '../../../utils/activityUtils';
import { getRoleMeta, getUserInitials, formatLastSignIn, getUserRowContext, formatJoinedDate } from '../../pages/users/usersPageModel';
export function MobileUserRow({user,onOpen,dataAttr='data-mobile-user-row',preferLastSignIn=false,groupFactor,groupKey,...selection}) {
  const name=user.full_name||user.username||'Unnamed user';
  const role=user.role==='provider'&&user.provider_type?String(user.provider_type).replace(/_/g,' ').replace(/^./,c=>c.toUpperCase()):getRoleMeta(user.role).label;
  const verified=user.bvn_verified===true;
  const photo=user.avatar_url||user.image_uri||undefined;
  const initials=getUserInitials(name);
  const tone=verified?ROW_IDENTITY_TONES.success:ROW_IDENTITY_TONES.muted;
  const signIn=preferLastSignIn&&formatLastSignIn(user.last_sign_in_at);
  const known = value => value != null && value !== '' && Number.isFinite(new Date(value).getTime());
  const updated = known(user.updated_at);
  const joined = known(user.created_at);
  const timestamp = signIn || (updated ? formatRelativeTime(user.updated_at) : joined ? formatRelativeTime(user.created_at) : null);
  const dateLabel = signIn ? 'Last sign-in' : updated ? 'Updated' : 'Joined';
  const context = getUserRowContext(user,groupFactor,groupKey);
  const dateEvidence = [
    signIn && 'Last sign-in '+formatJoinedDate(user.last_sign_in_at),
    updated && 'Updated '+formatJoinedDate(user.updated_at),
    joined && 'Joined '+formatJoinedDate(user.created_at),
  ].filter(Boolean);
  return <MobileListRow item={user} dataAttr={dataAttr} onOpen={onOpen} ariaLabel={[name,role,user.organization_name?.trim?.(),verified?'Verified':'Unverified',...dateEvidence].filter(Boolean).join(', ')} icon={Users} avatarUrl={photo} avatarInitials={photo?initials:undefined} spatialIdentity={!photo} iconNode={!photo?<UserIdentityFallback user={user} initials={initials}/>:undefined} title={name} meta={context} compactTrailing showStatusRail={false} orbMarker={{status:verified?'verified':'unverified',label:verified?'Verified':'Unverified',className:tone,icon:verified?<Check size={11}/>:<X size={11}/>}} trailing={timestamp?<RowTrailingValue>{dateLabel} {timestamp}</RowTrailingValue>:null} {...selection}/>;
}
