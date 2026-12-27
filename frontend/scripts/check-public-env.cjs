// CRA exposes every REACT_APP_ variable to its client bundle, even unused ones.
function assertSafePublicEnv(env = process.env) {
  const forbidden = Object.entries(env).filter(([name, value]) =>
    /^REACT_APP_/i.test(name) &&
    (/SERVICE_ROLE|BREVO_API_KEY|SECRET_KEY|PRIVATE_KEY/i.test(name) ||
      /^sb_secret_/.test(value || ''))
  ).map(([name]) => name);
  if (forbidden.length) {
    throw new Error('Private configuration cannot be exposed to the frontend: ' + forbidden.join(', '));
  }
}
module.exports = { assertSafePublicEnv };
