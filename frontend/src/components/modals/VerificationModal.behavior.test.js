import { runVerificationAction, openPrivateEvidenceTab } from './VerificationModal';

jest.mock('@/lib/utils', () => ({
  cn: (...classes) => classes.filter(Boolean).join(' '),
}), { virtual: true });

describe('VerificationModal approval result handling', () => {
  it('runs success effects only after a successful approval result', async () => {
    const onVerify = jest.fn().mockResolvedValue(true);
    const onSuccess = jest.fn();

    await expect(runVerificationAction({
      onVerify,
      providerId: 'provider-1',
      value: true,
      onSuccess,
    })).resolves.toBe(true);

    expect(onVerify).toHaveBeenCalledWith('provider-1', true);
    expect(onSuccess).toHaveBeenCalledTimes(1);
  });

  it('does not run success effects when approval returns false', async () => {
    const onVerify = jest.fn().mockResolvedValue(false);
    const onSuccess = jest.fn();

    await expect(runVerificationAction({
      onVerify,
      providerId: 'provider-2',
      value: true,
      onSuccess,
    })).resolves.toBe(false);

    expect(onSuccess).not.toHaveBeenCalled();
  });

  it('does not run success effects when approval rejects', async () => {
    const failure = new Error('approval failed');
    const onVerify = jest.fn().mockRejectedValue(failure);
    const onSuccess = jest.fn();

    await expect(runVerificationAction({
      onVerify,
      providerId: 'provider-3',
      value: true,
      onSuccess,
    })).rejects.toBe(failure);

    expect(onSuccess).not.toHaveBeenCalled();
  });
});

describe('private evidence tab', () => {
  it('opens before issuing the signed request, severs opener, then navigates', async () => {
    const tab = { opener: {}, closed: false, location: { replace: jest.fn() }, close: jest.fn() };
    const openTab = jest.fn(() => tab);
    const getUrl = jest.fn().mockImplementation(async () => {
      expect(openTab).toHaveBeenCalled();
      expect(tab.opener).toBeNull();
      return 'https://example.invalid/private-fixture';
    });
    await expect(openPrivateEvidenceTab({ openTab, getUrl })).resolves.toBe(true);
    expect(tab.location.replace).toHaveBeenCalledWith('https://example.invalid/private-fixture');
  });
  it('does not request a signed URL if popup is blocked', async () => {
    const getUrl = jest.fn();
    await expect(openPrivateEvidenceTab({ openTab: () => null, getUrl })).resolves.toBe(false);
    expect(getUrl).not.toHaveBeenCalled();
  });
  it('closes the empty tab on denial and avoids propagating raw errors', async () => {
    const tab = { opener: {}, closed: false, location: { replace: jest.fn() }, close: jest.fn() };
    await expect(openPrivateEvidenceTab({ openTab: () => tab, getUrl: async () => { throw new Error('secret token'); } }))
      .rejects.toThrow(/^Document could not be opened\.$/);
    expect(tab.close).toHaveBeenCalledTimes(1);
    expect(tab.location.replace).not.toHaveBeenCalled();
  });
});
