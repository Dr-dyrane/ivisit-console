import React from 'react';
import { AlertCircle, Loader2 } from 'lucide-react';

export const FieldError = ({ message }) => message ? (
  <p
    role="alert"
    className="mt-2 flex items-center gap-2 px-1 text-xs font-medium text-destructive"
  >
    <AlertCircle className="h-3.5 w-3.5" aria-hidden="true" />
    {message}
  </p>
) : null;

export const PrimaryButton = ({ loading, children, disabled = false }) => (
  <button
    type="submit"
    disabled={loading || disabled}
    aria-busy={loading}
    data-state={loading ? "pending" : disabled ? "unavailable" : "ready"}
    className="flex h-12 w-full items-center justify-center gap-2 rounded-button bg-foreground px-5 text-sm font-medium text-background workflow-primary-falloff transition-colors hover:bg-foreground/90 disabled:cursor-not-allowed disabled:opacity-55"
  >
    {loading ? <><Loader2 className="h-4 w-4 animate-spin motion-reduce:animate-none" aria-hidden="true" /> Working…</> : children}
  </button>
);
