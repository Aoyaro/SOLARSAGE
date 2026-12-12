/**
 * Regression cases from Amos's workbooks and the Muse app. If any of these fail,
 * the rebuild no longer matches the sizing method he approved.
 */
import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import {
  hourlyMatch, sensitivity, loadStats, sizeBattery, overnightCheck, sizeInverter, pvRatioCheck, moduleCount,
  scheduleToHourly, windowHours, importMuseExport, exportProjects, projectLoad, worstMonth, BATTERY_DEFAULTS, WATT_BINS, socWalk
} from '../src';

const fx = (f: string) => JSON.parse(readFileSync(join(__dirname, '..', 'fixtures', f), 'utf8'));
const acme = fx('acme-day.json');

describe('Acme typical day (M2L2 load, M5L6 day-1 generation, 84 kWp reference)', () => {
  it('load totals 353.6 kWh with a 21.6 kW peak derived from the hourly series', () => {
    const s = loadStats(acme.loadKwh);
    expect(s.totalKwh).toBeCloseTo(353.6, 6);
    expect(s.peakKw).toBeCloseTo(21.6, 6);
    expect(s.peakHour).toBe(16);
  });
  it('86 kWp override: deficit 186.71, surplus 188.44 kWh (sheet H26, I26)', () => {
    const t = hourlyMatch(acme.loadKwh, acme.genKw, 84, 86).totals;
    expect(t.solar).toBeCloseTo(355.32, 2);
    expect(t.deficit).toBeCloseTo(186.71, 2);
    expect(t.surplus).toBeCloseTo(188.44, 2);
    expect(t.pctMetDirect).toBeCloseTo(47.2, 1);
  });
  it('sensitivity matches Muse: deficit barely moves above ~86 kWp', () => {
    const r = sensitivity(acme.loadKwh, acme.genKw, 84, [50, 84, 100, 120]);
    const want = [[202.8, 55.79], [187.54, 181.0], [182.26, 241.83], [178.56, 320.76]];
    r.forEach((x, i) => { expect(x.deficit).toBeCloseTo(want[i][0], 1); expect(x.surplus).toBeCloseTo(want[i][1], 1); });
  });
  it('inverter: 21.6 kW → 27.0 → 32.4 kW', () => {
    const r = sizeInverter(21.6, 20);
    expect(r.deratedKw).toBeCloseTo(27.0, 9);
    expect(r.continuousKw).toBeCloseTo(32.4, 9);
    expect(r.standardKw).toBe(40);
  });
});

describe('Pamela Mwango / HEAD OFFICE (Fluke 1734, 8–14 Oct 2026)', () => {
  it('battery chain 26.44 → 27.83 → 34.79 → 38.65 kWh → 8 × 5.12 = 40.96 kWh', () => {
    const r = sizeBattery(26.44, BATTERY_DEFAULTS);
    expect(r.neededKwh).toBeCloseTo(27.83, 2);
    expect(r.usableKwh).toBeCloseTo(34.79, 2);
    expect(r.installedKwh).toBeCloseTo(38.65, 2);
    expect(r.units).toBe(8);
    expect(r.bankKwh).toBeCloseTo(40.96, 9);
  });
  it('overnight check: 40.96 kWh at 18:00 gives 35.02 kWh available', () => {
    const deficit = new Array(24).fill(0);
    deficit[18] = 22.99; // only the total over 18:00–06:00 matters here
    const r = overnightCheck(deficit, 40.96, 40.96, BATTERY_DEFAULTS);
    expect(r.neededKwh).toBeCloseTo(22.99, 2);
    expect(r.availableKwh).toBeCloseTo(35.02, 2);
    expect(r.pass).toBe(true);
  });
  it('inverter: hourly peak ~4.6 kW → 5.75 → 6.9 kW', () => {
    const r = sizeInverter(4.6, 20);
    expect(r.deratedKw).toBeCloseTo(5.75, 9);
    expect(r.continuousKw).toBeCloseTo(6.9, 9);
  });
  it('logger average day totals 48.24 kWh; peak day is 12 Oct at 55.61 kWh', () => {
    const { projects } = importMuseExport(fx('saved-projects.json'));
    const p = projects.find(x => x.name === 'HEAD OFFICE')!;
    const avg = projectLoad(p, scheduleToHourly);
    expect(loadStats(avg).totalKwh).toBeCloseTo(48.24, 2);
    expect(loadStats(avg).peakKw).toBeCloseTo(4.59, 2); // hourly peak, the ~4.6 kW above
    const peak = projectLoad({ ...p, loadSource: { ...p.loadSource!, selectedDay: 'peak' } }, scheduleToHourly);
    expect(Math.abs(loadStats(peak).totalKwh - 55.612)).toBeLessThan(0.01); // hourly values are rounded in the export
    expect(worstMonth(p.generation!.monthlyYield)).toBe(6); // July
  });
});

describe('Rules', () => {
  it('schedule: kWh(h) = qty × W × duty × running / 1000', () => {
    const h = scheduleToHourly([
      { id: 'a', name: 'fridge', qty: 1, watts: 276, mode: 'ticks', startHour: 0, endHour: 0, hours: new Array(24).fill(true), duty: 50 },
      { id: 'b', name: 'lamps', qty: 2, watts: 75, mode: 'window', startHour: 18, endHour: 7, hours: [], duty: 100 }
    ]);
    expect(h[12]).toBeCloseTo(0.138, 9);
    expect(h[18]).toBeCloseTo(0.138 + 0.15, 9);
    expect(h[6]).toBeCloseTo(0.288, 9);
    expect(h[7]).toBeCloseTo(0.138, 9);
  });
  it('window wraps midnight, end hour exclusive', () => {
    expect(windowHours(18, 7).filter(Boolean).length).toBe(13);
    expect(windowHours(0, 23).filter(Boolean).length).toBe(23);
  });
  it('PV ratio breach is reported, not capped', () => {
    const r = pvRatioCheck(20, 12, 1.3);
    expect(r.pass).toBe(false);
    expect(r.limitKwp).toBeCloseTo(15.6, 9);
    expect(r.trialKwp).toBe(20);
  });
  it('modules = CEILING(kWp × 1000 ÷ W)', () => {
    expect(moduleCount(10, 620)).toEqual({ modules: 17, installedKwp: 10.54 });
    expect(moduleCount(6.2, 620).modules).toBe(10);
  });
  it('panel bins include 280–410 W, 420–450 W and 595–630 W', () => {
    expect(WATT_BINS.lower[0]).toBe(280);
    expect(WATT_BINS.lower.at(-1)).toBe(410);
    expect(WATT_BINS.utility).toContain(620);
  });
  it('SoC never goes below the DoD floor; the rest is unmet', () => {
    const deficit = new Array(24).fill(2), surplus = new Array(24).fill(0);
    const r = socWalk(deficit, surplus, 10, { ...BATTERY_DEFAULTS, startSocPct: 80 });
    expect(r.minSocPct).toBeGreaterThanOrEqual(10 - 1e-9);
    expect(r.unmetKwh).toBeGreaterThan(0);
  });
});

describe('Project import', () => {
  it('imports all 5 saved projects and round-trips every field', () => {
    const raw = fx('saved-projects.json');
    const { projects, warnings } = importMuseExport(raw);
    expect(projects.map(p => p.name).sort()).toEqual(['Dundori', 'HEAD OFFICE', 'Namibia', 'angila', 'heo']);
    for (const orig of raw.projects) {
      const got = projects.find(p => p.name === orig.name)!;
      for (const k of Object.keys(orig)) expect((got as any)[k], `${orig.name}.${k}`).toEqual(orig[k]);
    }
    const again = importMuseExport(JSON.parse(JSON.stringify(exportProjects(projects)))).projects;
    expect(again).toEqual(projects);
    expect(warnings.some(w => w.includes('re-fetch'))).toBe(true);
  });
  it('keeps saved starting charge (50%) instead of overwriting with the new default (80%)', () => {
    const p = importMuseExport(fx('saved-projects.json')).projects.find(x => x.name === 'HEAD OFFICE')!;
    expect(p.batteryStartSocPct).toBe(50);
  });
});
