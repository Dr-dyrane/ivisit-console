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

test('standalone compact sheets sit close to the map edge without changing desktop islands', () => {
  expect(css).toMatch(/\.standalone-map \.app-map-mobile \.app-map-sheet\s*\{\s*bottom:max\(20px,calc\(var\(--total-bottom-clearance\) - 14px\)\)/);
  expect(css).toContain('.app-map-sheet-scroll{min-height:0;overflow:auto;overscroll-behavior:contain;flex:1;padding:0 16px 16px');
  expect(css).toContain('.network-map-sheet{inset-inline:14px auto;bottom:14px');
});
