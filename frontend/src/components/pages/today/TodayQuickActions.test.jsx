import React, { act } from 'react';
import fs from 'fs';
import path from 'path';
import { createRoot } from 'react-dom/client';
import { TodayQuickActions, todayQuickTone } from './TodayQuickActions';
import { getTodayQuickActions } from './todayQuickActionsModel';
import { getProtectedRoutesForRole, checkRouteAccess } from '../../../config/routes';

jest.mock('../../../hooks/useFeedback', () => ({ useFeedback: () => ({ triggerFromEvent: jest.fn() }) }));

describe('Today quick actions', () => {
  const orgAdmin = { role: 'org_admin', organization_id: 'organization-fixture' };

  it('renders a flat action group on Atlas with genuine navigation chevrons', () => {
    const css = fs.readFileSync(path.join(process.cwd(), 'src/components/pages/today/todayQuickActions.css'), 'utf8');
    expect(css).toContain('flex-direction:column');
    expect(css).toMatch(/\.today-quick-panel\s*\{[^}]*background:transparent/);
    const jsx = fs.readFileSync(path.join(process.cwd(),'src/components/pages/today/TodayQuickActions.jsx'),'utf8');
    expect(jsx).toContain('ChevronRight');
    expect(jsx).not.toContain('today-quick-panel surface-card');
    expect(jsx).toContain('ROW_IDENTITY_TONES[todayQuickTone(path)]');
    expect(['/hospitals','/ambulances','/pricing'].map(todayQuickTone)).toEqual(['primary','success','warning']);
    expect(todayQuickTone('/map')).toBe('success');
    expect(jsx).not.toContain('{detail}');
    const donor = fs.readFileSync(path.join(process.cwd(), 'src/components/console/SpatialDestinationGlyph.jsx'), 'utf8');
    expect(donor).toContain('currentColor 52%,white');
    expect(donor).toContain('currentColor 30%,#17243a');
    expect(donor).toContain('var(--spatial-medical-body,#fff)');
    expect(donor).toContain('var(--spatial-medical-emblem,currentColor)');
    const material = fs.readFileSync(path.join(process.cwd(), 'src/components/console/spatialGlyphMaterial.css'), 'utf8');
    expect(css).toContain('@import "../../console/spatialGlyphMaterial.css"');
    expect(css).not.toContain('--spatial-medical-emblem');
    expect(material).toContain('.dark [data-spatial-material-tone] > :is');
    expect(material).toContain('--spatial-material-ink:var(--ds-expressive-primary)');
    expect(material).toContain('--spatial-material-ink:var(--ds-expressive-success)');
    expect(material).toContain('--spatial-material-ink:var(--ds-expressive-warning)');
    expect(material).toContain('--spatial-material-ink:var(--ds-expressive-danger)');
    expect(material).toContain('color:color-mix(in srgb,var(--spatial-material-ink,currentColor) 70%,#152033)');
    expect(material).toContain('--spatial-face-highlight:color-mix(in srgb,currentColor 82%,white)');
    expect(material).toContain('--spatial-roof-highlight:color-mix(in srgb,currentColor 68%,white)');
    expect(material).toContain('--spatial-roof-mid:color-mix(in srgb,currentColor 90%,white)');
    expect(material).toContain('--spatial-medical-body:color-mix(in srgb,currentColor 87%,white)');
    expect(material).toContain('--spatial-medical-emblem:white');
    expect(material).toContain('--spatial-window-highlight:color-mix(in srgb,currentColor 56%,white)');
    expect(material).not.toContain('filter:brightness');
  });

  it('shows the four hospital-operation destinations, including visible Hospitals', () => {
    expect(getTodayQuickActions(orgAdmin).map(x => [x.label, x.path])).toEqual([
      ['Hospitals', '/hospitals'],
      ['Ambulances', '/ambulances'],
      ['Service pricing', '/pricing'],
      ['Requests', '/emergencies'],
    ]);
    expect(getTodayQuickActions(orgAdmin).find(x => x.path === '/pricing').detail).toBe('View rates');
  });

  it('does not advertise organization actions pending linkage or without an authenticated profile', () => {
    expect(getTodayQuickActions({ role: 'org_admin', organization_id: null })).toEqual([]);
    expect(getTodayQuickActions(null)).toEqual([]);
    expect(getTodayQuickActions({ role: 'patient' })).toEqual([]);
  });

  it.each([
    { role: 'admin' },
    { role: 'org_admin', organization_id: 'organization-fixture' },
    { role: 'dispatcher', organization_id: 'organization-fixture' },
    { role: 'provider', provider_type: 'doctor' },
    { role: 'provider', provider_type: 'driver' },
    { role: 'provider', provider_type: 'paramedic' },
    { role: 'provider', provider_type: 'ambulance' },
    { role: 'provider', provider_type: 'ambulance_service' },
    { role: 'sponsor' },
    { role: 'viewer' },
  ])('never advertises a forbidden route: %o', profile => {
    const actions = getTodayQuickActions(profile);
    expect(actions.length).toBeGreaterThan(0);
    actions.forEach(({ path }) => {
      expect(getProtectedRoutesForRole(profile.role)).toContain(path);
      expect(checkRouteAccess(path, profile)).toBe(true);
    });
  });

  it('does not show visits to a responder or care tools to sponsors and viewers', () => {
    expect(getTodayQuickActions({ role: 'provider', provider_type: 'driver' }).map(x => x.path)).not.toContain('/visits');
    expect(getTodayQuickActions({ role: 'sponsor' }).map(x => x.path)).toEqual(['/analytics', '/settings']);
    expect(getTodayQuickActions({ role: 'viewer' }).map(x => x.path)).toEqual(['/settings']);
  });

  it('opens the actual hospital route and blocks second actions while opening', async () => {
    globalThis.IS_REACT_ACT_ENVIRONMENT = true;
    const host = document.createElement('div');
    document.body.appendChild(host);
    const root = createRoot(host);
    const items = getTodayQuickActions(orgAdmin);
    const onAction = jest.fn();
    try {
      await act(async () => root.render(<TodayQuickActions items={items} onAction={onAction} />));
      expect(host.querySelectorAll('[data-hospital-spatial-glyph]')).toHaveLength(1);
      expect([...host.querySelectorAll('[data-spatial-material-tone]')].map(el => el.getAttribute('data-spatial-material-tone'))).toEqual(['primary', 'success', 'warning', 'primary']);
      expect(host.querySelector('[data-spatial-material-tone="primary"] > [data-hospital-spatial-glyph]')).not.toBeNull();
      expect(host.querySelectorAll('[data-spatial-material-tone] > .lucide-chevron-right')).toHaveLength(0);
      expect([...host.querySelectorAll('[data-spatial-destination-glyph]')].map(el=>el.getAttribute('data-spatial-destination-glyph'))).toEqual(['/ambulances','/pricing','/emergencies']);
      await act(async () => host.querySelector('button[aria-label="Hospitals"]').click());
      expect(onAction).toHaveBeenCalledWith('/hospitals');
      await act(async () => root.render(<TodayQuickActions items={items} onAction={onAction} routingPath="/hospitals" />));
      expect(host.querySelector('button[aria-label="Hospitals"]').getAttribute('data-state')).toBe('opening');
      const other = host.querySelector('button[aria-label="Ambulances"]');
      expect(other.disabled).toBe(true);
      await act(async () => other.click());
      expect(onAction).toHaveBeenCalledTimes(1);
      await act(async () => root.render(<TodayQuickActions items={[]} />));
      expect(host.childElementCount).toBe(0);
    } finally {
      await act(async () => root.unmount());
      host.remove();
      delete globalThis.IS_REACT_ACT_ENVIRONMENT;
    }
  });
});
