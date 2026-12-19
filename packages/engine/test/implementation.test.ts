import { describe, it, expect } from 'vitest';
import { PANELS, vocWindow, irMinMohm, stringResult, materialsFrom, mergeMaterials, defaultTasks } from '../src';

const jinko = PANELS.find(p => p.id === 'jinko-66hl4m-bdv-620')!;

describe('implementation', () => {
  it('Voc window spans hot afternoon to cold morning around STC', () => {
    const w = vocWindow(jinko, 11, 5, 70);
    expect(w.stc).toBeCloseTo(jinko.voc * 11, 6);
    expect(w.min).toBeLessThan(w.stc); expect(w.max).toBeGreaterThan(w.stc);
  });
  it('insulation limit follows string voltage', () => { expect(irMinMohm(500)).toBe(1); expect(irMinMohm(100)).toBe(0.5); });
  it('string result needs all three tests', () => {
    const w = vocWindow(jinko, 11, 5, 70);
    expect(stringResult({ voc: w.stc, irMohm: 50, polarity: true }, w, 1).all).toBe('pass');
    expect(stringResult({ voc: w.stc, irMohm: 0.4, polarity: true }, w, 1).all).toBe('fail');
    expect(stringResult({ voc: w.stc }, w, 1).all).toBe('pending');
    expect(stringResult({ voc: w.stc / 2, irMohm: 50, polarity: true }, w, 1).voc).toBe('fail');
  });
  it('materials keep statuses and refresh design quantities', () => {
    const a = materialsFrom([{ key: 'panels', item: 'P', qty: 30, unit: 'panel' }], { fuses: false });
    a[0].status = 'delivered'; a.find(m => m.key === 'bos-mc4')!.qty = 12;
    const b = mergeMaterials(a, materialsFrom([{ key: 'panels', item: 'P', qty: 33, unit: 'panel' }], { fuses: true }));
    expect(b[0]).toMatchObject({ qty: 33, status: 'delivered' });
    expect(b.find(m => m.key === 'bos-mc4')!.qty).toBe(12);
    expect(b.some(m => m.key === 'bos-fuses')).toBe(true);
  });
  it('has a default job plan', () => { expect(defaultTasks().length).toBeGreaterThan(10); });
});
