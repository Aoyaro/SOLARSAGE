import { parsePvgis, pvgisQuery, NAIROBI_UTC_OFFSET, type Generation, type PvgisRequest, type LossReport } from '@solarsage/engine';

/** Our server function (api/pvgis.ts): fetches PVGIS and returns the monthly average days only. */
export const API_BASE: string = (import.meta.env.VITE_API_BASE as string | undefined) ?? '/api/';

/** Direct PVGIS link for the same request, for the manual-file fallback. */
export const pvgisDirectUrl = (r: PvgisRequest) => 'https://re.jrc.ec.europa.eu/api/' + pvgisQuery(r);

const query = (r: PvgisRequest & { shading?: string }) => {
  const q = new URLSearchParams({ lat: String(r.lat), lon: String(r.lon), peakpower: String(r.refKwp), loss: String(r.lossPct), angle: String(r.tilt), bearing: String(r.bearing) });
  if (r.version) q.set('version', r.version);
  if (r.shading) q.set('obstacles', r.shading);
  return q;
};

/** PVGIS annual totals with and without the horizon, for the loss breakdown. */
export async function fetchLossReport(r: PvgisRequest & { shading?: string }, signal?: AbortSignal): Promise<LossReport> {
  const q = query(r); q.set('mode', 'losses');
  let res: Response;
  try { res = await fetch(`${API_BASE}pvgis?${q}`, { signal }); }
  catch (e) { if ((e as Error).name === 'AbortError') throw e; throw new Error('Could not reach the SolarSage server.'); }
  let body: any;
  try { body = JSON.parse(await res.text()); } catch { throw new Error(`Server error ${res.status}. Retry in a moment.`); }
  if (!res.ok) throw new Error(body.message ?? `Server error ${res.status}`);
  return body as LossReport;
}

export async function fetchGeneration(r: PvgisRequest & { shading?: string }, signal?: AbortSignal): Promise<Generation> {
  const q = query(r);
  let res: Response;
  try {
    res = await fetch(`${API_BASE}pvgis?${q}`, { signal });
  } catch (e) {
    if ((e as Error).name === 'AbortError') throw e;
    throw new Error('Could not reach the SolarSage server. Check your connection and retry.');
  }
  const text = await res.text();
  let body: any;
  try { body = JSON.parse(text); } catch {
    throw new Error(res.ok ? 'The server answered with something that is not generation data.' : `Server error ${res.status}. Retry in a moment.`);
  }
  if (!res.ok) throw new Error(body.message ?? `Server error ${res.status}`);
  if (!Array.isArray(body.monthlyDays) || body.monthlyDays.length !== 12) throw new Error('Generation data is incomplete. Retry.');
  return body as Generation;
}

export async function generationFromFile(file: File, bearing: number): Promise<Generation> {
  const text = await file.text();
  let json: unknown;
  try { json = JSON.parse(text); } catch { throw new Error('That file is not PVGIS JSON. Download it with outputformat=json.'); }
  return parsePvgis(json, bearing, NAIROBI_UTC_OFFSET);
}
