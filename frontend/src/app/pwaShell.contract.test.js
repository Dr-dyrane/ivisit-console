import fs from 'fs';
const read = name => fs.readFileSync(name, 'utf8');
const { resolveBuildVersion, resolveBuildRevision } = require('../../scripts/build-console.cjs');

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
test('release footer shows only the version and retains build identity internally', () => {
  expect(resolveBuildVersion()).toMatch(/^v[0-9]+[.][0-9]+[.][0-9]+$/);
  expect(resolveBuildRevision({ VERCEL_GIT_COMMIT_SHA: 'abc123456789' })).toBe('abc123456789');
  expect(resolveBuildRevision({}, () => 'def456789012')).toBe('def456789012');
  expect(resolveBuildRevision({}, () => { throw new Error('no git'); })).toBe('dev');
  const footer = read('src/App.css').match(/\.console-build-version\s*\{([^}]+)\}/)[1];
  expect(footer).toContain('color: hsl(var(--muted-foreground) / 0.5)');
  expect(footer).toContain('font-size: 8px');
  expect(read('src/App.js')).toContain('data-console-build-revision');
  expect(read('src/App.js')).not.toContain('v1.0.33');
  expect(read('src/App.js')).toContain('REACT_APP_CONSOLE_BUILD_VERSION');
  expect(read('package.json')).toContain('node scripts/build-console.cjs');
});

test('initial document configures persisted theme before framework and stylesheet paint', () => {
  const html = read('public/index.html');
  const initialScript = html.match(/<script>([\s\S]*?)<\/script>/)[1];
  for (const theme of ['light', 'dark']) {
    const root = { classList: { toggle: jest.fn() }, style: {} };
    const meta = {};
    Function('document', 'localStorage', initialScript)({documentElement: root, querySelector: () => meta}, {getItem: () => theme});
    expect(root.classList.toggle).toHaveBeenCalledWith('dark', theme === 'dark');
    expect(root.style.colorScheme).toBe(theme);
    expect(meta.content).toBe(theme === 'dark' ? '#0c101b' : '#f3e8e9');
  }
  expect(html.indexOf('localStorage.getItem')).toBeLessThan(html.indexOf('rel="stylesheet"'));
});
