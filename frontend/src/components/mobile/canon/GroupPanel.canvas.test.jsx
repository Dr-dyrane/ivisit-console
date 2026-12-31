import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { AtlasGroupPlane, GroupPanel } from './GroupedList';
import fs from 'node:fs';
import path from 'node:path';

test('canvas actions keep group geometry and labels while record groups stay painted', () => {
  const host = document.createElement('div');
  host.innerHTML = renderToStaticMarkup(<>
    <GroupPanel label="Actions" surface="canvas" frosted={false}><button>Open</button></GroupPanel>
    <GroupPanel label="Page records" surface="page"><div>Page record</div></GroupPanel>
    <GroupPanel label="Records" frosted={false}><div>Hospital</div></GroupPanel>
    <GroupPanel label="Frosted records"><div>Another hospital</div></GroupPanel>
  </>);
  const canvas = host.querySelector('[data-group-surface="canvas"]');
  const groups = [...host.querySelectorAll('[data-group-surface="grouped"]')];
  expect(canvas.className).toBe('px-3 py-1.5');
  expect(host.querySelector('[data-group-surface="page"]').className).toBe('py-1.5');
  expect(canvas.querySelector('button').textContent).toBe('Open');
  expect(groups[0].className).toContain('surface-group surface-page-elevation px-3 py-1.5');
  expect(groups[1].className).toContain('backdrop-blur-xl');
});

test('every active context action group is flat, and the shared Atlas plane removes nested group insets only within that context', () => {
  const dir = path.join(process.cwd(),'src/components/context');
  const cases = fs.readdirSync(dir).filter(file => file.endsWith('Panel.jsx'))
    .flatMap(file => [...fs.readFileSync(path.join(dir,file),'utf8').matchAll(/<GroupPanel label="[^"]* actions"[^>]*>/g)]);
  expect(cases.length).toBeGreaterThanOrEqual(17);
  // Legacy context tags already express flat action-only groups; newer ones
  // opt directly into the zero-extra-inset page plane. All mounted context
  // groups are now resolved by the shared provider, not a second container.
  cases.forEach(([tag]) => expect(tag).toMatch(/surface="(?:canvas|page)"/));
  const chrome = fs.readFileSync(path.join(process.cwd(),'src/components/navigation/context-panel/ContextPanelChrome.jsx'),'utf8');
  expect(chrome).toContain('<AtlasGroupPlane.Provider value={true}>{children}</AtlasGroupPlane.Provider>');
  const host = document.createElement('div');
  host.innerHTML = renderToStaticMarkup(<AtlasGroupPlane.Provider value={true}>
    <GroupPanel label="Actions" surface="canvas"><button>Open</button></GroupPanel>
    <GroupPanel label="Other actions" surface="page"><button>Stats</button></GroupPanel>
    <GroupPanel label="Records"><div>Hospital record</div></GroupPanel>
  </AtlasGroupPlane.Provider>);
  const groups = [...host.querySelectorAll('[data-group-surface]')];
  expect(groups).toHaveLength(3);
  expect(groups.every(group=>group.dataset.groupSurface==='page' && group.className==='py-1.5')).toBe(true);
  expect([...host.querySelectorAll('button')].map(button=>button.textContent)).toEqual(['Open','Stats']);
  expect(host.textContent).toContain('Hospital record');
  const hospitals = fs.readFileSync(path.join(dir,'HospitalsPanel.jsx'),'utf8');
  expect(hospitals).toContain('label={getFacilityTitle(focused)} frosted={false} surface="canvas"');
  expect(hospitals).toMatch(/<GroupPanel label="Hospitals"[^>]*frosted=\{false\}>/);
  const map = fs.readFileSync(path.join(dir,'MapPanel.jsx'),'utf8');
  expect(map).toContain('<GroupPanel label="Request filters" frosted={false}>');
});
