/**
 * Vercel function: GET /api/pvgis?lat=&lon=&peakpower=&loss=&angle=&bearing=[&version=v5_2|v5_3]
 *
 * PVGIS blocks browser calls and returns ~16 years of hourly rows (tens of MB). This fetches it
 * server-side and returns only what the sizing needs: the 12 monthly average days (kW by Nairobi
 * hour, GMT+3), the annual-average day, monthly yields and the PVGIS metadata (a few KB).
 * Self-contained on purpose (no imports) so it deploys anywhere; a test checks it agrees with
 * the engine's parsePvgis.
 */
const PVGIS = 'https://re.jrc.ec.europa.eu/api/';
const OFFSET = 3; // Nairobi, GMT+3

export function aspectFromBearing(b: number) { let a = (((b - 180) % 360) + 360) % 360; if (a > 180) a -= 360; return a; }

export function summarise(j: any, bearing: number, fetchedAt: string) {
  const sum = Array.from({ length: 12 }, () => new Array<number>(24).fill(0));
  const cnt = Array.from({ length: 12 }, () => new Array<number>(24).fill(0));
  for (const row of j.outputs.hourly as { time: string; P: number }[]) {
    const t = row.time;
    const d = new Date(Date.UTC(+t.slice(0, 4), +t.slice(4, 6) - 1, +t.slice(6, 8), +t.slice(9, 11), +t.slice(11, 13)) + OFFSET * 3600e3);
    const m = d.getUTCMonth(), h = d.getUTCHours();
    sum[m][h] += row.P / 1000; cnt[m][h]++;
  }
  const monthlyDays = sum.map((r, m) => r.map((v, h) => (cnt[m][h] ? v / cnt[m][h] : 0)));
  const daysPer = cnt.map(r => Math.max(...r)), total = daysPer.reduce((a, b) => a + b, 0);
  const annualDay = Array.from({ length: 24 }, (_, h) => monthlyDays.reduce((a, r, m) => a + r[h] * daysPer[m], 0) / total);
  const monthlyYield = monthlyDays.map(r => r.reduce((a, b) => a + b, 0));
  let worst = 0; monthlyYield.forEach((v, i) => { if (v < monthlyYield[worst]) worst = i; });
  const i = j.inputs, md = i.meteo_data;
  return {
    source: 'pvgis', inputLat: i.location.latitude, inputLon: i.location.longitude, elevation: i.location.elevation,
    inputTilt: i.mounting_system.fixed?.slope?.value, inputBearing: bearing, inputAspect: i.mounting_system.fixed?.azimuth?.value,
    inputLossPct: i.pv_module.system_loss, inputPeakKwp: i.pv_module.peak_power, radiationDb: md.radiation_db, meteoDb: md.meteo_db,
    years: md.year_min && md.year_max ? `${md.year_min}-${md.year_max}` : undefined, horizonData: md.use_horizon ? md.horizon_data ?? 'DEM-calculated' : 'none',
    moduleTech: i.pv_module.technology, utcOffset: OFFSET, fetchedAt, monthlyDays, annualDay, monthlyYield, worstMonth: worst
  };
}

/** The Android app (Capacitor) loads from https://localhost, so it needs CORS; browsers on our own site don't. */
const APP_ORIGINS = new Set(['https://localhost', 'capacitor://localhost', 'http://localhost']);
const jsonFor = (origin: string | null) => (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: {
    'Content-Type': 'application/json', 'Cache-Control': status === 200 ? 'public, s-maxage=604800' : 'no-store', Vary: 'Origin',
    ...(origin && APP_ORIGINS.has(origin) ? { 'Access-Control-Allow-Origin': origin } : {}) } });

export async function GET(request: Request) {
  const json = jsonFor(request.headers.get('origin'));
  const q = new URL(request.url).searchParams;
  const n = (k: string) => Number(q.get(k));
  const lat = n('lat'), lon = n('lon'), kwp = n('peakpower'), loss = n('loss'), angle = n('angle'), bearing = n('bearing');
  if (![lat, lon, kwp, loss, angle, bearing].every(Number.isFinite) || Math.abs(lat) > 90 || Math.abs(lon) > 180 || kwp <= 0)
    return json({ message: 'Missing or invalid lat, lon, peakpower, loss, angle or bearing' }, 400);
  const version = q.get('version') === 'v5_2' ? 'v5_2' : 'v5_3';
  const p = new URLSearchParams({ lat: String(lat), lon: String(lon), peakpower: String(kwp), loss: String(loss), angle: String(angle),
    aspect: String(aspectFromBearing(bearing)), pvcalculation: '1', pvtechchoice: 'crystSi', mountingplace: 'free', usehorizon: '1', outputformat: 'json' });
  let r: Response;
  try { r = await fetch(`${PVGIS}${version}/seriescalc?${p}`, { signal: AbortSignal.timeout(120_000) }); }
  catch { return json({ message: 'PVGIS did not answer in time. Retry in a moment.' }, 504); }
  const text = await r.text();
  if (!r.ok) { let msg = text.slice(0, 300); try { msg = JSON.parse(text).message ?? msg; } catch { /* text */ } return json({ message: `PVGIS: ${msg}` }, 502); }
  try { return json(summarise(JSON.parse(text), bearing, new Date().toISOString())); }
  catch { return json({ message: 'PVGIS returned data in an unexpected format' }, 502); }
}
