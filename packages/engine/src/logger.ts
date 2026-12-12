/**
 * Step 3c: data-logger load. Any instrument's interval data (Fluke, PEL, Megger, HIT or a CSV
 * export) becomes a list of {start time, Wh in the interval}; this turns it into hourly kWh per
 * logged day in Nairobi time (GMT+3), the average day, the peak day and the peak interval kW.
 */
import type { Hourly } from './load';
import type { LoadSource, LoggerDay } from './project';
import { NAIROBI_OFFSET_HOURS } from './project';

export interface IntervalRow { /** interval start, UTC epoch ms */ tMs: number; /** energy in the interval, Wh */ wh: number }

export interface LoggerMeta {
  kind: string; fileName?: string; instrument?: string; description?: string; sourceStream?: string; intervalSec?: number;
}

const pad = (n: number) => String(n).padStart(2, '0');
const localParts = (tMs: number, off: number) => {
  const d = new Date(tMs + off * 3600e3);
  return { date: `${d.getUTCFullYear()}-${pad(d.getUTCMonth() + 1)}-${pad(d.getUTCDate())}`, hour: d.getUTCHours(), minute: d.getUTCMinutes() };
};

/** Median spacing between consecutive interval starts, in seconds. */
export function medianIntervalSec(rows: IntervalRow[]): number {
  const diffs: number[] = [];
  for (let i = 1; i < rows.length; i++) { const d = (rows[i].tMs - rows[i - 1].tMs) / 1000; if (d > 0) diffs.push(d); }
  if (!diffs.length) return 0;
  diffs.sort((a, b) => a - b);
  return Math.round(diffs[Math.floor(diffs.length / 2)]);
}

/**
 * Average day = for each hour, the sum over all logged days ÷ number of logged days (partial days
 * count as days, as the Muse app did: 337.68 kWh ÷ 7 days = 48.24 kWh/day for Pamela Mwango).
 */
export function loggerFromIntervals(input: IntervalRow[], meta: LoggerMeta, utcOffset = NAIROBI_OFFSET_HOURS): LoadSource {
  const rows = input.filter(r => Number.isFinite(r.tMs) && Number.isFinite(r.wh)).sort((a, b) => a.tMs - b.tMs);
  if (!rows.length) throw new Error('No readings found in the file');
  const intervalSec = meta.intervalSec ?? medianIntervalSec(rows);
  const map = new Map<string, { kwh: number[]; seen: boolean[]; maxWh: number; maxAt: string }>();
  let peakWh = 0;
  for (const r of rows) {
    const { date, hour, minute } = localParts(r.tMs, utcOffset);
    let d = map.get(date);
    if (!d) map.set(date, (d = { kwh: new Array(24).fill(0), seen: new Array(24).fill(false), maxWh: -1, maxAt: '' }));
    if (r.wh > d.maxWh) { d.maxWh = r.wh; d.maxAt = `${pad(hour)}:${pad(minute)}`; }
    d.kwh[hour] += r.wh / 1000;
    d.seen[hour] = true;
    if (r.wh > peakWh) peakWh = r.wh;
  }
  const days: LoggerDay[] = [...map.entries()].sort(([a], [b]) => (a < b ? -1 : 1)).map(([date, d]) => ({
    date, hourlyKwh: d.kwh, hoursCovered: d.seen.filter(Boolean).length, totalKwh: d.kwh.reduce((a, b) => a + b, 0),
    ...(intervalSec > 0 ? { peakKw: (d.maxWh / 1000) * (3600 / intervalSec), peakAt: d.maxAt } : {})
  }));
  const n = days.length;
  const averageDay: Hourly = Array.from({ length: 24 }, (_, h) => days.reduce((a, d) => a + d.hourlyKwh[h], 0) / n);
  const totalKwh = days.reduce((a, d) => a + d.totalKwh!, 0);
  const peak = days.reduce((b, d) => (d.totalKwh! > b.totalKwh! ? d : b), days[0]);
  const first = localParts(rows[0].tMs, utcOffset), lastRow = rows[rows.length - 1];
  const last = localParts(lastRow.tMs + intervalSec * 1000, utcOffset);
  return {
    kind: meta.kind, fileName: meta.fileName, instrument: meta.instrument, description: meta.description, sourceStream: meta.sourceStream,
    startIso: `${first.date} ${pad(first.hour)}:${pad(first.minute)}`, endIso: `${last.date} ${pad(last.hour)}:${pad(last.minute)}`,
    timezoneName: utcOffset === NAIROBI_OFFSET_HOURS ? 'Africa/Nairobi' : `UTC${utcOffset >= 0 ? '+' : ''}${utcOffset}`, utcOffsetHours: utcOffset,
    intervalSec, days, daysLogged: n, totalKwh, avgKwhPerDay: totalKwh / n, averageDay,
    peakDayDate: peak.date, peakDayKwh: peak.totalKwh, peakKw: intervalSec > 0 ? (peakWh / 1000) * (3600 / intervalSec) : undefined,
    selectedDay: 'average'
  };
}

/** Wh in one interval from a reading in the given unit (energy per interval, or average power over it). */
export type ReadingUnit = 'Wh' | 'kWh' | 'W' | 'kW';
export function toWh(v: number, unit: ReadingUnit, intervalSec: number): number {
  switch (unit) {
    case 'Wh': return v;
    case 'kWh': return v * 1000;
    case 'W': return (v * intervalSec) / 3600;
    case 'kW': return (v * 1000 * intervalSec) / 3600;
  }
}

/** Windows FILETIME (100 ns ticks since 1601-01-01 UTC) to epoch ms. Accepts bigint, number or Date. */
export function filetimeToMs(v: unknown): number {
  if (v instanceof Date) return v.getTime();
  if (typeof v === 'bigint') return Number(v / 10000n) - 11644473600000;
  if (typeof v === 'number') return v > 1e16 ? v / 1e4 - 11644473600000 : v;
  return NaN;
}

/* ---------------- 24 values typed or pasted ---------------- */

/** Parse 24 hourly kWh values from pasted text (spaces, commas, tabs, semicolons or new lines). */
export function parseHourlyPaste(text: string): Hourly {
  const nums = text.replace(/(\d),(\d{1,2})(?!\d)/g, '$1.$2').split(/[\s,;]+/).filter(Boolean).map(Number);
  if (nums.some(n => !Number.isFinite(n))) throw new Error('Only numbers can be pasted');
  if (nums.length !== 24) throw new Error(`Paste exactly 24 values, one per hour from 00:00 to 23:00 (found ${nums.length})`);
  if (nums.some(n => n < 0)) throw new Error('Load values cannot be negative');
  return nums;
}

/* ---------------- CSV / text exports (PEL, Megger, HIT, Fluke CSV, others) ---------------- */

export interface CsvTable { header: string[]; rows: string[][]; delimiter: string }

export function parseCsv(text: string): CsvTable {
  const lines = text.replace(/^﻿/, '').split(/\r?\n/).filter(l => l.trim());
  if (lines.length < 2) throw new Error('The file has no data rows');
  const cands = [',', ';', '\t', '|'];
  const delimiter = cands.map(d => ({ d, n: lines.slice(0, 20).map(l => l.split(d).length) }))
    .filter(x => x.n[0] > 1).sort((a, b) => b.n.filter(v => v === b.n[0]).length - a.n.filter(v => v === a.n[0]).length || b.n[0] - a.n[0])[0]?.d ?? ',';
  const split = (l: string) => {
    const out: string[] = []; let cur = '', q = false;
    for (let i = 0; i < l.length; i++) {
      const c = l[i];
      if (c === '"') { if (q && l[i + 1] === '"') { cur += '"'; i++; } else q = !q; }
      else if (c === delimiter && !q) { out.push(cur.trim()); cur = ''; }
      else cur += c;
    }
    out.push(cur.trim());
    return out;
  };
  const all = lines.map(split);
  // header = first row that has a cell parseable as a time in the row below it
  let hi = 0;
  for (let i = 0; i < Math.min(all.length - 1, 30); i++) if (all[i + 1].some((_, c) => Number.isFinite(rowTime(all[i + 1], c)))) { hi = i; break; }
  return { header: all[hi], rows: all.slice(hi + 1).filter(r => r.length >= all[hi].length - 1), delimiter };
}

/**
 * Timestamp text to UTC epoch ms. Text without a zone is taken as local time at utcOffset
 * (Nairobi by default). Day-first (dd/mm/yyyy) unless dayFirst is false. Excel serial days accepted.
 */
export function parseTimestamp(s: string, dayFirst = true, utcOffset = NAIROBI_OFFSET_HOURS): number {
  const t = s.trim();
  if (!t) return NaN;
  if (/^\d{5}(\.\d+)?$/.test(t)) return Math.round((Number(t) - 25569) * 86400e3) - utcOffset * 3600e3;
  if (/[zZ]$|[+-]\d{2}:?\d{2}$/.test(t) && /^\d{4}-\d{2}-\d{2}/.test(t)) return Date.parse(t);
  let m = t.match(/^(\d{4})[-/.](\d{1,2})[-/.](\d{1,2})[ T](\d{1,2}):(\d{2})(?::(\d{2}(?:\.\d+)?))?\s*(AM|PM)?$/i);
  let y: number, mo: number, d: number;
  if (m) { y = +m[1]; mo = +m[2]; d = +m[3]; }
  else {
    m = t.match(/^(\d{1,2})[-/.](\d{1,2})[-/.](\d{2,4})[ T,]+(\d{1,2}):(\d{2})(?::(\d{2}(?:\.\d+)?))?\s*(AM|PM)?$/i);
    if (!m) return NaN;
    y = +m[3] < 100 ? 2000 + +m[3] : +m[3];
    [d, mo] = dayFirst ? [+m[1], +m[2]] : [+m[2], +m[1]];
  }
  let hh = +m[4];
  if (m[7]) { const pm = m[7].toUpperCase() === 'PM'; if (hh === 12) hh = pm ? 12 : 0; else if (pm) hh += 12; }
  if (mo < 1 || mo > 12 || d < 1 || d > 31 || hh > 23) return NaN;
  return Date.UTC(y, mo - 1, d, hh, +m[5], m[6] ? +m[6] : 0) - utcOffset * 3600e3;
}

/** Time from a row: one cell, or a date cell followed by a separate time-of-day cell (as PEL and others export). */
export function rowTime(r: string[], c: number, dayFirst = true, utcOffset = NAIROBI_OFFSET_HOURS): number {
  const one = parseTimestamp(r[c] ?? '', dayFirst, utcOffset);
  if (Number.isFinite(one)) return one;
  const next = (r[c + 1] ?? '').trim();
  if (/^\d{1,2}:\d{2}(:\d{2}(\.\d+)?)?(\s*(AM|PM))?$/i.test(next)) return parseTimestamp(`${(r[c] ?? '').trim()} ${next}`, dayFirst, utcOffset);
  return NaN;
}

/** Guess which columns hold the time and the reading, and the reading's unit. */
export function guessCsvColumns(t: CsvTable): { timeCol: number; valueCol: number; unit: ReadingUnit } {
  const sample = t.rows.slice(0, 50);
  const timeCol = Math.max(0, t.header.findIndex((_, c) => sample.filter(r => Number.isFinite(rowTime(r, c))).length > sample.length * 0.8));
  const split = !Number.isFinite(parseTimestamp(sample[0]?.[timeCol] ?? ''));
  const numeric = (c: number) => sample.filter(r => r[c] != null && r[c] !== '' && Number.isFinite(Number(r[c].replace(',', '.')))).length > sample.length * 0.8;
  const score = (h: string) => {
    const s = h.toLowerCase();
    if (/(energy|kwh|wh|ep\+|consum)/.test(s) && /(total|tot|sum|3p|import|active|ep)/.test(s)) return 5;
    if (/(energy|kwh|\bwh\b|ep\+)/.test(s)) return 4;
    if (/(p_?tot|ptot|p total|total.*(active )?power|active power.*total|^p$|kw|power)/.test(s) && !/(reactive|apparent|factor|var\b|va\b)/.test(s)) return 3;
    return 0;
  };
  const cands = t.header.map((h, c) => ({ c, s: score(h) })).filter(x => x.c !== timeCol && !(split && x.c === timeCol + 1) && numeric(x.c)).sort((a, b) => b.s - a.s);
  const valueCol = cands[0]?.c ?? (timeCol === 0 ? (split ? 2 : 1) : 0);
  const h = (t.header[valueCol] ?? '').toLowerCase();
  const unit: ReadingUnit = /kwh/.test(h) ? 'kWh' : /wh/.test(h) ? 'Wh' : /kw/.test(h) ? 'kW' : /energy/.test(h) ? 'kWh' : 'W';
  return { timeCol, valueCol, unit };
}

/** CSV rows to intervals. Energy columns that only ever grow are treated as meter readings (differences used). */
export function csvToIntervals(t: CsvTable, o: { timeCol: number; valueCol: number; unit: ReadingUnit; dayFirst?: boolean; utcOffset?: number }): { rows: IntervalRow[]; intervalSec: number; cumulative: boolean; skipped: number } {
  let skipped = 0;
  const pts: { tMs: number; v: number }[] = [];
  for (const r of t.rows) {
    const tMs = rowTime(r, o.timeCol, o.dayFirst ?? true, o.utcOffset ?? NAIROBI_OFFSET_HOURS);
    const v = Number((r[o.valueCol] ?? '').replace(/\s/g, '').replace(',', '.'));
    if (!Number.isFinite(tMs) || !Number.isFinite(v) || (r[o.valueCol] ?? '') === '') { skipped++; continue; }
    pts.push({ tMs, v });
  }
  pts.sort((a, b) => a.tMs - b.tMs);
  const intervalSec = medianIntervalSec(pts.map(p => ({ tMs: p.tMs, wh: 0 })));
  const energy = o.unit === 'Wh' || o.unit === 'kWh';
  let cumulative = false;
  if (energy && pts.length > 10) {
    // a meter register only grows and starts far above one interval's energy
    const steps = pts.slice(1).map((p, i) => p.v - pts[i].v);
    const sorted = [...steps].sort((a, b) => a - b), med = sorted[Math.floor(sorted.length / 2)];
    cumulative = steps.every(d => d >= 0) && med > 0 && pts[0].v > 10 * med;
  }
  const rows: IntervalRow[] = cumulative
    ? pts.slice(1).map((p, i) => ({ tMs: pts[i].tMs, wh: toWh(p.v - pts[i].v, o.unit, intervalSec) }))
    : pts.map(p => ({ tMs: p.tMs, wh: toWh(p.v, o.unit, intervalSec) }));
  return { rows, intervalSec, cumulative, skipped };
}
