import { describe, it, expect, afterEach } from 'vitest';

const api = await import('../../web/api/paystack');
const orig = globalThis.fetch;
afterEach(() => { globalThis.fetch = orig; delete process.env.PAYSTACK_SECRET_KEY; delete process.env.SUPABASE_SERVICE_ROLE_KEY; });

describe('Paystack subscription function', () => {
  it('prices per seat per month and extends from the later of today and the current end', () => {
    expect(api.priceKes(3, 12)).toBe(36000);
    expect(api.priceKes(0, 1)).toBe(1000);
    const now = Date.parse('2026-12-19T00:00:00Z');
    expect(api.extendUntil(null, 1, now)).toBe('2027-01-18T00:00:00.000Z');
    expect(api.extendUntil('2027-01-01T00:00:00Z', 1, now)).toBe('2027-01-31T00:00:00.000Z');
    expect(api.extendUntil('2026-01-01T00:00:00Z', 1, now)).toBe('2027-01-18T00:00:00.000Z');
  });

  it('says payments are not set up without the server keys', async () => {
    const r = await api.POST(new Request('http://x/api/paystack?action=init', { method: 'POST', body: '{}' }));
    expect(r.status).toBe(503);
  });

  it('webhook: rejects a bad signature, extends once for a verified payment, ignores repeats', async () => {
    process.env.PAYSTACK_SECRET_KEY = 'sk_test_x'; process.env.SUPABASE_SERVICE_ROLE_KEY = 'svc';
    const body = JSON.stringify({ event: 'charge.success', data: { reference: 'ref1' } });
    const bad = await api.POST(new Request('http://x/api/paystack?action=webhook', { method: 'POST', body, headers: { 'x-paystack-signature': 'nope' } }));
    expect(bad.status).toBe(401);

    const calls: { url: string; method: string; body?: string }[] = [];
    let recorded = false;
    globalThis.fetch = (async (url: string, init: RequestInit = {}) => {
      calls.push({ url, method: init.method ?? 'GET', body: init.body as string | undefined });
      if (url.includes('/transaction/verify/')) return new Response(JSON.stringify({ status: true, data: { status: 'success', amount: 300000, currency: 'KES', reference: 'ref1', customer: { email: 'a@b.c' }, metadata: { companyId: 'c1', months: 3, seats: 1 } } }));
      if (url.includes('/rest/v1/payments?on_conflict')) { const first = !recorded; recorded = true; return new Response(JSON.stringify(first ? [{ reference: 'ref1' }] : [])); }
      if (url.includes('/rest/v1/companies?id=eq.c1&select')) return new Response(JSON.stringify([{ subscribed_until: null }]));
      return new Response(null, { status: 204 });
    }) as any;
    const sig = await api.signature('sk_test_x', body);
    const ok = await api.POST(new Request('http://x/api/paystack?action=webhook', { method: 'POST', body, headers: { 'x-paystack-signature': sig } }));
    expect(ok.status).toBe(200);
    const j = await ok.json() as { until: string };
    expect(Date.parse(j.until) - Date.now()).toBeGreaterThan(89 * 864e5);
    expect(calls.some(c => c.method === 'PATCH' && c.url.includes('companies?id=eq.c1'))).toBe(true);
    const again = await api.POST(new Request('http://x/api/paystack?action=webhook', { method: 'POST', body, headers: { 'x-paystack-signature': sig } }));
    expect(await again.json()).toEqual({ ok: true, duplicate: true });
    expect(calls.filter(c => c.method === 'PATCH' && c.url.includes('companies')).length).toBe(1);
  });
});
