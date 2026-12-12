import { worstMonth, type Generation } from '@solarsage/engine';

/** Built-in PVGIS table: 47 Kenyan county HQs, 1 kWp, 12° tilt facing north, 14% loss, Nairobi time. */
export const TABLE = { kwp: 1, tilt: 12, bearing: 0, lossPct: 14 };
/** Beyond this distance the nearest stored site is not used. */
export const MAX_KM = 150;

interface Site { name: string; lat: number; lon: number; w: number[][] }
interface Table { years: string; db: string; startHour: number; sites: Site[] }

export function km(aLat: number, aLon: number, bLat: number, bLon: number) {
  const r = Math.PI / 180, dLat = (bLat - aLat) * r, dLon = (bLon - aLon) * r;
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(aLat * r) * Math.cos(bLat * r) * Math.sin(dLon / 2) ** 2;
  return 2 * 6371 * Math.asin(Math.sqrt(h));
}

const DAYS = [31, 28.25, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];

/** Generation from the nearest stored county site, or null if none within MAX_KM. Loaded lazily. */
export async function offlineGeneration(lat: number, lon: number): Promise<Generation | null> {
  const t = (await import('./data/kenya-pvgis.json')).default as Table;
  const sites = t.sites;
  let best: Site | null = null, bestKm = Infinity;
  for (const s of sites) { const d = km(lat, lon, s.lat, s.lon); if (d < bestKm) { bestKm = d; best = s; } }
  if (!best || bestKm > MAX_KM) return null;
  const monthlyDays = best.w.map(r => Array.from({ length: 24 }, (_, h) => (r[h - t.startHour] ?? 0) / 1000));
  const total = DAYS.reduce((a, b) => a + b, 0);
  const annualDay = Array.from({ length: 24 }, (_, h) => monthlyDays.reduce((a, r, m) => a + r[h] * DAYS[m], 0) / total);
  const monthlyYield = monthlyDays.map(r => r.reduce((a, b) => a + b, 0));
  return {
    source: 'offline-table', inputLat: best.lat, inputLon: best.lon, inputTilt: TABLE.tilt, inputBearing: TABLE.bearing, inputLossPct: TABLE.lossPct,
    inputPeakKwp: TABLE.kwp, radiationDb: t.db, years: t.years, fetchedAt: '2026-12-12T00:00:00Z',
    monthlyDays, annualDay, monthlyYield, worstMonth: worstMonth(monthlyYield), storedSite: best.name, storedKm: Math.round(bestKm)
  };
}
