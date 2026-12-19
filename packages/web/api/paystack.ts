/**
 * Vercel function: subscription payments with Paystack (M-Pesa and card, KES).
 *
 *   POST /api/paystack?action=init     (signed-in company admin) → { url } of the Paystack checkout page
 *   POST /api/paystack?action=webhook  (Paystack) → extends companies.subscribed_until once per payment
 *
 * Price: KES 1,000 per member (seat) per month. Needs two Vercel environment variables, set by the
 * owner in Vercel (never in the repo): PAYSTACK_SECRET_KEY and SUPABASE_SERVICE_ROLE_KEY.
 * Self-contained (no imports) so it deploys as is.
 */
export const SUPABASE_URL = 'https://dyimhrepwncvbwokqzli.supabase.co';
const ANON = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImR5aW1ocmVwd25jdmJ3b2txemxpIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTcxMjkzOTIsImV4cCI6MjExMjcwNTM5Mn0.l_o0lOieqfS9A2WjEnLWb68_wnSp2mC0qriurU5-L14'; // public anon key, same as src/cloud.ts
export const KES_PER_SEAT_MONTH = 1000;
export const MONTHS = [1, 3, 12];
const SITE = 'https://solarsage-solarsage.vercel.app';
const DAY = 864e5;

const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' } });

export function priceKes(seats: number, months: number) { return KES_PER_SEAT_MONTH * Math.max(1, seats) * months; }

/** New paid-until date: from today, or from the current end if still running. A month counts as 30 days. */
export function extendUntil(current: string | null, months: number, now = Date.now()) {
  const from = Math.max(now, current ? Date.parse(current) || 0 : 0);
  return new Date(from + months * 30 * DAY).toISOString();
}

async function hmacSha512Hex(key: string, body: string) {
  const k = await crypto.subtle.importKey('raw', new TextEncoder().encode(key), { name: 'HMAC', hash: 'SHA-512' }, false, ['sign']);
  const sig = await crypto.subtle.sign('HMAC', k, new TextEncoder().encode(body));
  return [...new Uint8Array(sig)].map(b => b.toString(16).padStart(2, '0')).join('');
}
export const signature = hmacSha512Hex;

function env() {
  const paystack = process.env.PAYSTACK_SECRET_KEY, service = process.env.SUPABASE_SERVICE_ROLE_KEY;
  return paystack && service ? { paystack, service } : null;
}

const db = (service: string) => async (path: string, init: RequestInit = {}) => {
  const r = await fetch(`${SUPABASE_URL}/rest/v1/${path}`, { ...init, headers: { apikey: service, Authorization: `Bearer ${service}`, 'Content-Type': 'application/json', ...(init.headers ?? {}) } });
  const text = await r.text();
  if (!r.ok) throw new Error(`Database ${r.status}: ${text.slice(0, 200)}`);
  return text ? JSON.parse(text) : null;
};

async function init(request: Request, keys: { paystack: string; service: string }, anon: string) {
  const token = (request.headers.get('authorization') ?? '').replace(/^Bearer /, '');
  let body: { companyId?: string; months?: number };
  try { body = await request.json() as typeof body; } catch { return json({ message: 'Bad request' }, 400); }
  const months = Number(body.months);
  if (!token || !body.companyId || !MONTHS.includes(months)) return json({ message: 'Sign in, pick a company and 1, 3 or 12 months' }, 400);
  const u = await fetch(`${SUPABASE_URL}/auth/v1/user`, { headers: { apikey: anon, Authorization: `Bearer ${token}` } });
  if (!u.ok) return json({ message: 'Your sign-in has expired. Sign in again.' }, 401);
  const user = await u.json() as { id: string; email: string };
  const q = db(keys.service);
  const cid = encodeURIComponent(body.companyId);
  const me = await q(`members?company_id=eq.${cid}&user_id=eq.${user.id}&select=roles`) as { roles: string[] }[];
  if (!me.length || !me[0].roles.includes('admin')) return json({ message: 'Only a company admin can pay for the subscription' }, 403);
  const seats = (await q(`members?company_id=eq.${cid}&select=user_id`) as unknown[]).length;
  const kes = priceKes(seats, months);
  const r = await fetch('https://api.paystack.co/transaction/initialize', {
    method: 'POST', headers: { Authorization: `Bearer ${keys.paystack}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({ email: user.email, amount: kes * 100, currency: 'KES', callback_url: `${SITE}/?paid=1`,
      metadata: { companyId: body.companyId, months, seats, userId: user.id } })
  });
  const p = await r.json() as { status: boolean; message?: string; data?: { authorization_url: string; reference: string } };
  if (!r.ok || !p.status || !p.data) return json({ message: `Paystack: ${p.message ?? r.status}` }, 502);
  return json({ url: p.data.authorization_url, reference: p.data.reference, kes, seats, months });
}

async function webhook(request: Request, keys: { paystack: string; service: string }) {
  const raw = await request.text();
  const sig = request.headers.get('x-paystack-signature') ?? '';
  if (sig !== await hmacSha512Hex(keys.paystack, raw)) return json({ message: 'Bad signature' }, 401);
  let ev: { event: string; data: { reference: string } };
  try { ev = JSON.parse(raw); } catch { return json({ message: 'Bad body' }, 400); }
  if (ev.event !== 'charge.success') return json({ ok: true, ignored: ev.event });
  // Confirm with Paystack rather than trusting the event body.
  const v = await fetch(`https://api.paystack.co/transaction/verify/${encodeURIComponent(ev.data.reference)}`, { headers: { Authorization: `Bearer ${keys.paystack}` } });
  const t = await v.json() as { status: boolean; data?: { status: string; amount: number; currency: string; reference: string; customer?: { email?: string }; metadata?: { companyId?: string; months?: number; seats?: number } } };
  const d = t.data;
  if (!v.ok || !t.status || !d || d.status !== 'success' || d.currency !== 'KES') return json({ message: 'Payment not confirmed' }, 400);
  const { companyId, months, seats } = d.metadata ?? {};
  if (!companyId || !months || !MONTHS.includes(Number(months)) || !seats) return json({ message: 'Payment has no company' }, 400);
  if (d.amount < priceKes(Number(seats), Number(months)) * 100) return json({ message: 'Amount too low' }, 400);
  const q = db(keys.service);
  const cid = encodeURIComponent(companyId);
  // Record first: the reference is the primary key, so a repeated webhook adds nothing.
  const rec = await q('payments?on_conflict=reference', { method: 'POST', headers: { Prefer: 'resolution=ignore-duplicates,return=representation' },
    body: JSON.stringify({ reference: d.reference, company_id: companyId, amount_kes: d.amount / 100, seats: Number(seats), months: Number(months), paid_by: d.customer?.email ?? null }) }) as unknown[];
  if (!rec.length) return json({ ok: true, duplicate: true });
  const [c] = await q(`companies?id=eq.${cid}&select=subscribed_until`) as { subscribed_until: string | null }[];
  const until = extendUntil(c?.subscribed_until ?? null, Number(months));
  await q(`companies?id=eq.${cid}`, { method: 'PATCH', body: JSON.stringify({ subscribed_until: until }) });
  await q(`payments?reference=eq.${encodeURIComponent(d.reference)}`, { method: 'PATCH', body: JSON.stringify({ subscribed_until: until }) });
  return json({ ok: true, until });
}

export async function POST(request: Request) {
  const keys = env();
  if (!keys) return json({ message: 'Payments are not set up yet.' }, 503);
  const action = new URL(request.url).searchParams.get('action');
  try {
    if (action === 'init') return await init(request, keys, process.env.SUPABASE_ANON_KEY ?? ANON);
    if (action === 'webhook') return await webhook(request, keys);
    return json({ message: 'Unknown action' }, 400);
  } catch (e) {
    return json({ message: (e as Error).message }, 500);
  }
}
