import { describe, it, expect } from 'vitest';
import { combinedLossPct, defaultLossItems, obstacleHorizon, terrainHorizon, mergeHorizon, inRange, shadingKey, lossWaterfall, HORIZON_STEPS, type LossReport } from '../src/losses';

describe('System loss items', () => {
  it('combine multiplicatively', () => {
    expect(combinedLossPct({ soiling: 10, dcCable: 10 })).toBe(19);
    expect(combinedLossPct({})).toBe(0);
    expect(combinedLossPct(defaultLossItems())).toBe(11.4);
  });
});

describe('Horizon', () => {
  it('obstacle ranges wrap past north', () => {
    expect(inRange(350, 340, 20)).toBe(true);
    expect(inRange(10, 340, 20)).toBe(true);
    expect(inRange(30, 340, 20)).toBe(false);
    const h = obstacleHorizon([{ name: 'tank', from: 340, to: 20, elev: 25 }, { name: 'tree', from: 0, to: 45, elev: 15 }]);
    expect(h).toHaveLength(HORIZON_STEPS);
    expect(h[0]).toBe(25);            // north: highest of both
    expect(h[4]).toBe(15);            // 30°: tree only
    expect(h[24]).toBe(0);            // south: clear
    expect(h[46]).toBe(25);           // 345°
  });
  it('terrain profile from PVGIS (A from south) turns into directions from north', () => {
    const prof = [-180, -90, 0, 90, 180].map(A => ({ A, H_hor: A === 0 ? 8 : A === 90 ? 4 : 0 }));
    const t = terrainHorizon(prof);
    expect(t[0]).toBe(0);   // north
    expect(t[24]).toBe(8);  // south
    expect(t[36]).toBe(4);  // west (270°)
    expect(t[30]).toBe(6);  // 225°, halfway between south and west
    const m = mergeHorizon(t, [{ name: 'wall', from: 260, to: 280, elev: 10 }]);
    expect(m[36]).toBe(10);
    expect(m[24]).toBe(8);
  });
  it('shading key ignores invalid rows', () => {
    expect(shadingKey([{ name: 'a', from: 370, to: 20, elev: 10 }, { name: 'b', from: 0, to: 10, elev: 0 }])).toBe('10:20:10');
    expect(shadingKey(undefined)).toBe('');
  });
});

describe('Loss waterfall', () => {
  const r: LossReport = { kwp: 10, lossPct: 14, shading: '', lat: 0, lon: 0, tilt: 12, bearing: 0, hOpen: 2000, hShaded: 1980,
    lAoi: -3, lSpec: 1, lTg: -8, eY: 2000 * 10 * 0.99 * 0.97 * 1.01 * 0.92 * 0.86, terrain: [], horizon: [], fetchedAt: '' };
  it('steps from nominal to PVGIS yearly energy', () => {
    const w = lossWaterfall(r, null);
    expect(w.start).toBe(20000);
    expect(w.steps.map(s => s.name)).toEqual(['Horizon and shading', 'Reflection (angle of incidence)', 'Spectral', 'Temperature and low light', 'System losses']);
    expect(w.steps[0].pct).toBeCloseTo(-1, 6);
    expect(w.steps.at(-1)!.after).toBeCloseTo(r.eY, 3);
  });
  it('shows a rounding step only when PVGIS total differs', () => {
    const w = lossWaterfall({ ...r, eY: r.eY * 1.02 }, null);
    expect(w.steps.at(-1)!.name).toBe('Rounding');
    expect(w.steps.at(-1)!.after).toBeCloseTo(r.eY * 1.02, 3);
  });
});
