import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { DockGlyph, hasDockGlyph, resolveDockGlyphId } from './DockGlyph';
import { NAV_CONFIG, getAccessibleNav, getMobileMenuNavigation } from '../../config/navigation';
import { getPhoneNavigationItems } from '../../config/mobileNavigation';
import { consoleModuleRailItems } from '../../config/consoleModuleRail';
import { NAVIGATION_IDENTITY, navigationDockGlyphId } from '../../config/navigationIdentity';

const destinations = [
  ...NAV_CONFIG.main,
  ...['ops', 'mgmt', 'finance', 'user'].flatMap(key => NAV_CONFIG[key].items),
  ...Object.values(consoleModuleRailItems),
];
const roles = [
  ['admin'], ['org_admin'], ['dispatcher'], ['sponsor'], ['provider'],
  ['provider', 'driver'], ['provider', 'paramedic'],
  ['provider', 'ambulance'], ['provider', 'ambulance_service'], ['viewer'],
];
const glyphMarkup = id => renderToStaticMarkup(<DockGlyph id={id} />);

test('every registered navigation path has its own filled destination glyph', () => {
  const ids = Object.keys(NAVIGATION_IDENTITY).map(path => resolveDockGlyphId(path));
  expect(ids).toEqual(Object.keys(NAVIGATION_IDENTITY).map(navigationDockGlyphId));
  expect(ids.every(Boolean)).toBe(true);
  expect(new Set(ids).size).toBe(ids.length);
  for (const path of Object.keys(NAVIGATION_IDENTITY)) {
    const markup = glyphMarkup(path);
    expect(markup).toContain('viewBox="0 0 24 24"');
    expect(markup).toContain('fill="currentColor"');
    expect(markup).toContain('stroke="none"');
    expect(markup).toContain('fill-rule="evenodd"');
    expect(markup).toContain('aria-hidden="true"');
    expect(markup).toContain('focusable="false"');
  }
});

test('menu aliases, module aliases and every role dock morph use identical glyph artwork', () => {
  for (const item of destinations) {
    expect(hasDockGlyph(item.id)).toBe(true);
    expect(glyphMarkup(item.id)).toBe(glyphMarkup(item.path));
  }
  for (const [role, providerType] of roles) {
    const menu = getMobileMenuNavigation(getAccessibleNav({ role, provider_type: providerType }));
    for (const item of [...menu.primary, ...menu.more]) {
      expect(glyphMarkup(item.id)).toBe(glyphMarkup(item.path));
    }
    for (const path of Object.keys(NAVIGATION_IDENTITY)) {
      for (const item of getPhoneNavigationItems(role, providerType, path)) {
        expect(glyphMarkup(item.id)).toBe(glyphMarkup(item.path));
      }
    }
  }
});

test('the same solid glyph can be sized locally without pulling dock-only styling into menus', () => {
  const markup = renderToStaticMarkup(<DockGlyph id="/hospitals" size={18} className="shrink-0" />);
  expect(markup).toContain('data-dock-glyph="hospitals"');
  expect(markup).toContain('width="18" height="18"');
  expect(markup).toContain('class="shrink-0"');
  expect(markup).not.toContain('phone-dock-glyph');
  expect(hasDockGlyph('unregistered')).toBe(false);
  expect(hasDockGlyph('toString')).toBe(false);
  expect(glyphMarkup('unregistered')).toBe('');
});

test('Map is a solid rounded location identity in the original custom dock family', () => {
  const markup = glyphMarkup('/map');
  expect(markup).toBe(glyphMarkup('map'));
  expect(markup).toContain('data-dock-glyph="map"');
  expect(markup).toContain('M12 2C6.8 2 3 5.9 3 10.6');
  expect(markup).toContain('a3.6 3.6 0 1 0 0 7.2');
});

test('renderer retains the direct glyph IDs and non-route beds artwork', () => {
  for (const path of Object.keys(NAVIGATION_IDENTITY)) {
    const id = navigationDockGlyphId(path);
    expect(resolveDockGlyphId(id)).toBe(id);
    expect(glyphMarkup(id)).toBe(glyphMarkup(path));
  }
  expect(resolveDockGlyphId('beds')).toBe('beds');
  expect(glyphMarkup('beds')).toContain('data-dock-glyph="beds"');
  expect(hasDockGlyph('/hospitals?filter=open')).toBe(false);
});
