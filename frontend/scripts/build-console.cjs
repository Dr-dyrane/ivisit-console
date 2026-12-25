const { execFileSync, spawnSync } = require('node:child_process');

function resolveBuildVersion(env = process.env, readGit = () => execFileSync('git', ['rev-parse', 'HEAD'], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }).trim()) {
  let revision = env.VERCEL_GIT_COMMIT_SHA;
  if (!revision) {
    try { revision = readGit(); } catch { revision = ''; }
  }
  // A source build can be identified even if the marketing version is unchanged.
  const suffix = /^[a-f0-9]{7,64}$/i.test(revision || '') ? revision.slice(0, 7) : 'dev';
  return 'v1.0.34+' + suffix;
}

if (require.main === module) {
  const result = spawnSync(process.execPath, [require.resolve('@craco/craco/dist/bin/craco.js'), 'build'], {
    stdio: 'inherit',
    env: { ...process.env, REACT_APP_CONSOLE_BUILD_VERSION: resolveBuildVersion() },
  });
  process.exit(result.status ?? 1);
}

module.exports = { resolveBuildVersion };
