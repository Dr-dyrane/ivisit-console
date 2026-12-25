import React from 'react';
import { Avatar, AvatarFallback, AvatarImage } from '../ui/avatar';
import { getAvatarUrl } from '../../lib/avatarUtils';

// One identity material for both the header trigger and account card.
export const AccountOrb = ({ profile, user }) => {
    const avatarInitial = (profile?.full_name || profile?.username || user?.email || 'User').trim().charAt(0).toUpperCase() || 'U';
    const hasAvatar = profile?.avatar_url || profile?.image_uri || user?.avatar_url || (!user && profile?.user?.avatar_url);
    const avatarUrl = hasAvatar ? getAvatarUrl(profile, user) : null;
    return <Avatar data-account-orb className="header-account-orb relative flex h-11 w-11 items-center justify-center rounded-pill shrink-0 text-[15px]" aria-hidden="true">
            {avatarUrl && <AvatarImage src={avatarUrl} alt="" className="header-account-orb-image object-cover" />}
            <AvatarFallback className="header-account-orb-initial bg-transparent rounded-pill">{avatarInitial}</AvatarFallback>
    </Avatar>;
};
