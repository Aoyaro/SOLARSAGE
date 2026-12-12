/**
 * Fluke Energy Analyze Plus project file (.fel, sometimes renamed .xls). It is an OLE2 compound
 * document, not Excel. Inside: project.xml (metadata) and session#N/session#N_71.parquet (5-minute
 * demand, energy_active_total = Wh per interval, timestamp_start = Windows FILETIME UTC).
 * Fallback: session#N_70.parquet (10-second trend, power_rms_active_total_avg in W).
 * Only the timestamp and total-energy columns are read; the other ~180 columns are skipped.
 */
import * as CFB from 'cfb';
import { parquetReadObjects } from 'hyparquet';
import { compressors } from 'hyparquet-compressors';
import { filetimeToMs, loggerFromIntervals, toWh, type IntervalRow } from './logger';
import type { LoadSource } from './project';

export interface FlukeResult { source: LoadSource; notes: string[] }

const text = (c: Uint8Array | number[] | undefined) => (c ? new TextDecoder('utf-8').decode(c instanceof Uint8Array ? c : Uint8Array.from(c)) : '');
const bytes = (c: Uint8Array | number[]) => (c instanceof Uint8Array ? c : Uint8Array.from(c));
const tag = (xml: string, ...names: string[]) => {
  for (const n of names) { const m = xml.match(new RegExp(`<${n}[^>]*>([^<]{1,200})</${n}>`, 'i')) ?? xml.match(new RegExp(`${n}="([^"]{1,200})"`, 'i')); if (m) return m[1].trim(); }
  return undefined;
};

export function isOleFile(buf: Uint8Array): boolean {
  const sig = [0xd0, 0xcf, 0x11, 0xe0, 0xa1, 0xb1, 0x1a, 0xe1];
  return sig.every((b, i) => buf[i] === b);
}

export async function readFlukeFel(data: ArrayBuffer | Uint8Array, fileName?: string): Promise<FlukeResult> {
  const buf = data instanceof Uint8Array ? data : new Uint8Array(data);
  if (!isOleFile(buf)) throw new Error('This is not a Fluke Energy Analyze project file (.fel)');
  const cfb = CFB.read(buf, { type: 'array' });
  const entries = cfb.FullPaths.map((path, i) => ({ path, file: cfb.FileIndex[i] })).filter(e => e.file.type === 2 && e.file.content);
  const find = (re: RegExp) => entries.filter(e => re.test(e.path));
  const notes: string[] = [];

  const projectXml = text(find(/project\.xml$/i)[0]?.file.content as Uint8Array | undefined);
  const sessionText = text(find(/session#?\d*\.fel$/i)[0]?.file.content as Uint8Array | undefined).replace(/[^\x20-\x7e]+/g, ' ');
  const all = `${projectXml} ${sessionText}`;
  const model = all.match(/FLUKE\s*-?\s*\d{3,4}[A-Z]*/i)?.[0].toUpperCase().replace(/\s+/g, ' ');
  const serial = tag(all, 'SerialNumber', 'Serial', 'InstrumentSerial') ?? all.match(/\b(?:SN|S\/N|Serial)[:\s#]*([0-9]{6,})/i)?.[1];
  const instrument = [model ?? 'Fluke', serial ? `SN ${serial}` : ''].filter(Boolean).join(' ');
  const description = tag(projectXml, 'Description', 'Comment', 'Name', 'ProjectName');

  let rows: IntervalRow[] = [], sourceStream = '', intervalSec: number | undefined;
  const demand = find(/_71\.parquet$/i)[0];
  if (demand) {
    const file = bytes(demand.file.content as Uint8Array).slice().buffer;
    const recs = await parquetReadObjects({ file, columns: ['timestamp_start', 'energy_active_total'], compressors });
    rows = recs.map(r => ({ tMs: filetimeToMs(r.timestamp_start), wh: Number(r.energy_active_total) }));
    sourceStream = `${demand.path.replace(/^Root Entry\//, '')} (demand, energy_active_total)`;
  } else {
    const trend = find(/_70\.parquet$/i)[0];
    if (!trend) throw new Error('No logged data found in this Fluke file (no _71 or _70 parquet stream)');
    const file = bytes(trend.file.content as Uint8Array).slice().buffer;
    const recs = await parquetReadObjects({ file, columns: ['timestamp_start', 'timestamp_end', 'power_rms_active_total_avg'], compressors });
    rows = recs.map(r => {
      const t0 = filetimeToMs(r.timestamp_start), t1 = filetimeToMs(r.timestamp_end);
      return { tMs: t0, wh: toWh(Number(r.power_rms_active_total_avg), 'W', (t1 - t0) / 1000) };
    });
    sourceStream = `${trend.path.replace(/^Root Entry\//, '')} (trend, power_rms_active_total_avg)`;
    notes.push('This file has no 5-minute demand data, so energy was worked out from the 10-second average power.');
  }
  const source = loggerFromIntervals(rows, { kind: 'fluke-fel', fileName, instrument, description, sourceStream, intervalSec });
  return { source, notes };
}
