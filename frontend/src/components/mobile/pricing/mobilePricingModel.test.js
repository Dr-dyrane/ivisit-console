import {
  formatMobilePricingMoney,
  getMobilePricingCounts,
  getMobilePricingFamily,
  getMobilePricingGroups,
  getMobilePricingMeta,
  getMobilePricingScopeCount,
  formatMobilePricingValue,
  hasMobilePricingFilters,
  isMobileGlobalPricingRule,
} from './mobilePricingModel';

describe('mobilePricingModel', () => {
  it('prefers projection counts over loaded-window fallback counts', () => {
    const rows = [
      { id: 'global' },
      { id: 'facility', hospital_id: 'hospital-1' },
    ];
    const counts = getMobilePricingCounts({
      allPricing: rows,
      pricingProjection: {
        totalCount: 40,
        summary: {
          globalFallbackCount: 15,
          facilityPriceCount: 25,
        },
      },
    });

    expect(counts).toEqual({ all: 40, global: 15, override: 25 });
    expect(getMobilePricingScopeCount(counts, 'global')).toBe(15);
    expect(getMobilePricingScopeCount(counts, 'override')).toBe(25);
  });

  it('preserves the mobile platform fallback classifier', () => {
    expect(isMobileGlobalPricingRule({ id: 'global' })).toBe(true);
    expect(isMobileGlobalPricingRule({ organization_id: 'org-1' })).toBe(true);
    expect(isMobileGlobalPricingRule({ hospital_id: 'hospital-1' })).toBe(false);
  });

  it('keeps family, amount, and facility labels stable', () => {
    const room = {
      room_name: 'Private Room',
      price_per_night: 250,
      currency: 'USD',
      hospital_id: 'hospital-1',
      facilityName: 'Central Hospital',
    };

    expect(getMobilePricingFamily(room)).toBe('room');
    expect(formatMobilePricingMoney(room)).toBe('$250.00');
    expect(formatMobilePricingValue(room)).toBe('$250.00 / night');
    expect(getMobilePricingMeta(room, [room])).toBeNull();
    expect(getMobilePricingMeta(room, [room, {hospital_id: 'h-2'}])).toBeNull();
    expect(getMobilePricingMeta(room, [room, {...room, hospital_id:'h-2'}])).toBe('Central Hospital');
    expect(getMobilePricingMeta({ ...room, hospital_id: 'missing', facilityName: null }, [room])).toBe('Facility unavailable');
    expect(getMobilePricingMeta({ family: 'service', amount: 15 })).toBeNull();
    expect(formatMobilePricingValue({ family: 'service', amount: 15 })).toBe('$15.00');
    expect(formatMobilePricingValue({ family: 'room' })).toBe('Price not set');
    expect(formatMobilePricingValue({ family: 'room', amount: 0 })).toBe('$0.00 / night');
  });

  it('uses healthy scope groups and retains facility-first ordering', () => {
    const groups = getMobilePricingGroups([
      { id: 'global-1', updated_at: '2026-07-10' },
      { id: 'global-2', updated_at: '2026-07-11' },
      { id: 'facility-1', hospital_id: 'h-1', updated_at: '2026-07-10' },
      { id: 'facility-2', hospital_id: 'h-2', updated_at: '2026-07-11' },
    ]);

    expect(groups.map((group) => group.key)).toEqual(['facility', 'platform']);
    expect(groups.map((group) => group.label)).toEqual([
      'Facility price',
      'Platform fallback',
    ]);
  });

  it('reports only the active search, family, or scope controls as filters', () => {
    expect(hasMobilePricingFilters({
      searchTerm: '',
      kpiFilter: 'all',
      activeTab: 'all',
    })).toBe(false);
    expect(hasMobilePricingFilters({
      searchTerm: 'ward',
      kpiFilter: 'all',
      activeTab: 'all',
    })).toBe(true);
  });
});
