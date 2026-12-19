import { describe, it, expect } from 'vitest';
import { gridRate, dieselRate, defaultFinance, cashflow, irr, annualEnergy } from '../src/finance';
import { BATTERY_DEFAULTS } from '../src/battery';

describe('Financials', () => {
  it('KPLC effective rate: VAT on energy and pass-through, levies on top', () => {
    const f = { ...defaultFinance(), baseRate: 10, fuelCost: 4, forex: 1, inflationAdj: 0, vatPct: 16, wraLevy: 0, ercLevy: 0.08, repLevyPct: 5 };
    expect(gridRate(f)).toBeCloseTo(15 * 1.16 + 0.08 + 0.5, 9);
    expect(dieselRate({ ...f, dieselKes: 200, litresPerKwh: 0.3, genMaintKes: 5 })).toBe(65);
  });
  it('IRR of a simple flow', () => {
    expect(irr([-100, 110])!).toBeCloseTo(10, 4);
    expect(irr([-100, 10])!).toBeCloseTo(-90, 4);
    expect(irr([-100, -10])).toBeNull();
  });
  it('payback, flat price, no escalation or ageing', () => {
    const f = { ...defaultFinance(), basis: 'diesel' as const, dieselKes: 100, litresPerKwh: 0.3, genMaintKes: 0, dieselEscPct: 0, degradationPct: 0, omPct: 0, years: 10, inverterLifeYears: 0 };
    const r = cashflow(30000, 1000, 0, f, false, 0, 0); // 30 KES/kWh × 1000 kWh = 30,000/yr
    expect(r.year1Savings).toBe(30000);
    expect(r.paybackYears).toBeCloseTo(1, 9);
    expect(r.rows).toHaveLength(10);
    expect(r.lifeSavings).toBe(300000);
  });
  it('battery replacement lands in its year and delays payback', () => {
    const f = { ...defaultFinance(), basis: 'diesel' as const, dieselKes: 100, litresPerKwh: 0.1, genMaintKes: 0, dieselEscPct: 0, degradationPct: 0, omPct: 0, years: 25, batteryLifeYears: 10, inverterLifeYears: 0 };
    const r = cashflow(100000, 1000, 0, f, true, 50000, 0);
    expect(r.rows[9].replace).toBe(50000);
    expect(r.rows[19].replace).toBe(50000);
    expect(r.paybackYears).toBeCloseTo(15, 9); // 10k a year, minus 50k in year 10: paid back after year 15
  });
  it('annual energy: no battery = direct use; a big battery serves the night', () => {
    const load = Array(24).fill(1);
    const gen = Array.from({ length: 24 }, (_, h) => (h >= 7 && h <= 17 ? 4 : 0));
    const md = Array(12).fill(gen);
    const a = annualEnergy(load, md, 10, 10, null);
    expect(a.servedKwh).toBeCloseTo(11 * 365, 6);
    const b = annualEnergy(load, md, 10, 10, { bankKwh: 100, b: { ...BATTERY_DEFAULTS, invEffPct: 100, dodPct: 100 } });
    expect(b.servedKwh).toBeCloseTo(24 * 365, 3);
  });
});
