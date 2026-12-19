import { describe, it, expect } from 'vitest';
import { gridTieResult, recommendGridTieKwp, gridTieAcKw, GT_INVERTERS, recommendInverter, INVERTERS } from '../src';

const load = Array.from({ length: 24 }, (_, h) => (h >= 8 && h <= 17 ? 10 : 3));
const gen = Array.from({ length: 24 }, (_, h) => (h >= 7 && h <= 17 ? Math.sin(((h - 6) / 12) * Math.PI) * 10 : 0)); // 10 kWp reference

describe('grid-tie', () => {
  it('splits solar into self-used and spilled', () => {
    const r = gridTieResult(load, gen, 10, 10);
    expect(r.selfUsedKwh + r.spillKwh).toBeCloseTo(r.m.totals.solar, 9);
    expect(r.selfUsedKwh + r.gridImportKwh).toBeCloseTo(r.m.totals.load, 9);
    expect(r.spillKwh).toBe(0);
  });
  it('recommends the largest array within the spill limit', () => {
    const k = recommendGridTieKwp(load, gen, 10, 5);
    expect(gridTieResult(load, gen, 10, k).spillPct).toBeLessThanOrEqual(5);
    expect(gridTieResult(load, gen, 10, k + 0.5).spillPct).toBeGreaterThan(5);
  });
  it('AC rating from DC/AC ratio', () => { expect(gridTieAcKw(12, 1.2)).toBeCloseTo(10, 9); });
  it('grid-tie inverters never come up for battery designs', () => {
    const r = recommendInverter(8, INVERTERS, 'any', 51.2);
    expect(r?.m.kind).not.toBe('grid-tie');
    expect(GT_INVERTERS.every(m => m.kind === 'grid-tie')).toBe(true);
    const g = recommendInverter(10, GT_INVERTERS, 'three', null);
    expect(g?.m.kind).toBe('grid-tie');
  });
});
