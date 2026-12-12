/**
 * Step 2: PVGIS hourly generation. PVGIS blocks direct browser calls (no CORS), so the
 * request goes through our server function; this module builds the request and turns
 * the response into the 12 monthly average days the sizing uses, with full metadata.
 */
import { Generation, worstMonth } from './match';

export const NAIROBI_UTC_OFFSET = 3; // Amos: use Nairobi time, GMT+3

export interface PvgisRequest { lat: number; lon: number; refKwp: number; lossPct: number; tilt: number; bearing: number; version?: 'v5_2' | 'v5_3' }

/**
 * Bearing is compass degrees (0 = north, 180 = south). PVGIS "aspect" is 0 = south,
 * 90 = west, -90 = east, ±180 = north, so aspect = bearing − 180, wrapped into −180..180.
 */
export function bearingToAspect(bearing: number): number {
  let a = (((bearing - 180) % 360) + 360) % 360;
  if (a > 180) a -= 360;
  return a;
}

export function pvgisQuery(r: PvgisRequest): string {
  const p = new URLSearchParams({
    lat: String(r.lat), lon: String(r.lon), peakpower: String(r.refKwp), loss: String(r.lossPct),
    angle: String(r.tilt), aspect: String(bearingToAspect(r.bearing)),
    pvcalculation: '1', pvtechchoice: 'crystSi', mountingplace: 'free', usehorizon: '1', outputformat: 'json'
  });
  return `${r.version ?? 'v5_3'}/seriescalc?${p}`;
}

export function validCoords(lat: unknown, lon: unknown): boolean {
  return typeof lat === 'number' && typeof lon === 'number' && isFinite(lat) && isFinite(lon) && Math.abs(lat) <= 90 && Math.abs(lon) <= 180 && !(lat === 0 && lon === 0);
}

interface PvgisJson {
  inputs: {
    location: { latitude: number; longitude: number; elevation?: number };
    meteo_data: { radiation_db?: string; meteo_db?: string; year_min?: number; year_max?: number; use_horizon?: boolean; horizon_db?: string };
    mounting_system: { fixed?: { slope?: { value: number }; azimuth?: { value: number } } };
    pv_module: { technology?: string; peak_power: number; system_loss: number };
  };
  outputs: { hourly: { time: string; P: number }[] };
}

/** "20050101:0010" (UTC) -> [month 0-11, hour 0-23] in local time */
export function localMonthHour(time: string, utcOffset: number): [number, number] {
  const t = Date.UTC(+time.slice(0, 4), +time.slice(4, 6) - 1, +time.slice(6, 8), +time.slice(9, 11), +time.slice(11, 13)) + utcOffset * 3600e3;
  const d = new Date(t);
  return [d.getUTCMonth(), d.getUTCHours()];
}

/** Average day per month (kW at each local hour) plus the annual-average day. */
export function parsePvgis(json: unknown, bearing: number, utcOffset = NAIROBI_UTC_OFFSET, fetchedAt = new Date().toISOString()): Generation {
  const j = json as PvgisJson;
  if (!j?.outputs?.hourly?.length || !j.inputs) throw new Error('PVGIS response has no hourly data');
  const sum = Array.from({ length: 12 }, () => new Array<number>(24).fill(0));
  const cnt = Array.from({ length: 12 }, () => new Array<number>(24).fill(0));
  for (const row of j.outputs.hourly) {
    if (typeof row.P !== 'number') throw new Error('PVGIS response has no PV power (P) column');
    const [m, h] = localMonthHour(row.time, utcOffset);
    sum[m][h] += row.P / 1000; // W -> kW
    cnt[m][h]++;
  }
  const monthlyDays = sum.map((r, m) => r.map((v, h) => (cnt[m][h] ? v / cnt[m][h] : 0)));
  const daysPerMonth = cnt.map(r => Math.max(...r)); // samples per hour slot = days in month × years
  const totalDays = daysPerMonth.reduce((a, b) => a + b, 0);
  const annualDay = Array.from({ length: 24 }, (_, h) => monthlyDays.reduce((a, r, m) => a + r[h] * daysPerMonth[m], 0) / totalDays);
  const monthlyYield = monthlyDays.map(r => r.reduce((a, b) => a + b, 0));
  const i = j.inputs, md = i.meteo_data;
  return {
    source: 'pvgis',
    inputLat: i.location.latitude, inputLon: i.location.longitude, elevation: i.location.elevation,
    inputTilt: i.mounting_system.fixed?.slope?.value ?? NaN, inputBearing: bearing,
    inputLossPct: i.pv_module.system_loss, inputPeakKwp: i.pv_module.peak_power,
    radiationDb: md.radiation_db, meteoDb: md.meteo_db,
    years: md.year_min && md.year_max ? `${md.year_min}-${md.year_max}` : undefined,
    fetchedAt, monthlyDays, annualDay, monthlyYield, worstMonth: worstMonth(monthlyYield),
    // extra metadata kept with the project
    ...({ inputAspect: i.mounting_system.fixed?.azimuth?.value, horizonData: md.use_horizon ? (md as { horizon_data?: string }).horizon_data ?? md.horizon_db ?? 'DEM-calculated' : 'none', moduleTech: i.pv_module.technology, utcOffset } as object)
  };
}
