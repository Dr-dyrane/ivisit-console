import fs from 'fs';
import { APP_ROUTE_METADATA } from './appRouteMetadata';

const read = (file) => fs.readFileSync(file, 'utf8');
const checklist = 'docs/planning/PAGE_COVERAGE_CHECKLIST.md';
const surfaceColumns = [
  'Header / CTA',
  'List / card / table',
  'Detail / sheet',
  'Context Quick Actions',
  'Avatar / menu Quick Actions',
  'Direct CTA placement',
  'Copilot',
  'Filter / stats',
  'Tooltip / overflow',
  'Notification / search / deep-link',
  'Authority / state',
  'Touch / selection',
];
const viewColumns = [
  'Phone 320 L/D', 'Phone 390 L/D',
  'Small tablet L/D', 'Big tablet L/D',
  'Small desktop L/D', 'Big desktop L/D',
];
const columns = [
  'Route ID', 'Path', ...surfaceColumns, ...viewColumns,
  'Pre-revamp feature preservation', 'Computed donor parity', 'Cross-page relationships',
  'Regression / retention', 'Evidence',
];
const cells = (line) => line.split('|').slice(1, -1).map((cell) => cell.trim());
const status = /^(?:OPEN|PARTIAL|PASS|(?:N\/A|BLOCKED):\s*\S.*)$/;
const themeStatus = /^(?:L (?:OPEN|PARTIAL|PASS|(?:N\/A|BLOCKED):\s*\S.*?) \/ D (?:OPEN|PARTIAL|PASS|(?:N\/A|BLOCKED):\s*\S.*))$/;

const routeTable = () => {
  const section = read(checklist).split('## Route inventory')[1]?.split('## Evidence record')[0] || '';
  const tableLines = section.split('\n').filter((line) => line.startsWith('|'));
  return { header: cells(tableLines[0] || ''), rows: tableLines.slice(2).map(cells) };
};

describe('Per-route responsive coverage checklist', () => {
  it('requires every registered route exactly once, including public and fallback routes', () => {
    const { header, rows } = routeTable();
    expect(header).toEqual(columns);
    expect(rows).toHaveLength(APP_ROUTE_METADATA.length);
    const routeKeys = rows.map(([id, path]) => [id, path].map((value) => value.replace(/^`|`$/g, '')));
    expect(routeKeys).toEqual(APP_ROUTE_METADATA.map(({ id, path }) => [id, path]));
    expect(new Set(routeKeys.map(([id]) => id)).size).toBe(rows.length);
  });

  it('forces separate surface, responsive and evidence entries without implying completion', () => {
    const { rows } = routeTable();
    for (const row of rows) {
      expect(row).toHaveLength(columns.length);
      const results = row.slice(2, -1);
      const viewsStart = surfaceColumns.length;
      results.forEach((result, index) => {
        const isViewport = index >= viewsStart && index < viewsStart + viewColumns.length;
        expect(status.test(result) || (isViewport && themeStatus.test(result))).toBe(true);
        // A single PASS shorthand for an entire viewport means both themes,
        // not one unrecorded theme. The evidence requirement still applies.
      });
      if (results.some((result) => /\bPASS\b/.test(result))) {
        expect(row[row.length - 1]).not.toMatch(/^(?:—|-|OPEN|\s*)$/);
      }
    }
  });

  it('makes Quick Actions and exact-candidate regression proof explicit in the operating gate', () => {
    const source = read(checklist);
    expect(read('docs/planning/PAGE_REVAMP_GATE.md')).toContain('[per-route coverage checklist and inventory](PAGE_COVERAGE_CHECKLIST.md)');
    expect(source).toContain('Open account/avatar, actually switch to Quick Actions');
    expect(source).toContain('Open the actual context panel from its shell trigger');
    expect(source).toContain('route-owned FAB/dock button');
    expect(source).toContain('No inherited PASS');
    expect(source).toContain('exact-artifact retention receipt');
    expect(source).toContain('A missing reachable action is BLOCKED, not N/A');
    expect(source).toContain('git show f31f29f:<path>');
    expect(source).toContain('No silent feature drop');
    expect(source).toContain('Computed donor parity');
    expect(source).toContain('menu navigation item and badge');
    expect(source).toContain('Owner direction, 2026-12-26');
    expect(source).toContain('never label a page ready or complete');
  });
});
