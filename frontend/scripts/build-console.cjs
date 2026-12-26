const { execFileSync, spawnSync } = require('node:child_process');

const { version } = require('../src/constants/consoleRelease.json');
const resolveBuildVersion = () => process.env.REACT_APP_IVISIT_SYNTHETIC_DEMO === 'true' && process.env.REACT_APP_SUPABASE_ANON_KEY === 'demo' && process.env.REACT_APP_CONSOLE_BUILD_VERSION ? process.env.REACT_APP_CONSOLE_BUILD_VERSION : 'v' + version;

function resolveBuildRevision(env = process.env, readGit = () => execFileSync('git', ['rev-parse', 'HEAD'], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }).trim()) {
  let revision = env.VERCEL_GIT_COMMIT_SHA;
  if (!revision) {
    try { revision = readGit(); } catch { revision = ''; }
  }
  // A source build can be identified even if the marketing version is unchanged.
  return /^[a-f0-9]{7,64}$/i.test(revision || '') ? revision : 'dev';
}

if (require.main === module) {
  const result = spawnSync(process.execPath, [require.resolve('@craco/craco/dist/bin/craco.js'), 'build'], {
    stdio: 'inherit',
    env: { ...process.env, REACT_APP_CONSOLE_BUILD_VERSION: resolveBuildVersion(), REACT_APP_CONSOLE_BUILD_REVISION: resolveBuildRevision() },
  });
  process.exit(result.status ?? 1);
}

module.exports = { resolveBuildVersion, resolveBuildRevision };
