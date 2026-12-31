import fs from 'fs';
import path from 'path';

const source = relative => fs.readFileSync(path.join(process.cwd(), 'src/components', relative), 'utf8');
const css = source('console/spatialGlyphMaterial.css');

test('material is loaded by shared spatial records and hospital artwork, not just Today or onboarding', () => {
 expect(source('console/SpatialRecordGlyph.jsx')).toContain("import './spatialGlyphMaterial.css'");
 expect(source('pages/hospitals/HospitalSpatialGlyph.jsx')).toContain("import '../../console/spatialGlyphMaterial.css'");
});

test('all existing canonical CLC identity tones resolve to the same expressive ink as explicit material tones', () => {
 const roles = [['sky','primary'], ['emerald','success'], ['amber','warning']];
 for(const [color,tone] of roles) {
   expect(css).toContain('.dark .spatial-identity:not([data-spatial-material-tone]):is([class~="dark:text-'+color+'-200"],[class~="dark:text-'+color+'-300"]) { --spatial-material-ink:var(--ds-expressive-'+tone+'); }');
   expect(css).toContain('.dark [data-spatial-material-tone="'+tone+'"] { --spatial-material-ink:var(--ds-expressive-'+tone+'); }');
 }
 expect(css).toContain('.dark .spatial-identity:not([data-spatial-material-tone])[class~="text-destructive"] { --spatial-material-ink:var(--ds-expressive-danger); }');
 expect(css).toContain('.dark [data-spatial-material-tone="danger"] { --spatial-material-ink:var(--ds-expressive-danger); }');
 expect(css).toContain('var(--spatial-material-ink,currentColor)');
});

test('dark record material applies once to actual artwork, never its status or transaction glyph; map material stays separate', () => {
 const match = css.match(/\.dark \.spatial-identity svg:is\([^)]*\):not\(:where\(([^)]*)\)\)\s*\{/);
 expect(match).not.toBeNull();
 for(const exclude of ['[data-spatial-material-tone] *','[data-map-directory-result] *','.app-map-sheet *','.app-map-island-desktop *','.map-ride-island *','.standalone-map *']) {
   expect(match[1]).toContain(exclude);
 }
 expect(css).toContain('svg:is([data-spatial-record-glyph],[data-spatial-destination-glyph],[data-hospital-spatial-glyph])');
 expect(css).not.toMatch(/\.spatial-identity\s*\{[^}]*\bcolor\s*:/);
 expect(css).not.toMatch(/\bbackground(?:-color)?\s*:/);
});
