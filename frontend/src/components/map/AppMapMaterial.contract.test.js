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
  expect(css).toContain('bottom:var(--map-sheet-footer);border-radius:var(--radius-sheet) var(--radius-sheet) 0 0');
  expect(css).toContain('--map-legal-rail:24px');
  expect(css).toContain('pointer-events:none;backdrop-filter:none');
  expect(css).toContain('.standalone-map .app-map-mobile .app-map-sheet > *{pointer-events:auto}');
  expect(css).toContain('.network-map-sheet{inset-inline:14px auto;bottom:14px');
});
