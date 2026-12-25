import fs from 'fs';
const read = name => fs.readFileSync(name, 'utf8');
const { resolveBuildVersion } = require('../../scripts/build-console.cjs');

test('iOS installed app explicitly opts into status bar underlay without disabling zoom', () => {
  const html = read('public/index.html');
  expect(html).toContain('viewport-fit=cover');
  expect(html).toContain('name="apple-mobile-web-app-capable" content="yes"');
  expect(html).toContain('name="apple-mobile-web-app-status-bar-style" content="black-translucent"');
  expect(html).not.toMatch(/user-scalable=0|maximum-scale=1/);
});
test('installed dock has a single safe-bottom offset and separates footer from hit targets', () => {
  const css = read('src/app/mobileShell.css');
  expect(css).toContain('--dock-bottom-offset: max(14px, var(--safe-bottom, 0px))');
  expect(css).toContain('--shell-bottom-clearance: calc(70px + var(--dock-bottom-offset))');
  expect(css).toContain('--version-footer-bottom: max(4px, calc(var(--safe-bottom, 0px) - 14px))');
  expect(css).toContain('prefers-reduced-transparency: reduce');
  expect(read('src/components/navigation/DynamicBottomBar.jsx')).toContain("bottom: 'var(--dock-bottom-offset)'");
});
test('release stamp changes with each build source and never uses stale v1.0.33', () => {
  expect(resolveBuildVersion({ VERCEL_GIT_COMMIT_SHA: 'abc123456789' })).toBe('v1.0.34+abc1234');
  expect(resolveBuildVersion({}, () => 'def456789012')).toBe('v1.0.34+def4567');
  expect(resolveBuildVersion({}, () => { throw new Error('no git'); })).toBe('v1.0.34+dev');
  expect(read('src/App.js')).not.toContain('v1.0.33');
  expect(read('src/App.js')).toContain('REACT_APP_CONSOLE_BUILD_VERSION');
  expect(read('package.json')).toContain('node scripts/build-console.cjs');
});
