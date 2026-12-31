import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { GroupPanel } from './GroupedList';
import { SectionHeading } from '../../ui/SectionHeading';
import fs from 'node:fs';

test('group labels have quiet typography while preserving the heading role, count and actions', () => {
  const host = document.createElement('div');
  host.innerHTML = renderToStaticMarkup(<>
    <SectionHeading as="h2">Details</SectionHeading>
    <GroupPanel label="Reporting capacity" count={4} surface="page"><div>Northside Hospital</div></GroupPanel>
    <GroupPanel label="Capacity not configured or reported" action={<button>View all</button>}><div>Newborough Hospital</div></GroupPanel>
  </>);
  const [page, group, withAction] = host.querySelectorAll('[data-section-heading]');
  expect(page.tagName).toBe('H2');
  expect(page.className).toContain('text-base font-bold text-foreground');
  expect(page.getAttribute('data-section-heading')).not.toBe('group');
  [group, withAction].forEach(heading => {
    expect(heading.tagName).toBe('H3');
    expect(heading.getAttribute('data-section-heading')).toBe('group');
    expect(heading.className).toContain('text-xs font-medium text-muted-foreground');
    expect(heading.className).not.toContain('font-bold');
  });
  expect(group.textContent).toBe('Reporting capacity');
  expect(group.nextElementSibling.textContent).toBe('4');
  expect(withAction.nextElementSibling.tagName).toBe('BUTTON');
  expect(withAction.nextElementSibling.textContent).toBe('View all');
});

test('group role uses existing responsive text scale and does not inherit the compact section size', () => {
  const css = fs.readFileSync('src/index.css', 'utf8');
  expect(css).toMatch(/\[data-section-heading="group"\]\s*\{\s*font-size: var\(--ds-text-xs\);\s*font-weight: var\(--ds-weight-medium\)/);
  expect(css).toContain('[data-section-heading="group"] { font-size: var(--ds-text-2xs); }');
  expect(css).toContain('[data-section-heading].text-base:not([data-section-heading="group"])');
  expect(css).toContain('[data-filter-sheet-shell]) [data-section-heading]:not([data-section-heading="group"])');
});
