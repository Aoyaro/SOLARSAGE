/**
 * Vercel function: GET /api/pvgis?lat=&lon=&peakpower=&loss=&angle=&bearing=[&version=v5_2|v5_3]
 *
 * PVGIS blocks browser calls and returns ~16 years of hourly rows (tens of MB). This fetches it
 * server-side and returns only what the sizing needs: the 12 monthly average days (kW by Nairobi
 * hour, GMT+3), the annual-average day, monthly yields and the PVGIS metadata (a few KB).
 * Self-contained on purpose (no imports) so it deploys anywhere; a test checks it agrees with
 * the engine's parsePvgis and horizon functions.
 *
 * Optional: obstacles=from:to:elev;... (compass degrees, angle above horizontal) merges near
 * obstacles with the PVGIS terrain horizon and sends the result as PVGIS's user horizon.
 * mode=losses returns PVGIS's annual totals (PVcalc) with and without the horizon, for the loss breakdown.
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

const HSTEPS = 48; // horizon every 7.5°, from north, clockwise
const norm = (d: number) => ((d % 360) + 360) % 360;
type Obs = { from: number; to: number; elev: number };

export function parseObstacles(v: string | null): Obs[] | null {
  if (!v) return [];
  const out: Obs[] = [];
  for (const part of v.split(';').filter(Boolean).slice(0, 30)) {
    const [from, to, elev] = part.split(':').map(Number);
    if (![from, to, elev].every(Number.isFinite) || elev <= 0 || elev >= 90) return null;
    out.push({ from: norm(from), to: norm(to), elev });
  }
  return out;
}

/** PVGIS printhorizon profile (A from south) to heights at HSTEPS directions from north, clockwise. */
export function terrainFrom(profile: { A: number; H_hor: number }[]): number[] {
  const pts = profile.map(p => ({ az: norm(p.A + 180), h: p.H_hor })).sort((a, b) => a.az - b.az);
  if (!pts.length) return new Array(HSTEPS).fill(0);
  return Array.from({ length: HSTEPS }, (_, i) => {
    const d = (i * 360) / HSTEPS;
    const lo = [...pts].reverse().find(q => q.az <= d) ?? pts[pts.length - 1];
    const hi = pts.find(q => q.az >= d) ?? pts[0];
    if (lo.az === hi.az) return lo.h;
    return Math.round((lo.h + ((hi.h - lo.h) * norm(d - lo.az)) / norm(hi.az - lo.az)) * 10) / 10;
  });
}

export function withObstacles(terrain: number[], obs: Obs[]): number[] {
  const inR = (d: number, a: number, b: number) => (a <= b ? d >= a && d <= b : d >= a || d <= b);
  return terrain.map((h, i) => Math.max(h, ...obs.filter(o => inR((i * 360) / HSTEPS, o.from, o.to)).map(o => o.elev)));
}

const obsKey = (obs: Obs[]) => obs.map(o => `${o.from}:${o.to}:${o.elev}`).join(';');

/** The Android app (Capacitor) loads from https://localhost, so it needs CORS; browsers on our own site don't. */
const APP_ORIGINS = new Set(['https://localhost', 'capacitor://localhost', 'http://localhost']);
const jsonFor = (origin: string | null) => (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: {
    'Content-Type': 'application/json', 'Cache-Control': status === 200 ? 'public, s-maxage=604800' : 'no-store', Vary: 'Origin',
    ...(origin && APP_ORIGINS.has(origin) ? { 'Access-Control-Allow-Origin': origin } : {}) } });

class PvgisError extends Error { constructor(msg: string, public status: number) { super(msg); } }

async function pvgis(url: string): Promise<any> {
  let r: Response;
  try { r = await fetch(url, { signal: AbortSignal.timeout(120_000) }); }
  catch { throw new PvgisError('PVGIS did not answer in time. Retry in a moment.', 504); }
  const text = await r.text();
  if (!r.ok) { let msg = text.slice(0, 300); try { msg = JSON.parse(text).message ?? msg; } catch { /* text */ } throw new PvgisError(`PVGIS: ${msg}`, 502); }
  try { return JSON.parse(text); } catch { throw new PvgisError('PVGIS returned data in an unexpected format', 502); }
}

export async function GET(request: Request) {
  const json = jsonFor(request.headers.get('origin'));
  const q = new URL(request.url).searchParams;
  const n = (k: string) => Number(q.get(k));
  const lat = n('lat'), lon = n('lon'), kwp = n('peakpower'), loss = n('loss'), angle = n('angle'), bearing = n('bearing');
  if (![lat, lon, kwp, loss, angle, bearing].every(Number.isFinite) || Math.abs(lat) > 90 || Math.abs(lon) > 180 || kwp <= 0)
    return json({ message: 'Missing or invalid lat, lon, peakpower, loss, angle or bearing' }, 400);
  const obs = parseObstacles(q.get('obstacles'));
  if (!obs) return json({ message: 'Invalid obstacles: use from:to:elevation, elevation between 0 and 90 degrees' }, 400);
  const version = q.get('version') === 'v5_2' ? 'v5_2' : 'v5_3';
  const base = { lat: String(lat), lon: String(lon), peakpower: String(kwp), loss: String(loss), angle: String(angle),
    aspect: String(aspectFromBearing(bearing)), pvtechchoice: 'crystSi', mountingplace: 'free', outputformat: 'json' };
  const losses = q.get('mode') === 'losses';
  try {
    let terrain: number[] | null = null, horizon: number[] | null = null;
    if (obs.length || losses) {
      const h = await pvgis(`${PVGIS}${version}/printhorizon?${new URLSearchParams({ lat: String(lat), lon: String(lon), outputformat: 'json' })}`);
      const prof = h?.outputs?.horizon_profile;
      if (!Array.isArray(prof) || !prof.length) throw new PvgisError('PVGIS returned no terrain horizon for this site', 502);
      terrain = terrainFrom(prof);
      horizon = withObstacles(terrain, obs);
    }
    const hz = (on: boolean): Record<string, string> => (!on ? { usehorizon: '0' } : obs.length && horizon ? { usehorizon: '1', userhorizon: horizon.join(',') } : { usehorizon: '1' });
    if (losses) {
      const calc = (on: boolean) => pvgis(`${PVGIS}${version}/PVcalc?${new URLSearchParams({ ...base, ...hz(on) })}`);
      const [open, shaded] = await Promise.all([calc(false), calc(true)]);
      const t0 = open?.outputs?.totals?.fixed, t1 = shaded?.outputs?.totals?.fixed;
      const num = (v: unknown) => (typeof v === 'number' && Number.isFinite(v) ? v : null);
      const vals = { hOpen: num(t0?.['H(i)_y']), hShaded: num(t1?.['H(i)_y']), lAoi: num(t1?.l_aoi), lSpec: num(t1?.l_spec), lTg: num(t1?.l_tg), eY: num(t1?.E_y) };
      const missing = Object.entries(vals).filter(([, v]) => v === null).map(([k]) => k);
      if (missing.length) return json({ message: `PVGIS did not return ${missing.join(', ')} for this site` }, 502);
      return json({ kwp, lossPct: loss, shading: obsKey(obs), lat, lon, tilt: angle, bearing, ...vals, terrain, horizon, fetchedAt: new Date().toISOString() });
    }
    const j = await pvgis(`${PVGIS}${version}/seriescalc?${new URLSearchParams({ ...base, pvcalculation: '1', ...hz(true) })}`);
    try { return json({ ...summarise(j, bearing, new Date().toISOString()), inputShading: obsKey(obs) }); }
    catch { return json({ message: 'PVGIS returned data in an unexpected format' }, 502); }
  } catch (e) {
    if (e instanceof PvgisError) return json({ message: e.message }, e.status);
    throw e;
  }
}
