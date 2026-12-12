import { parsePvgis, pvgisQuery, NAIROBI_UTC_OFFSET, type Generation, type PvgisRequest } from '@solarsage/engine';

/** Where PVGIS requests go: the dev proxy, or the deployed server function. */
export const PVGIS_BASE: string = (import.meta.env.VITE_PVGIS_BASE as string | undefined) ?? '/pvgis/';

/** Direct PVGIS link for the same request, for downloading the file manually. */
export const pvgisDirectUrl = (r: PvgisRequest) => 'https://re.jrc.ec.europa.eu/api/' + pvgisQuery(r);

export async function fetchGeneration(r: PvgisRequest, signal?: AbortSignal): Promise<Generation> {
  let res: Response;
  try {
    res = await fetch(PVGIS_BASE + pvgisQuery(r), { signal });
  } catch (e) {
    if ((e as Error).name === 'AbortError') throw e;
    throw new Error('Could not reach the PVGIS service. Check the connection, or upload a PVGIS file instead.');
  }
  const text = await res.text();
  if (!res.ok) {
    let msg = text.slice(0, 300);
    try { msg = JSON.parse(text).message ?? msg; } catch { /* plain text */ }
    throw new Error(`PVGIS refused the request (${res.status}): ${msg}`);
  }
  let json: unknown;
  try { json = JSON.parse(text); } catch { throw new Error('PVGIS answered with something that is not data. Try again.'); }
  return parsePvgis(json, r.bearing, NAIROBI_UTC_OFFSET);
}

export async function generationFromFile(file: File, bearing: number): Promise<Generation> {
  const text = await file.text();
  let json: unknown;
  try { json = JSON.parse(text); } catch { throw new Error('That file is not PVGIS JSON. Download it with outputformat=json.'); }
  return parsePvgis(json, bearing, NAIROBI_UTC_OFFSET);
}
