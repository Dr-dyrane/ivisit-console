import fs from 'fs';
import path from 'path';

const css = fs.readFileSync(path.join(__dirname, 'AppMapSheet.css'), 'utf8');

test('Map sheet composites shared canvas at the approved material opacity without dimming content', () => {
  expect(css).toContain('--map-island-opacity:.6528');
  expect(css).toContain('--map-island-opacity:.5952');
  expect(css).toMatch(/::before\s*[,\s\S]*?background-image:var\(--canvas-wash-image\),var\(--canvas-ground-image\);\s*opacity:var\(--map-island-opacity\)/);
  expect(css).toContain('--map-island-blur:4px');
  expect(css).toContain('saturate(1.08)');
  expect(css).toContain('border-radius:var(--radius-sheet)');
  expect(css).toContain('pointer-events:none');
  expect(css).toMatch(/prefers-reduced-transparency:reduce[\s\S]*?--map-island-opacity:1;[\s\S]*?--map-island-blur:0px/);
});

test('compact standalone bottom surface bleeds to the edges without touching desktop islands or map credits', () => {
  expect(css).toMatch(/\.standalone-map \.app-map-mobile \.app-map-sheet\s*\{\s*inset-inline:0;bottom:0;width:100%;max-width:none;margin:0/);
  expect(css).toContain('border-radius:var(--radius-sheet) var(--radius-sheet) 0 0');
  expect(css).toContain('padding-bottom:var(--map-sheet-footer)');
  expect(css).toContain('bottom:0;border-radius:var(--radius-sheet) var(--radius-sheet) 0 0');
  expect(css).not.toContain('--map-legal-rail');
  expect(css).toContain('--map-sheet-footer:var(--total-bottom-clearance)');
  expect(css).toContain('bottom:var(--map-visible-inset,var(--total-bottom-clearance))!important');
  expect(css).toContain('.network-map-sheet{inset-inline:14px auto;bottom:14px');
});

test('Map sheets use Map-only rounded corners without changing shared glass or tracking radius', () => {
  // d2ddfe76: approved Map-specific 34px rounded shape, both surface and overlay.
  expect(css).toMatch(/\.app-map-sheet,\.app-map-island-desktop\s*\{\s*--map-sheet-corner:34px;/);
  expect(css.match(/border-radius:var\(--map-sheet-shape-radius\)!important/g)).toHaveLength(2);
  expect(css).toContain('@supports (corner-shape: squircle)');
  expect(css).toMatch(/\.app-map-sheet,\.app-map-island-desktop,\s*\.app-map-sheet::before,\.app-map-island-desktop::before\s*\{\s*corner-shape:round/);
  expect(css).toContain('--map-sheet-shape-radius:var(--map-sheet-corner);');
  expect(css).not.toMatch(/\.map-ride-island[^{}]*\{[^}]*--map-sheet-corner/);
});

test('standalone map back glyph keeps high-contrast foreground without a filled wrapper', () => {
  expect(css).toContain('.standalone-map .app-map-back{color:hsl(var(--foreground))}');
  expect(css).toContain('drop-shadow(0 0 1px hsl(var(--background)/.85))');
  expect(css).not.toMatch(/\.standalone-map \.app-map-back\{[^}]*background:/);
});
