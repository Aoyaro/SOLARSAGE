import { describe, it, expect } from 'vitest';
import { BATTERIES, INVERTERS, voltageMatch, inverterChargeKw, dailyChargeableKwh, maxUnitsChargeable, invertersNeeded, recommendInverter, sizeInverter } from '../src';

const inv = (id: string) => INVERTERS.find(m => m.id === id)!;
const bat = (id: string) => BATTERIES.find(m => m.id === id)!;

describe('equipment library', () => {
  it('ids are unique and every complete model has a source link', () => {
    const ids = [...BATTERIES, ...INVERTERS].map(m => m.id);
    expect(new Set(ids).size).toBe(ids.length);
    for (const m of [...BATTERIES, ...INVERTERS]) if (!('incomplete' in m && m.incomplete)) expect(m.source.url).toMatch(/^https:/);
  });
  it('LV battery fits a 48 V inverter, not a high-voltage one', () => {
    expect(voltageMatch(bat('lv-blf-b51100'), inv('ss-8k-sg01lp1'))).toBe(true);
    expect(voltageMatch(bat('lv-blf-b51100'), inv('lv-hp3-15kt2'))).toBe(false);
  });
  it('inverter charge power = A × V × count', () => {
    expect(inverterChargeKw(inv('lv-hyper-5000'), 1, 51.2)).toBeCloseTo(5.12, 6);
    expect(inverterChargeKw(inv('ss-8k-sg01lp1'), 2, 51.2)).toBeCloseTo(19.456, 6);
    expect(inverterChargeKw(inv('ss-8k-sg05lp1-sm2'), 1, 51.2)).toBeNull();
  });
  it('daily chargeable energy is capped hour by hour; units it can refill', () => {
    const surplus = new Array(24).fill(0); surplus[10] = 8; surplus[11] = 8; surplus[12] = 2;
    // Hyper 5000 at 51.2 V: 5.12 kW cap. 5.12 + 5.12 + 1.9 = 12.14
    const kwh = dailyChargeableKwh(surplus, 95, 5.12);
    expect(kwh).toBeCloseTo(12.14, 6);
    // 5.12 kWh units at 90% DoD swing 4.608 kWh each -> 2 units
    expect(maxUnitsChargeable(kwh, 5.12, 90)).toBe(2);
  });
  it('inverter count and recommendation', () => {
    const c = sizeInverter(4.59).continuousKw; // HEAD OFFICE hourly peak -> 6.885 kW
    expect(invertersNeeded(c, inv('ss-8k-sg01lp1')).count).toBe(1);
    expect(invertersNeeded(30, inv('ss-8k-sg01lp1'))).toEqual({ count: 4, withinParallel: false });
    const r = recommendInverter(c, INVERTERS, 'single', 51.2)!;
    expect(r.count).toBe(1);
    expect(r.m.ratedKw).toBe(8);
  });
});
