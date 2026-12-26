import React, { act } from 'react';
import fs from 'fs';
import path from 'path';
import { createRoot } from 'react-dom/client';
import { TodayQuickActions } from './TodayQuickActions';
import { getTodayQuickActions } from './todayQuickActionsModel';
import { getProtectedRoutesForRole, checkRouteAccess } from '../../../config/routes';

jest.mock('../../../hooks/useFeedback', () => ({ useFeedback: () => ({ triggerFromEvent: jest.fn() }) }));

describe('Today quick actions', () => {
  const orgAdmin = { role: 'org_admin', organization_id: 'organization-fixture' };

  it('balances compact tiles by their container width and preserves full action labels', () => {
    const css = fs.readFileSync(path.join(process.cwd(), 'src/components/pages/today/todayQuickActions.css'), 'utf8');
    expect(css).toContain('container: today-quick-actions / inline-size');
    expect(css).toContain('repeat(2, minmax(0, 1fr))');
    expect(css).toContain('[data-action-count="4"]');
    expect(css).toContain('repeat(4, minmax(0, 1fr))');
    // A group of four must never use the three-column branch.
    expect(css).toContain('[data-action-count="3"]');
    const jsx = fs.readFileSync(path.join(process.cwd(),'src/components/pages/today/TodayQuickActions.jsx'),'utf8');
    expect(jsx).not.toContain('overflow-wrap:anywhere');
    expect(jsx).not.toContain('ChevronRight');
    // The shared pointer film owns hover; the legacy card fill is navy in dark mode.
    expect(jsx).not.toContain('hover:bg-card');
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
