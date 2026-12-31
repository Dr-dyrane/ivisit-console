import React from 'react';
import { ActionTooltip } from '../../ui/ActionTooltip';
import { motion } from 'framer-motion';
import { AlertCircle, ArrowLeft, Loader2 } from 'lucide-react';

export const FieldError = ({ message }) => message ? (
  <motion.p
    initial={{ opacity: 0, y: -4 }}
    animate={{ opacity: 1, y: 0 }}
    role="alert"
    className="mt-2 flex items-center gap-2 px-1 text-xs font-medium text-destructive"
  >
    <AlertCircle className="h-3.5 w-3.5" aria-hidden="true" />
    {message}
  </motion.p>
) : null;

export const PrimaryButton = ({ loading, children, disabled = false }) => (
  <button
    type="submit"
    disabled={loading || disabled}
    aria-busy={loading}
    data-state={loading ? "pending" : disabled ? "unavailable" : "ready"}
    className="flex h-12 w-full items-center justify-center gap-2 rounded-button bg-foreground px-5 text-sm font-semibold text-background workflow-primary-falloff transition-[background,transform] hover:bg-foreground/90 active:scale-[0.99] disabled:cursor-not-allowed disabled:opacity-55"
  >
    {loading ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" /> : children}
  </button>
);

// Same reachable Back + primary action, shared by sign-in and sign-up.
export const EntryActionRail = ({onBack, backDisabled = false, backLabel = 'Back', children}) => (
  <div className="onboarding-action-rail entry-account-action-rail">
    {onBack && <ActionTooltip label={backLabel}><button type="button" onClick={onBack} disabled={backDisabled} aria-label={backLabel} className="entry-setup-control onboarding-back disabled:opacity-30">
      <ArrowLeft className="h-5 w-5" aria-hidden="true" />
    </button></ActionTooltip>}
    {children}
  </div>
);
