// Deliberately local-only. Never use this build for a deployed environment.
// The demo server emulates hospital photo/location and transactional cash RPCs;
// production feature switches remain independently gated by deployment.
const { spawnSync } = require('node:child_process');
const syntheticPreviewEnv = (env = process.env) => {
  if (!env.BUILD_PATH) throw new Error('Specify a separate BUILD_PATH for the synthetic preview.');
  return {
    ...env,
    REACT_APP_SUPABASE_URL: 'http://127.0.0.1:4568',
    REACT_APP_SUPABASE_ANON_KEY: 'demo',
    REACT_APP_IVISIT_SYNTHETIC_DEMO: 'true',
    REACT_APP_HOSPITAL_PHOTO_WRITE_ENABLED: 'true',
    REACT_APP_HOSPITAL_LOCATION_WRITE_ENABLED: 'true',
    REACT_APP_CASH_FULFILLMENT_ENABLED: 'true',
    GENERATE_SOURCEMAP: 'false',
    CI: 'false',
  };
};
if (require.main === module) {
  const check = spawnSync(process.execPath, ['--test','scripts/build-synthetic-preview.test.cjs'], {stdio:'inherit'});
  if (check.status !== 0) process.exit(check.status ?? 1);
  const status = spawnSync('npm', ['run','build'], {stdio:'inherit',env:syntheticPreviewEnv()});
  process.exit(status.status ?? 1);
}
module.exports = {syntheticPreviewEnv};
