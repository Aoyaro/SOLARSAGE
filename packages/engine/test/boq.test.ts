import { describe, it, expect } from 'vitest';
import { buildBoq, PRICES, INVERTERS, BATTERIES, CHARGE_CONTROLLERS } from '../src';

describe('priced BoQ', () => {
  it('every price key is a library model', () => {
    const ids = new Set([...INVERTERS, ...BATTERIES, ...CHARGE_CONTROLLERS].map(m => m.id));
    for (const k of Object.keys(PRICES)) expect(ids.has(k), k).toBe(true);
  });
  it('lines, retail prices and VAT per line (no blanket 16%)', () => {
    const b = buildBoq({
      panel: { id: 'p', label: 'Jinko 620', watts: 620, count: 30 },
      inverter: { id: 'ss-12k-sg04lp3', label: 'Sunsynk 12 kW', count: 1 },
      controller: null,
      battery: { id: 'lv-blf-b51100', label: 'Livoltek 5.12', count: 7 },
      mounting: 'pitched'
    });
    const t = (k: string) => b.lines.find(l => l.key === k)!.total!;
    expect(t('panels')).toBe(30 * 620 * 19); // 353 400
    expect(t('inverter')).toBe(259870);
    expect(t('battery')).toBe(7 * 85000);
    expect(t('mounting')).toBeCloseTo(18600 * 12.06, 6); // 224 316
    expect(b.vatAdded).toBe(0);
    expect(b.total).toBeCloseTo(353400 + 259870 + 595000 + 224316, 6);
  });
  it('a model with no price stays unpriced; your price replaces it', () => {
    const b = buildBoq({ panel: null, inverter: { id: 'deye-8k-sg01lp1', label: 'Deye 8K', count: 2 }, controller: null, battery: null, mounting: 'flat' });
    expect(b.unpriced.length).toBe(1);
    const c = buildBoq({ panel: null, inverter: { id: 'deye-8k-sg01lp1', label: 'Deye 8K', count: 2 }, controller: null, battery: null, mounting: 'flat', overrides: { inverter: 150000 } });
    expect(c.total).toBe(300000);
  });
  it('mounting rate drops at 100 kWp; added +16% lines carry VAT', () => {
    const b = buildBoq({ panel: { id: 'p', label: 'x', watts: 620, count: 162 }, inverter: null, controller: null, battery: null, mounting: 'ground',
      extras: [{ id: '1', item: 'Cabling', qty: 1, unitPrice: 10000, vat: 'plus16' }] });
    expect(b.lines.find(l => l.key === 'mounting')!.unitPrice).toBe(27.14); // 100.44 kWp
    expect(b.vatAdded).toBeCloseTo(1600, 6);
  });
});
