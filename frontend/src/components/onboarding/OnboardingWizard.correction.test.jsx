import React, { act } from 'react';
import { createRoot } from 'react-dom/client';
import { MemoryRouter } from 'react-router-dom';
import { OnboardingProvider } from '../../contexts/OnboardingContext';
import { OnboardingWizard } from './OnboardingWizard';
import { ONBOARDING_STORAGE_KEY } from '../../contexts/onboardingDraftStorage';

const mockUser = { id: 'organization-admin', email: 'operator@example.invalid' };
const mockProfile = { full_name: 'Fixture Operator' };
const mockDraft = jest.fn();
const mockSubmit = jest.fn();
const mockRefresh = jest.fn();

jest.mock('../../contexts/AuthContext', () => ({
  useAuth: () => ({ user: mockUser, profile: mockProfile, refreshProfile: mockRefresh, isIsolatedDemo: false }),
}));
jest.mock('../../lib/supabase', () => ({ demoPreviewEnabled: false }));
jest.mock('../../services/onboardingService', () => ({
  ONBOARDING_DOCUMENT_RULES: { acceptedTypes: ['application/pdf', 'image/jpeg', 'image/png'], maxDocumentSize: 10 * 1024 * 1024, maxDocuments: 3 },
  onboardingService: {
    getCorrectionDraft: (...args) => mockDraft(...args),
    submitOnboarding: (...args) => mockSubmit(...args),
  },
}));
// This test exercises real context and VerificationStep, with no animation timing dependency.
jest.mock('framer-motion', () => {
  const React = require('react');
  return {
    AnimatePresence: ({ children }) => children,
    motion: { div: React.forwardRef(({ initial, animate, exit, transition, custom, ...props }, ref) => <div {...props} ref={ref} />) },
    useReducedMotion: () => true,
  };
});
jest.mock('./AdminAccountStep', () => ({ AdminAccountStep: () => <div>Forbidden account step</div> }));
jest.mock('./OrganizationTypeStep', () => ({ OrganizationTypeStep: () => <div>Forbidden organization step</div> }));
jest.mock('./OrganizationDetailsStep', () => ({ OrganizationDetailsStep: () => <div>Forbidden essentials step</div> }));

test('correction loads authoritative details, safely retries, requires fresh evidence and consent, and resumes at review', async () => {
  globalThis.IS_REACT_ACT_ENVIRONMENT = true;
  sessionStorage.clear();
  const draft = { organizationMode: 'existing', organizationType: 'hospital', organizationName: 'Canonical Facility', correctionReason:'Provide a current operating license.', existingFacilityId: 'facility-1', contactEmail: mockUser.email, address: '1 Sample Road', city: 'Lagos', state: 'Lagos', documents: [{ file: new File(['stale'], 'stale.pdf', { type: 'application/pdf' }) }], termsAccepted: true };
  sessionStorage.setItem(ONBOARDING_STORAGE_KEY, JSON.stringify({ ownerId: mockUser.id, step: 3, card: 2, data: { organizationName: 'Stale local name', termsAccepted: true } }));
  mockDraft.mockReset().mockRejectedValueOnce(new Error('Offline')).mockResolvedValue(draft);
  mockSubmit.mockClear();
  const host = document.createElement('div');
  document.body.append(host);
  let root = createRoot(host);
  const render = async () => act(async () => root.render(<MemoryRouter future={{v7_startTransition:true,v7_relativeSplatPath:true}}><OnboardingProvider correctionMode><OnboardingWizard /></OnboardingProvider></MemoryRouter>));
  const button = (name) => [...host.querySelectorAll('button')].find(node => (node.getAttribute("aria-label") || node.textContent.trim()) === name);
  const click = async (name) => act(async () => button(name).click());
  const activeCard = () => host.querySelector('[data-onboarding-card]')?.dataset.onboardingCard;
  try {
    await render();
    expect(host.textContent).toContain('Registration unavailable');
    expect(host.textContent).not.toContain('Stale local name');
    expect(button('Submit changes')).toBeUndefined();
    await click('Retry');
    expect(mockDraft).toHaveBeenCalledTimes(2);
    expect(activeCard()).toBe('summary');
    expect(host.querySelector('[data-onboarding-card=summary]').classList.contains('surface-group')).toBe(false);
    expect(host.querySelector('[data-onboarding-card=summary] [data-workflow-group]').classList.contains('surface-card')).toBe(false);
    expect(host.textContent).toContain('Canonical Facility');
    expect(host.textContent).toContain('Provide a current operating license.');
    expect(button('Back')).toBeUndefined();
    await click('Continue');
    expect(activeCard()).toBe('evidence-intro');
    expect(host.querySelector('.entry-setup-center').textContent).toContain('Documents');
    expect(button('Save and finish later')).toBeUndefined();
    expect(button('Back').disabled).toBe(false);
    expect(host.querySelector('[data-onboarding-navigation] button[aria-label="Back"]')).toBeNull();
    expect(host.querySelector('.entry-setup-center').textContent).toMatch(/Step \d+ of \d+/);
    expect(host.querySelector('.entry-setup-progress [role="progressbar"]')).not.toBeNull();
    const rail = host.querySelector('.onboarding-action-rail');
    expect(rail.firstElementChild).toBe(button('Back'));
    expect(rail.lastElementChild).toBe(button('Continue'));
    expect(host.querySelectorAll('button[aria-label="Back"]')).toHaveLength(1);
    await click('Back');
    expect(activeCard()).toBe('summary');
    expect(button('Back')).toBeUndefined();
    await click('Continue');
    await click('Continue');
    expect(activeCard()).toBe('evidence');
    expect(host.querySelector('.entry-setup-center').textContent).toContain('Documents');
    expect(button('Continue').disabled).toBe(true);
    expect(host.textContent).not.toContain('stale.pdf');
    expect(host.querySelector('input[type=file]')).toBeNull();
    expect(host.textContent).not.toContain("you'll need to add your files again");
    await click('License');
    expect(host.querySelector('input[type=file][aria-label="Add file"]').disabled).toBe(false);
    const input = host.querySelector('input[type=file]');
    Object.defineProperty(input, 'files', { value: [new File(['valid'], 'fresh.pdf', { type: 'application/pdf' })] });
    await act(async () => input.dispatchEvent(new Event('change', { bubbles: true })));
    expect(button('Continue').disabled).toBe(false);
    expect(host.textContent).toContain("you'll need to add your files again");
    expect(host.querySelector('#evidence-type-license-description').textContent).toContain('1 file added.');
    expect(host.querySelector('#evidence-type-registration-description').textContent).toContain('No files added.');
    expect(button('License').disabled).toBe(false);
    expect(host.querySelector('[aria-label="Choose document type"]').querySelectorAll('button')).toHaveLength(4);
    await click('Continue');
    expect(activeCard()).toBe('consent');
    expect(host.querySelector('[data-onboarding-card=consent]').classList.contains('surface-group')).toBe(false);
    expect(host.querySelector('.entry-hero p').textContent).toContain('We’ll review your changes first.');
    expect(host.querySelector('input[type=checkbox]').checked).toBe(false);
    for (const href of ['https://www.ivisit.ng/terms','https://www.ivisit.ng/privacy']) {
      const link=host.querySelector('a[href="'+href+'"]');
      expect(link.classList.contains('no-underline')).toBe(true);
      expect(link.classList.contains('text-foreground')).toBe(true);
      expect(link.classList.contains('font-semibold')).toBe(true);
    }
    expect(button('Submit changes').disabled).toBe(true);
    await act(async () => host.querySelector('input[type=checkbox]').click());
    expect(button('Submit changes').disabled).toBe(false);
    // Do not call even the mocked submission: prove preflight only.
    const persisted = JSON.parse(sessionStorage.getItem(ONBOARDING_STORAGE_KEY));
    expect(persisted.data.documents).toEqual([]);
    expect(persisted.data.termsAccepted).toBe(false);
    await act(async () => root.unmount());
    root = createRoot(host);
    await render();
    expect(activeCard()).toBe('summary');
    expect(host.textContent).toContain('Canonical Facility');
    await click('Continue');
    expect(activeCard()).toBe('evidence-intro');
    await click('Continue');
    expect(activeCard()).toBe('evidence');
    expect(button('Continue').disabled).toBe(true);
    expect(mockSubmit).not.toHaveBeenCalled();
    expect(mockRefresh).not.toHaveBeenCalled();
  } finally {
    await act(async () => root.unmount());
    host.remove();
    sessionStorage.clear();
    delete globalThis.IS_REACT_ACT_ENVIRONMENT;
  }
});
