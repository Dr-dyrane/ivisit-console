import { demoPreviewEnabled, supabase } from '../lib/supabase';

// Enable only after the App-owned Auth contract is verified in the target environment.
export const consoleUserCreationEnabled =
  process.env.REACT_APP_CONSOLE_CREATE_USER === 'true' && !demoPreviewEnabled;

export async function createPendingConsoleUser(body) {
  if (!consoleUserCreationEnabled) throw new Error('Account creation is unavailable.');
  const { data, error } = await supabase.functions.invoke('create-console-user', { body });
  if (error || data?.status !== 'pending_verification' || data?.accessGranted !== false || data?.invitationSent !== false) {
    throw new Error('Account creation was not confirmed. Review before retrying.');
  }
}

export async function requestConsoleVerification(email) {
  if (!consoleUserCreationEnabled) throw new Error('Verification is unavailable.');
  // Same response for known and unknown emails; this flow must never self-register.
  const { error } = await supabase.auth.signInWithOtp({
    email,
    options: { shouldCreateUser: false, emailRedirectTo: new URL('/login', window.location.origin).href },
  });
  if (error && (!error.status || error.status >= 500 || error.status === 429)) {
    throw new Error('We could not process the request. Try again later.');
  }
}

export async function activatePendingConsoleUser(sessionUser, profile) {
  if (sessionUser?.app_metadata?.console_pending_activation?.kind !== 'console_create_v1') return false;
  if (profile?.role !== 'patient' || profile?.source_organization_id || profile?.organization_id || profile?.staff_departed_at) return false;
  if (!consoleUserCreationEnabled) throw new Error('Console activation unavailable.');
  const { data, error } = await supabase.rpc('activate_created_console_user');
  if (error || data?.success !== true || data?.profileId !== sessionUser.id) {
    throw new Error('Console activation could not be confirmed.');
  }
  return true;
}
