import React from 'react';
import { Avatar, AvatarFallback, AvatarImage } from '../ui/avatar';
import { getAvatarUrl } from '../../lib/avatarUtils';

// One identity material for both the header trigger and account card.
export const AccountOrb = ({ profile, user }) => {
    const avatarInitial = (profile?.full_name || profile?.username || user?.email || 'User').trim().charAt(0).toUpperCase() || 'U';
    const hasAvatar = profile?.avatar_url || profile?.image_uri || user?.avatar_url || (!user && profile?.user?.avatar_url);
    const avatarUrl = hasAvatar ? getAvatarUrl(profile, user) : null;
    return <span data-account-orb className="header-account-orb relative flex h-11 w-11 items-center justify-center rounded-pill shrink-0" aria-hidden="true">
        <Avatar className="header-account-orb-face h-full w-full rounded-pill">
            {avatarUrl && <AvatarImage src={avatarUrl} alt="" className="header-account-orb-image object-cover" />}
            <AvatarFallback className="header-account-orb-initial bg-transparent rounded-pill">{avatarInitial}</AvatarFallback>
        </Avatar>
    </span>;
};
