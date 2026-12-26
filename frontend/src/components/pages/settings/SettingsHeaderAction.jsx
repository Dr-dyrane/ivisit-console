import React from 'react';
import { UserCog } from 'lucide-react';

import { Button } from '../../ui/button';

export const SettingsHeaderAction = ({ isProfileModalOpen, onOpenProfile }) => (
  <Button variant="navbar"
    type="button"
    onClick={onOpenProfile}
    aria-haspopup="dialog"
    aria-expanded={isProfileModalOpen}
    data-state={isProfileModalOpen ? 'open' : 'idle'}
    className={` ${isProfileModalOpen ? 'scale-95' : ''}`}
  >
    <UserCog className="mr-2 h-4 w-4" />
    Edit profile
  </Button>
);
