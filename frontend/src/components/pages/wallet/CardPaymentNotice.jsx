import React from 'react';
import {useAuth} from '../../../contexts/AuthContext';
import {demoPreviewEnabled} from '../../../lib/supabase';
import {useMissingConnect} from './useMissingConnect';

export function CardPaymentNotice() {
  const {user, profile, isIsolatedDemo} = useAuth();
  const missing = useMissingConnect(!demoPreviewEnabled && !isIsolatedDemo, user?.id, profile);
  return missing ? <p className="px-3 py-2 text-sm">To accept card payments, contact iVisit support about Stripe Connect setup.</p> : null;
}
