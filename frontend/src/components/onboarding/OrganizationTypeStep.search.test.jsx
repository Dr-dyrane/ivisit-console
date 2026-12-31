import React, { act, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { OrganizationTypeStep } from './OrganizationTypeStep';

let mockContext;
const mockSearch = jest.fn();
const mockValid = jest.fn();
jest.mock('../../contexts/OnboardingContext', () => ({ useOnboarding: () => mockContext }));
jest.mock('../../services/onboardingService', () => ({
  onboardingService: { searchFacilities: (...args) => mockSearch(...args) },
}));

const Harness = ({ card = null } = {}) => {
  const [formData, setFormData] = useState({
    organizationMode: 'existing',
    organizationType: 'hospital',
    facilitySearch: '',
    organizationName: '',
    existingFacilityId: null,
  });
  mockContext = { formData, updateFormData: (updates) => setFormData((old) => ({ ...old, ...updates })), setStepValid: mockValid };
  return <OrganizationTypeStep card={card} />;
};

it('does not search during typing, ignores an obsolete result, and clears the loading indicator when the query is erased', async () => {
  globalThis.IS_REACT_ACT_ENVIRONMENT = true;
  jest.useFakeTimers();
  const host = document.createElement('div');
  document.body.appendChild(host);
  const root = createRoot(host);
  const nativeSet = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set;
  const candidate = { id: 'fixture-hospital', name: 'Fixture Hospital', address: 'Test address', claimable: true };
  let completeFirst;
  mockSearch.mockReset().mockImplementationOnce(() => new Promise((resolve) => { completeFirst = resolve; })).mockResolvedValueOnce([candidate]);
  const change = async (input, text) => act(async () => {
    nativeSet.call(input, text);
    input.dispatchEvent(new Event('input', { bubbles: true }));
  });
  const tick = async (ms) => act(async () => { jest.advanceTimersByTime(ms); });
  try {
    await act(async () => root.render(<Harness />));
    const input = host.querySelector('input');
    input.focus();
    for (const [index] of [...'Fixture'].entries()) {
      await change(input, 'Fixture'.slice(0, index + 1));
      await tick(400);
      expect(mockSearch).not.toHaveBeenCalled();
      expect(document.activeElement).toBe(input);
    }
    await tick(1000);
    expect(mockSearch).not.toHaveBeenCalled();
    await act(async () => input.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true })));
    expect(mockSearch).toHaveBeenCalledTimes(1);
    expect(mockSearch).toHaveBeenLastCalledWith('Fixture');
    await change(input, '');
    expect(host.querySelector('.animate-spin')).toBeNull();
    await act(async () => completeFirst([candidate]));
    expect(host.textContent).not.toContain('Fixture Hospital');
    await change(input, 'Fixture Hospital');
    await tick(1000);
    expect(mockSearch).toHaveBeenCalledTimes(1);
    await act(async () => input.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true })));
    expect(mockSearch).toHaveBeenCalledTimes(2);
    expect(host.textContent).toContain('Fixture Hospital');
    expect(document.activeElement).toBe(input);
  } finally {
    await act(async () => root.unmount());
    host.remove();
    jest.useRealTimers();
    delete globalThis.IS_REACT_ACT_ENVIRONMENT;
  }
});

it('allows explicit claim review from a new-name match but never selects a managed listing', async () => {
  globalThis.IS_REACT_ACT_ENVIRONMENT = true;
  const host = document.createElement('div');
  document.body.appendChild(host);
  const root = createRoot(host);
  const editable = { id: 'claimable-id', name: 'Eligible Hospital', address: 'Test address', provider_type: 'hospital', claimable: true };
  const managed = { id: 'managed-id', name: 'Managed Hospital', address: 'Other address', provider_type: 'hospital', claimable: false, ownership_state: 'owned' };
  mockSearch.mockReset().mockResolvedValue([editable, managed]);
  try {
    await act(async () => root.render(<Harness/>));
    await act(async () => [...host.querySelectorAll('button')].find(button => button.textContent === 'Register new').click());
    const input = host.querySelector('input');
    await act(async () => {
      Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set.call(input, 'Eligible Hospital');
      input.dispatchEvent(new Event('input', { bubbles: true }));
    });
    await act(async () => host.querySelector('[aria-label="Check organization name"]').click());
    expect(mockContext.formData.existingFacilityId).toBeNull();
    const resultButtons = [...host.querySelectorAll('button')];
    expect(resultButtons.find(button => button.textContent.includes('Managed Hospital'))).toBeUndefined();
    expect(host.textContent).not.toContain('Available for review');
    await act(async () => resultButtons.find(button => button.textContent.includes('Eligible Hospital')).click());
    expect(mockContext.formData.organizationMode).toBe('existing');
    expect(mockContext.formData.existingFacilityId).toBe('claimable-id');
    expect(mockContext.formData.existingFacilityAddress).toBe('Test address');
    expect(host.textContent).toContain('Selected facility');
    expect(host.querySelector('[data-onboarding-facility-row]').disabled).toBe(true);
    await act(async () => [...host.querySelectorAll('button')].find(button => button.textContent === 'Already listed').click());
    expect(mockContext.formData.existingFacilityId).toBe('claimable-id');
    await act(async () => host.querySelector('button[aria-label="Hospital"]').click());
    expect(mockContext.formData.existingFacilityId).toBe('claimable-id');
    await act(async () => host.querySelector('button[aria-label="Clinic"]').click());
    expect(mockContext.formData.organizationType).toBe('clinic');
    expect(mockContext.formData.existingFacilityId).toBeNull();
    expect(mockContext.formData.organizationMode).toBe('new');
  } finally {
    await act(async () => root.unmount());
    host.remove();
    delete globalThis.IS_REACT_ACT_ENVIRONMENT;
  }
});

it('explains optional lookup only for new registration and validates the new name without searching', async () => {
  globalThis.IS_REACT_ACT_ENVIRONMENT = true;
  mockSearch.mockClear();
  const host = document.createElement('div');
  const root = createRoot(host);
  try {
    await act(async () => root.render(<Harness />));
    expect(host.textContent).not.toContain('Check name is optional');
    await act(async () => [...host.querySelectorAll('button')].find(b => b.textContent === 'Register new').click());
    expect(host.textContent).toContain('Check name is optional');
    const input = host.querySelector('input');
    await act(async () => {
      Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set.call(input, 'Synthetic F01');
      input.dispatchEvent(new Event('input', { bubbles: true }));
    });
    expect(mockValid).toHaveBeenLastCalledWith('organization', true);
    expect(mockSearch).not.toHaveBeenCalled();
  } finally {
    await act(async () => root.unmount());
  }
});


it('groups three organization types directly on canvas, keeps selection and detail accessible', async () => {
  globalThis.IS_REACT_ACT_ENVIRONMENT = true;
  const host = document.createElement('div');
  const root = createRoot(host);
  mockSearch.mockClear();
  try {
    await act(async () => root.render(<Harness card="type" />));
    const group = host.querySelector('[data-onboarding-type-group]');
    expect(group.getAttribute('role')).toBe('group');
    expect(group.getAttribute('aria-label')).toBe('Organization type');
    expect(group.classList.contains('surface-card')).toBe(false);
    expect(host.querySelectorAll('.surface-card')).toHaveLength(0);
    expect(group.querySelectorAll('.surface-group, .surface-card')).toHaveLength(0);

    const rows = [...group.children];
    expect(rows.map(row => row.getAttribute('aria-label'))).toEqual(['Hospital', 'Clinic', 'Ambulance service']);
    expect(rows.map(row => row.getAttribute('aria-pressed'))).toEqual(['true', 'false', 'false']);
    expect(rows[0].querySelector('.lucide-check')).not.toBeNull();
    expect(rows[1].lastElementChild.classList.contains('bg-foreground/50')).toBe(true);
    expect(rows[2].lastElementChild.classList.contains('bg-foreground/50')).toBe(true);
    expect(group.querySelector('.lucide-circle')).toBeNull();
    expect(rows.every(row => row.matches('button.bg-transparent') && !row.className.includes('bg-foreground/[0.10]'))).toBe(true);
    expect(rows[0].querySelector('[data-hospital-spatial-glyph]')).not.toBeNull();
    expect(rows[1].querySelector('[data-spatial-destination-glyph="clinic"]')).not.toBeNull();
    expect(rows[2].querySelector('[data-spatial-destination-glyph="/ambulances"]')).not.toBeNull();
    expect(rows.map(row => row.querySelector('[data-spatial-material-tone]').getAttribute('data-spatial-material-tone'))).toEqual(['success','primary','success']);
    expect(rows.every(row => group.querySelector('#' + row.getAttribute('aria-describedby')).classList.contains('sr-only'))).toBe(true);
    expect(rows.map(row => group.querySelector('#' + row.getAttribute('aria-describedby')).textContent)).toEqual([
      'Hospital or inpatient care', 'Outpatient or specialist care', 'Emergency medical transport',
    ]);

    await act(async () => rows[1].click());
    expect(rows.map(row => row.getAttribute('aria-pressed'))).toEqual(['false', 'true', 'false']);
    expect(rows[1].querySelector('.lucide-check')).not.toBeNull();
    expect(mockContext.formData.organizationMode).toBe('new');
    expect(mockContext.formData.organizationType).toBe('clinic');
    await act(async () => rows[2].click());
    expect(rows.map(row => row.getAttribute('aria-pressed'))).toEqual(['false', 'false', 'true']);
    expect(rows[2].querySelector('.lucide-check')).not.toBeNull();
    expect(mockContext.formData.organizationType).toBe('ambulance_service');
    expect(mockSearch).not.toHaveBeenCalled();
  } finally {
    await act(async () => root.unmount());
    delete globalThis.IS_REACT_ACT_ENVIRONMENT;
  }
});
