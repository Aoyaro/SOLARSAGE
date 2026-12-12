import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import * as CFB from 'cfb';
import { parquetWriteBuffer } from 'hyparquet-writer';
import {
  importMuseExport, loggerFromIntervals, parseHourlyPaste, parseCsv, guessCsvColumns, csvToIntervals, parseTimestamp,
  type LoggerDay, type IntervalRow
} from '../src';
import { readFlukeFel } from '../src/fluke';

const saved = JSON.parse(readFileSync(new URL('../fixtures/saved-projects.json', import.meta.url), 'utf8'));
const museHead = importMuseExport(saved, { toNairobiTime: false }).projects.find(p => p.name === 'HEAD OFFICE')!.loadSource!;
const nairobiHead = importMuseExport(saved).projects.find(p => p.name === 'HEAD OFFICE')!.loadSource!;

/** 5-minute rows rebuilt from Muse's hourly data (decoded at UTC+1): each hour split into 12 equal parts. */
function rowsFromMuse(): IntervalRow[] {
  const rows: IntervalRow[] = [];
  for (const d of museHead.days as LoggerDay[]) {
    const [y, m, dd] = d.date.split('-').map(Number);
    d.hourlyKwh.forEach((kwh, h) => {
      if (kwh <= 0) return;
      for (let k = 0; k < 12; k++) rows.push({ tMs: Date.UTC(y, m - 1, dd, h, k * 5) - 1 * 3600e3, wh: (kwh * 1000) / 12 });
    });
  }
  return rows;
}

const close = (a: number[], b: number[], tol = 1e-6) => a.forEach((v, i) => expect(v).toBeCloseTo(b[i], -Math.log10(tol)));

describe('Logger intervals to hourly load (Nairobi time)', () => {
  it('Pamela Mwango: 337.68 kWh over 7 days = 48.24 kWh/day, same as the Muse data moved to Nairobi time', () => {
    const s = loggerFromIntervals(rowsFromMuse(), { kind: 'test' });
    expect(s.daysLogged).toBe(7);
    expect(s.totalKwh!).toBeCloseTo(337.68, 1);
    expect(s.avgKwhPerDay!).toBeCloseTo(48.24, 2);
    expect(s.intervalSec).toBe(300);
    close(s.averageDay, nairobiHead.averageDay, 1e-3);
    const days = s.days as LoggerDay[], ref = nairobiHead.days as LoggerDay[];
    expect(days.map(d => d.date)).toEqual(ref.map(d => d.date));
    days.forEach((d, i) => close(d.hourlyKwh, ref[i].hourlyKwh, 1e-3));
    expect(s.peakDayDate).toBe(nairobiHead.peakDayDate);
    expect(s.timezoneName).toBe('Africa/Nairobi');
  });
});

describe('Fluke .fel container', () => {
  it('reads the 5-minute demand stream from an OLE file with parquet inside', async () => {
    const rows = rowsFromMuse();
    const toFiletime = (ms: number) => (BigInt(ms) + 11644473600000n) * 10000n;
    const pq = parquetWriteBuffer({ columnData: [
      { name: 'timestamp_start', data: rows.map(r => toFiletime(r.tMs)), type: 'INT64' },
      { name: 'timestamp_end', data: rows.map(r => toFiletime(r.tMs + 300e3)), type: 'INT64' },
      { name: 'energy_active_total', data: rows.map(r => r.wh), type: 'DOUBLE' },
      { name: 'voltage_rms_an', data: rows.map(() => 241), type: 'DOUBLE' }
    ] });
    const doc = CFB.utils.cfb_new();
    CFB.utils.cfb_add(doc, 'project.xml', new TextEncoder().encode('<Project><Description>PAMELA MWANGO</Description><Instrument>FLUKE 1734</Instrument><SerialNumber>60593502</SerialNumber></Project>'));
    CFB.utils.cfb_add(doc, 'session#1/session#1_71.parquet', new Uint8Array(pq));
    const fel = CFB.write(doc, { type: 'array' }) as unknown as number[];
    const { source } = await readFlukeFel(Uint8Array.from(fel), 'ES.121.fel');
    expect(source.instrument).toBe('FLUKE 1734 SN 60593502');
    expect(source.description).toBe('PAMELA MWANGO');
    expect(source.totalKwh!).toBeCloseTo(337.68, 1);
    expect(source.avgKwhPerDay!).toBeCloseTo(48.24, 2);
    close(source.averageDay, nairobiHead.averageDay, 1e-3);
  });

  it('refuses a file that is not an OLE container', async () => {
    await expect(readFlukeFel(new TextEncoder().encode('time,kWh\n'), 'x.csv')).rejects.toThrow(/not a Fluke/);
  });
});

describe('Typed and CSV load', () => {
  it('pastes 24 values from a spreadsheet column or a row', () => {
    const v = Array.from({ length: 24 }, (_, h) => (h % 5) + 0.5);
    expect(parseHourlyPaste(v.join('\n'))).toEqual(v);
    expect(parseHourlyPaste(v.join('\t'))).toEqual(v);
    expect(() => parseHourlyPaste('1 2 3')).toThrow(/exactly 24/);
  });

  it('reads day-first Nairobi timestamps', () => {
    expect(parseTimestamp('08/10/2026 13:05')).toBe(Date.UTC(2026, 9, 8, 10, 5));
    expect(parseTimestamp('2026-10-08 13:05:00')).toBe(Date.UTC(2026, 9, 8, 10, 5));
    expect(parseTimestamp('10/08/2026 1:05 PM', false)).toBe(Date.UTC(2026, 9, 8, 10, 5));
  });

  it('CSV with average power (W) per 10 minutes: one hour at 6 kW = 6 kWh', () => {
    const lines = ['Date/Time;P total (W);PF'];
    for (let k = 0; k < 6; k++) lines.push(`08/10/2026 13:${k}0:00;6000;0,9`);
    const t = parseCsv(lines.join('\n'));
    const g = guessCsvColumns(t);
    expect(g).toEqual({ timeCol: 0, valueCol: 1, unit: 'W' });
    const r = csvToIntervals(t, g);
    expect(r.intervalSec).toBe(600);
    const s = loggerFromIntervals(r.rows, { kind: 'csv' });
    expect(s.days.length).toBe(1);
    expect((s.days[0] as LoggerDay).hourlyKwh[13]).toBeCloseTo(6, 6);
    expect(s.peakKw!).toBeCloseTo(6, 6);
    expect((s.days[0] as LoggerDay).peakKw!).toBeCloseTo(6, 6);
    expect((s.days[0] as LoggerDay).peakAt).toBe('13:00');
  });

  it('CSV with date and time in separate columns (PEL style)', () => {
    const lines = ['Date;Time;P total (W);PF'];
    for (let k = 0; k < 6; k++) lines.push(`08/10/2026;13:${k}0:00;3000;0,9`);
    const t = parseCsv(lines.join('\n'));
    const g = guessCsvColumns(t);
    expect(g).toEqual({ timeCol: 0, valueCol: 2, unit: 'W' });
    const s = loggerFromIntervals(csvToIntervals(t, g).rows, { kind: 'csv' });
    expect((s.days[0] as LoggerDay).hourlyKwh[13]).toBeCloseTo(3, 6);
  });

  it('CSV meter register (kWh only ever grows) uses the differences', () => {
    const lines = ['Timestamp,Energy import kWh'];
    for (let k = 0; k <= 24; k++) lines.push(`2026-10-08 ${String(Math.floor(k * 15 / 60) + 8).padStart(2, '0')}:${String((k * 15) % 60).padStart(2, '0')},${(15230 + k * 0.5).toFixed(2)}`);
    const t = parseCsv(lines.join('\n'));
    const g = guessCsvColumns(t);
    expect(g.unit).toBe('kWh');
    const r = csvToIntervals(t, g);
    expect(r.cumulative).toBe(true);
    const s = loggerFromIntervals(r.rows, { kind: 'csv' });
    expect(s.totalKwh!).toBeCloseTo(12, 6);
    expect(s.peakKw!).toBeCloseTo(2, 6);
  });
});

describe('Muse logger moved to Nairobi time', () => {
  it('shifts the logged period and marks the first and last days as partial', () => {
    expect(nairobiHead.startIso).toBe('2026-10-08 02:36');
    expect(nairobiHead.endIso).toBe('2026-10-14 21:35');
    const d = nairobiHead.days as LoggerDay[];
    expect(d[0].hoursCovered).toBe(22);
    expect(d[1].hoursCovered).toBe(24);
  });
});

import { steadyStateWalk, BATTERY_DEFAULTS, hourlyMatch, projectLoad, scheduleToHourly } from '../src';
describe('Battery charge carried over from the previous day', () => {
  it('midnight charge equals the end-of-day charge, and nothing is unmet for HEAD OFFICE May at 20 kWp, 9 units', () => {
    const p = importMuseExport(saved).projects.find(x => x.name === 'HEAD OFFICE')!;
    const pv = JSON.parse(readFileSync(new URL('../fixtures/head-office-pvgis.json', import.meta.url), 'utf8'));
    const m = hourlyMatch(projectLoad(p, scheduleToHourly), pv.monthlyDays[4], 10, 20);
    expect(m.totals.deficit).toBeCloseTo(28.20, 2);
    const w = steadyStateWalk(m.deficit, m.surplus, 9 * 5.12, BATTERY_DEFAULTS);
    expect(w.steps[0].startKwh / (9 * 5.12) * 100).toBeCloseTo(w.steps[23].socPct, 5);
    expect(w.unmetKwh).toBe(0);
  });
  it('an undersized bank settles with load unmet every day instead of drifting', () => {
    const deficit = new Array(24).fill(0).map((_, h) => (h < 6 || h > 18 ? 2 : 0));
    const surplus = new Array(24).fill(0).map((_, h) => (h >= 10 && h <= 14 ? 1 : 0));
    const w = steadyStateWalk(deficit, surplus, 10, BATTERY_DEFAULTS);
    expect(w.unmetKwh).toBeGreaterThan(0);
    expect(w.startSocPct).toBeCloseTo(w.steps[23].socPct, 5);
  });
});

import { socWalk } from '../src';
describe('Charging cap', () => {
  it('2 × 5.12 kWh at 0.5 C stores at most 5.12 kWh in an hour; 8 kWh surplus → 5.12 stored, rest not stored', () => {
    const surplus = new Array(24).fill(0); surplus[12] = 8;
    const w = socWalk(new Array(24).fill(0), surplus, 10.24, { ...BATTERY_DEFAULTS, startSocPct: 10 });
    expect(w.steps[12].charged).toBeCloseTo(5.12, 6);
    expect(w.cappedKwh).toBeCloseTo(8 - 5.12 / 0.95, 6);
  });
  it('with the C-rate check off, only room in the bank limits charging', () => {
    const surplus = new Array(24).fill(0); surplus[12] = 8;
    const w = socWalk(new Array(24).fill(0), surplus, 10.24, { ...BATTERY_DEFAULTS, startSocPct: 10, applyCRate: false });
    expect(w.steps[12].charged).toBeCloseTo(7.6, 6);
    expect(w.cappedKwh).toBe(0);
  });
  it('an inverter charge rating below bank × C-rate is the limit', () => {
    const surplus = new Array(24).fill(0); surplus[12] = 8;
    const w = socWalk(new Array(24).fill(0), surplus, 46.08, { ...BATTERY_DEFAULTS, startSocPct: 10, maxChargeKw: 4.8 });
    expect(w.chargeLimitKw).toBe(4.8);
    expect(w.steps[12].charged).toBeCloseTo(4.8, 6);
  });
});

import { refillCheck, minKwpForRefill } from '../src';
describe('Solar refill check', () => {
  it('HEAD OFFICE July: 10 kWp cannot refill the bank, 20 kWp can; the minimum lies between', () => {
    const p = importMuseExport(saved).projects.find(x => x.name === 'HEAD OFFICE')!;
    const pv = JSON.parse(readFileSync(new URL('../fixtures/head-office-pvgis.json', import.meta.url), 'utf8'));
    const load = projectLoad(p, scheduleToHourly);
    const m10 = hourlyMatch(load, pv.monthlyDays[6], 10, 10), m20 = hourlyMatch(load, pv.monthlyDays[6], 10, 20);
    expect(refillCheck(m10.deficit, m10.surplus, BATTERY_DEFAULTS).pass).toBe(false);
    expect(refillCheck(m20.deficit, m20.surplus, BATTERY_DEFAULTS).pass).toBe(true);
    const k = minKwpForRefill(load, pv.monthlyDays[6], 10, BATTERY_DEFAULTS)!;
    expect(k).toBeGreaterThan(10); expect(k).toBeLessThan(20);
    const mk = hourlyMatch(load, pv.monthlyDays[6], 10, k);
    expect(refillCheck(mk.deficit, mk.surplus, BATTERY_DEFAULTS).pass).toBe(true);
  });
});

import { dischargeStretchCheck, sizeBattery } from '../src';
describe('Discharge stretch check', () => {
  it('HEAD OFFICE July 18 kWp: stretch 17:00 to 09:00, 7 units pass, 4 units fail', () => {
    const p = importMuseExport(saved).projects.find(x => x.name === 'HEAD OFFICE')!;
    const pv = JSON.parse(readFileSync(new URL('../fixtures/head-office-pvgis.json', import.meta.url), 'utf8'));
    const m = hourlyMatch(projectLoad(p, scheduleToHourly), pv.monthlyDays[6], 10, 18);
    const b = { ...BATTERY_DEFAULTS, marginPct: 0 };
    expect(sizeBattery(m.totals.deficit, b).units).toBe(7);
    const run = (u: number) => { const w = steadyStateWalk(m.deficit, m.surplus, u * 5.12, b); return dischargeStretchCheck(m.deficit, m.surplus, w.steps, u * 5.12, b); };
    const c7 = run(7), c4 = run(4);
    expect([c7.startHour, c7.endHour, c7.hours]).toEqual([17, 9, 16]);
    expect(c7.neededKwh).toBeCloseTo(m.totals.deficit, 6);
    expect(c7.pass).toBe(true); expect(c4.pass).toBe(false);
  });
});

import { unitsWithCRate } from '../src';
describe('Units with the C-rate check on', () => {
  it('a slow C-rate adds units for discharge; a fast one leaves the energy units', () => {
    const deficit: number[] = new Array(24).fill(0).map((_, h) => (h < 7 || h > 18 ? 1.5 : 0)); deficit[19] = 8;
    const surplus = new Array(24).fill(0).map((_, h) => (h >= 9 && h <= 15 ? 6 : 0));
    const b = { ...BATTERY_DEFAULTS, marginPct: 0 };
    const fast = unitsWithCRate(deficit, surplus, 8, { ...b, cRate: 1 });
    expect(fast.units).toBe(fast.energy);
    const slow = unitsWithCRate(deficit, surplus, 8, { ...b, cRate: 0.1 });
    expect(slow.discharge).toBe(Math.ceil(8 / 0.512));
    expect(slow.units).toBeGreaterThan(slow.energy);
    expect(slow.reason).toBe('discharge');
  });
});
