import React from 'react';
import { HealthNewsModal } from '../../modals/HealthNewsModal';

// Mobile and the desktop detail handoff share the exact read-only workflow.
export const MobileHealthNewsDetailSheet = ({ article, onClose, relatedEntries = [] }) =>
  article ? <HealthNewsModal isOpen onClose={onClose} news={article} relatedEntries={relatedEntries}/> : null;
