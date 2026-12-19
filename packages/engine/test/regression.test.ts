/**
 * Regression cases from Amos's workbooks and the Muse app. If any of these fail,
 * the rebuild no longer matches the sizing method he approved.
 */
import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import {
  parsePvgis, bearingToAspect, pvgisQuery, designDay, loggerToNairobi,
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
    const r = sizeBattery(26.44, { ...BATTERY_DEFAULTS, marginPct: 25 });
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
    const { projects } = importMuseExport(fx('saved-projects.json'), { toNairobiTime: false });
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
    expect(h[7]).toBeCloseTo(0.288, 9);
    expect(h[8]).toBeCloseTo(0.138, 9);
  });
  it('window includes start and end hour and wraps midnight (00:00 to 23:00 = whole day)', () => {
    expect(windowHours(18, 7).filter(Boolean).length).toBe(14);
    expect(windowHours(0, 23).filter(Boolean).length).toBe(24);
    expect(windowHours(8, 8).filter(Boolean).length).toBe(1);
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
    const { projects, warnings } = importMuseExport(raw, { toNairobiTime: false });
    expect(projects.map(p => p.name).sort()).toEqual(['Dundori', 'HEAD OFFICE', 'Namibia', 'angila', 'heo']);
    for (const orig of raw.projects) {
      const got = projects.find(p => p.name === orig.name)!;
      for (const k of Object.keys(orig)) expect((got as any)[k], `${orig.name}.${k}`).toEqual(orig[k]);
    }
    const again = importMuseExport(JSON.parse(JSON.stringify(exportProjects(projects))), { toNairobiTime: false }).projects;
    expect(again).toEqual(projects);
    expect(warnings.some(w => w.includes('re-fetch'))).toBe(true);
  });
  it('keeps saved starting charge (50%) instead of overwriting with the new default (80%)', () => {
    const p = importMuseExport(fx('saved-projects.json')).projects.find(x => x.name === 'HEAD OFFICE')!;
    expect(p.batteryStartSocPct).toBe(50);
  });
});

describe('PVGIS generation (Step 2)', () => {
  const ho = fx('head-office-pvgis.json');
  it('HEAD OFFICE monthly average days re-fetched from PVGIS match the yields Muse stored', () => {
    ho.monthlyDays.forEach((day: number[], m: number) => {
      const y = day.reduce((a: number, b: number) => a + b, 0);
      expect(Math.abs(y - ho.museMonthlyYield[m])).toBeLessThan(0.02);
    });
  });
  it('end to end: May design day, 20 kWp, logger average day (as Muse decoded it) -> 26.44 kWh drawn -> 8 units', () => {
    const p = importMuseExport(fx('saved-projects.json'), { toNairobiTime: false }).projects.find(x => x.name === 'HEAD OFFICE')!;
    const gen = { ...p.generation!, monthlyDays: ho.monthlyDays, annualDay: ho.monthlyDays[0] };
    const day = designDay(gen, 'worst', p.designMonth); // designMonth 4 = May
    const m = hourlyMatch(projectLoad(p, scheduleToHourly), day.kw, p.refKwp, p.trialKwp);
    expect(m.totals.deficit).toBeCloseTo(26.44, 2);
    expect(sizeBattery(m.totals.deficit, { ...BATTERY_DEFAULTS, marginPct: 25 }).units).toBe(8);
  });
  it('same project in Nairobi time (GMT+3): 28.20 kWh drawn -> 9 units', () => {
    const p = importMuseExport(fx('saved-projects.json')).projects.find(x => x.name === 'HEAD OFFICE')!;
    expect(p.loadSource!.utcOffsetHours).toBe(3);
    const m = hourlyMatch(projectLoad(p, scheduleToHourly), ho.monthlyDays[4], 10, 20);
    expect(m.totals.deficit).toBeCloseTo(28.2, 2);
    expect(loadStats(projectLoad(p, scheduleToHourly)).totalKwh).toBeCloseTo(48.24, 2);
    expect(sizeBattery(m.totals.deficit, { ...BATTERY_DEFAULTS, marginPct: 25 }).units).toBe(9);
  });
  it('logger shift keeps the logged energy (no hour lost except before logging started)', () => {
    const p = importMuseExport(fx('saved-projects.json'), { toNairobiTime: false }).projects.find(x => x.name === 'HEAD OFFICE')!;
    const before = (p.loadSource!.days as any[]).reduce((a, d) => a + d.hourlyKwh.reduce((x: number, y: number) => x + y, 0), 0);
    const after = (loggerToNairobi(p.loadSource!).days as any[]).reduce((a, d) => a + d.hourlyKwh.reduce((x: number, y: number) => x + y, 0), 0);
    expect(Math.abs(before - after)).toBeLessThan(0.01);
  });
  it('parses a PVGIS JSON response into local-time monthly days', () => {
    const s = fx('pvgis-sample.json');
    const g = parsePvgis(s, 0, 3, '2026-12-12T00:00:00Z');
    expect(g.radiationDb).toBe('PVGIS-SARAH2');
    expect(g.years).toBe('2005-2020');
    expect(g.elevation).toBe(1648);
    // 05:05 UTC = 08:05 Nairobi; Jan average of the 3 sample days at 08:00 local
    expect(g.monthlyDays![0][8]).toBeCloseTo((1382.9 + 1387.9 + 1367.4) / 3 / 1000, 6);
    expect(g.monthlyDays![0][5]).toBe(0);
  });
  it('bearing 0 (north) -> PVGIS aspect 180; 180 (south) -> 0; 90 (east) -> -90', () => {
    expect(Math.abs(bearingToAspect(0))).toBe(180);
    expect(bearingToAspect(180)).toBe(0);
    expect(bearingToAspect(90)).toBe(-90);
    expect(bearingToAspect(270)).toBe(90);
    expect(pvgisQuery({ lat: -1.3, lon: 36.8, refKwp: 10, lossPct: 14, tilt: 12, bearing: 0 })).toContain('peakpower=10');
  });
});

describe('Server function api/pvgis', () => {
  it('summarises PVGIS exactly like the engine', async () => {
    const api = await import('../../web/api/pvgis');
    const s = fx('pvgis-sample.json');
    const a = api.summarise(s, 0, 'x'), b = parsePvgis(s, 0, 3, 'x');
    expect(a.monthlyDays).toEqual(b.monthlyDays);
    expect(a.annualDay).toEqual(b.annualDay);
    expect(a.monthlyYield).toEqual(b.monthlyYield);
    expect(a.worstMonth).toBe(b.worstMonth);
    expect(api.aspectFromBearing(0)).toBe(bearingToAspect(0));
  });
  it('GET fetches PVGIS server-side and returns the small summary', async () => {
    const api = await import('../../web/api/pvgis');
    const orig = globalThis.fetch;
    let called = '';
    globalThis.fetch = (async (u: string) => { called = u; return new Response(JSON.stringify(fx('pvgis-sample.json'))); }) as any;
    try {
      const r = await api.GET(new Request('http://x/api/pvgis?lat=-1.30476&lon=36.83119&peakpower=10&loss=14&angle=12&bearing=0'));
      expect(r.status).toBe(200);
      const body = (await r.json()) as { monthlyDays: number[][] };
      expect(body.monthlyDays).toHaveLength(12);
      expect(called).toContain('v5_3/seriescalc');
      expect(called).toContain('aspect=180');
      expect(called).not.toContain('userhorizon');
      const bad = await api.GET(new Request('http://x/api/pvgis?lat=abc'));
      expect(bad.status).toBe(400);
    } finally { globalThis.fetch = orig; }
  });
  it('matches the engine horizon maths and sends obstacles as the user horizon', async () => {
    const api = await import('../../web/api/pvgis');
    const L = await import('../src/losses');
    const prof = Array.from({ length: 49 }, (_, i) => ({ A: -180 + i * 7.5, H_hor: Math.round(5 + 4 * Math.sin(i)) }));
    expect(api.terrainFrom(prof)).toEqual(L.terrainHorizon(prof));
    const obs = [{ name: 't', from: 340, to: 20, elev: 25 }];
    expect(api.withObstacles(api.terrainFrom(prof), api.parseObstacles('340:20:25')!)).toEqual(L.mergeHorizon(L.terrainHorizon(prof), obs));
    expect(api.parseObstacles('1:2:95')).toBeNull();
    const orig = globalThis.fetch;
    const calls: string[] = [];
    globalThis.fetch = (async (u: string) => {
      calls.push(u);
      if (u.includes('printhorizon')) return new Response(JSON.stringify({ outputs: { horizon_profile: prof } }));
      if (u.includes('PVcalc')) return new Response(JSON.stringify({ outputs: { totals: { fixed: { 'H(i)_y': u.includes('usehorizon=0') ? 2000 : 1950, l_aoi: -3, l_spec: 1.2, l_tg: -8, E_y: 14000 } } } }));
      return new Response(JSON.stringify(fx('pvgis-sample.json')));
    }) as any;
    try {
      const r = await api.GET(new Request('http://x/api/pvgis?lat=-1.3&lon=36.8&peakpower=10&loss=14&angle=12&bearing=0&obstacles=340:20:25'));
      const body = (await r.json()) as { inputShading: string };
      expect(body.inputShading).toBe('340:20:25');
      expect(calls.at(-1)).toContain('userhorizon=25');
      calls.length = 0;
      const l = await api.GET(new Request('http://x/api/pvgis?lat=-1.3&lon=36.8&peakpower=10&loss=14&angle=12&bearing=0&mode=losses'));
      const lb = (await l.json()) as Record<string, unknown>;
      expect(lb.hOpen).toBe(2000); expect(lb.hShaded).toBe(1950); expect(lb.eY).toBe(14000);
      expect((lb.horizon as number[]).length).toBe(48);
      expect(calls.filter(c => c.includes('PVcalc'))).toHaveLength(2);
    } finally { globalThis.fetch = orig; }
  });
});
