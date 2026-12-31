// Supabase handles the session. Only show a fixed recovery message, never
// provider-supplied text, credentials, or a return destination from the URL.
export function oauthReturnMessage(location) {
  const error = new URLSearchParams(location?.hash?.slice(1)).get('error')
    || new URLSearchParams(location?.search).get('error');
  if (!error) return '';
  return error === 'access_denied'
    ? 'Sign-in canceled. Try again or use your work email.'
    : 'Sign-in didn’t finish. Try again or use your work email.';
}
