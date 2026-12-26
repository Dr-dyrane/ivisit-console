import React, { act } from 'react';
import { createRoot } from 'react-dom/client';
import { RequestsDesktopList } from './RequestsDesktopList';
import { buildEmergencyLifecyclePresentation } from './emergencyLifecyclePresentation';
import { EMPTY_REQUEST_FILTERS } from './requestPageModel';

jest.mock('@/lib/utils', () => ({
  cn: (...classes) => classes.filter(Boolean).join(' '),
}), { virtual: true });

const first = {
  id: 'request-1', patient_name: 'Scoped Patient One', service_type: 'bed',
  status: 'pending_approval', payment_method: 'cash', payment_status: 'pending',
  updated_at: '2026-12-26T12:00:00Z',
};
const second = {
  id: 'request-2', patient_name: 'Scoped Patient Two', service_type: 'ambulance',
  status: 'in_progress', payment_method: 'card', payment_status: 'completed',
  payment_id: 'payment-2', ambulance_id: 'ambulance-2',
  current_responder_assignment_id: 'assignment-2', updated_at: '2026-12-26T13:00:00Z',
};
const props = {
  requests: [first, second],
  filters: EMPTY_REQUEST_FILTERS,
  kpiFilter: 'all',
  pagination: { currentPage: 1, totalPages: 1, totalCount: 2, itemsPerPage: 10 },
  selectedIds: [],
  sortConfig: { key: 'updated_at', direction: 'desc' },
};

const withList = async (overrides, check) => {
  globalThis.IS_REACT_ACT_ENVIRONMENT = true;
  const originalScrollTo = HTMLElement.prototype.scrollTo;
  HTMLElement.prototype.scrollTo = jest.fn();
  const container = document.createElement('div');
  document.body.appendChild(container);
  const root = createRoot(container);
  const onView = jest.fn(), setFocusedRequestId = jest.fn(), onSort = jest.fn();
  try {
    const render = async (changes = {}) => act(async () => root.render(
      <RequestsDesktopList {...props} {...overrides} {...changes}
        onView={onView} setFocusedRequestId={setFocusedRequestId} onSort={onSort}
      />
    ));
    await render();
    await check({ container, render, onView, setFocusedRequestId, onSort });
  } finally {
    await act(async () => root.unmount());
    container.remove();
    HTMLElement.prototype.scrollTo = originalScrollTo;
    delete globalThis.IS_REACT_ACT_ENVIRONMENT;
  }
};

test('desktop status column uses the existing authorized lifecycle row and canonical pill', async () => {
  await withList({}, async ({ container, render }) => {
    expect(container.querySelector('[data-request-status-header]').textContent).toBe('Status');
    const rows = [...container.querySelectorAll('[data-request-row]')];
    expect(rows.map(row => row.dataset.requestRow)).toEqual([first.id, second.id]);
    [first, second].forEach((request, index) => {
      const cell = rows[index].querySelector('[data-request-status-column]');
      const model = buildEmergencyLifecyclePresentation(request).status;
      expect(cell.dataset.requestStatusColumn).toBe(model.key);
      expect(cell.textContent).toBe(model.label);
      model.pill.className.split(' ').forEach(token => expect(cell.firstElementChild.classList.contains(token)).toBe(true));
      expect(rows[index].querySelector('[data-request-payment]')).toBeTruthy();
      expect(rows[index].querySelector('[data-request-timestamp]')).toBeTruthy();
    });
    // Re-rendering a narrower role scope does not append or retain other records.
    await render({ requests: [second], pagination: { ...props.pagination, totalCount: 1 } });
    expect([...container.querySelectorAll('[data-request-row]')].map(row => row.dataset.requestRow)).toEqual([second.id]);
    expect(container.querySelector('[data-request-status-column]').textContent).toBe('Awaiting responder');
  });
});

test('desktop selection exclusions keep column alignment without granting checkbox authority', async () => {
  await withList({ selectable: true, followedOutsidePageId: second.id, focusedRequest: second }, async ({ container, onView, setFocusedRequestId, onSort }) => {
    const [ordinary, followed] = container.querySelectorAll('[data-request-row]');
    const columnClass = node => [...node.classList].find(token => token.startsWith('grid-cols-'));
    expect(columnClass(followed)).toBe(columnClass(ordinary));
    expect(columnClass(followed)).toBe(columnClass(container.querySelector('[data-request-status-header]').parentElement));
    expect(ordinary.firstElementChild.getAttribute('role')).toBe('checkbox');
    expect(followed.firstElementChild.getAttribute('aria-hidden')).toBe('true');
    expect(followed.querySelector('[role="checkbox"]')).toBeNull();

    await act(async () => ordinary.click());
    expect(setFocusedRequestId).toHaveBeenCalledWith(first.id);
    await act(async () => followed.querySelector('button[aria-label^="Details for"]').click());
    expect(onView).toHaveBeenCalledWith(second);
    const sortButton = [...container.querySelectorAll('button')].find(button => /Activity/.test(button.textContent));
    await act(async () => sortButton.click());
    expect(onSort).toHaveBeenCalledWith('updated_at');
  });
});
