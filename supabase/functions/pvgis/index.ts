// Supabase Edge Function: forwards PVGIS requests (PVGIS has no CORS) and caches by query.
// Deploy: supabase functions deploy pvgis --no-verify-jwt   (free plan)
// The web app calls  <project>.functions.supabase.co/pvgis/<version>/seriescalc?...
const PVGIS = 'https://re.jrc.ec.europa.eu/api/';
const ALLOWED = /^v5_[23]\/(seriescalc|printhorizon)$/;
const cache = new Map<string, { at: number; body: string }>();

Deno.serve(async req => {
  const cors = { 'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Headers': '*' };
  if (req.method === 'OPTIONS') return new Response(null, { headers: cors });
  const url = new URL(req.url);
  const path = url.pathname.replace(/^.*\/pvgis\//, '');
  if (!ALLOWED.test(path)) return new Response('Unsupported PVGIS path', { status: 400, headers: cors });
  const key = path + url.search;
  const hit = cache.get(key);
  if (hit && Date.now() - hit.at < 7 * 864e5) return new Response(hit.body, { headers: { ...cors, 'Content-Type': 'application/json', 'X-Cache': 'hit' } });
  const r = await fetch(PVGIS + key);
  const body = await r.text();
  if (r.ok) cache.set(key, { at: Date.now(), body });
  return new Response(body, { status: r.status, headers: { ...cors, 'Content-Type': r.headers.get('Content-Type') ?? 'application/json' } });
});
