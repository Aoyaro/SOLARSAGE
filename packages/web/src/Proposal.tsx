import { useEffect, useMemo, useState } from 'react';
import type { Project, Vat } from '@solarsage/engine';
import { panelBlockers } from './Panels';
import { boqFrom } from './Boq';
import { Field } from './ui';
import { isNative } from './native';
import { financeFor } from './financeCalc';
import { paybackText } from './Savings';
import { loadCompanyProfile, saveCompanyProfile, type CompanyProfile } from './cloud';

const kes = (v: number) => v.toLocaleString('en-KE', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const n1 = (v: number) => v.toLocaleString('en-KE', { maximumFractionDigits: 1 });
const MDAYS = [31, 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];
const MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const VAT_NOTE: Record<Vat, string> = { exempt: 'VAT exempt', inclusive: 'incl. VAT', plus16: '+16% VAT' };
const nairobiDate = (d = new Date()) => d.toLocaleDateString('en-CA', { timeZone: 'Africa/Nairobi' }); // yyyy-mm-dd
const longDate = (s: string) => new Date(s + 'T12:00:00+03:00').toLocaleDateString('en-KE', { day: 'numeric', month: 'long', year: 'numeric' });

export const DEFAULT_TERMS = {
  scope: 'Supply, installation, testing and commissioning of the solar PV system listed below, including mounting, DC and AC cabling, protection and earthing, and handover training.',
  paymentTerms: '70% deposit on order. 30% on commissioning.',
  warranty: 'Equipment carries the manufacturers’ warranties. Workmanship is warranted for 12 months from commissioning.',
  leadTime: 'Installation within 2 to 3 weeks of the deposit, subject to stock.',
};
const quoteNo = (p: Project) => p.quote?.number || `SS-${(p.quote?.date || nairobiDate()).slice(2, 7).replace('-', '')}-${String(p.id ?? '').replace(/[^a-z0-9]/gi, '').slice(0, 4).toUpperCase() || '0001'}`;

/** Company letterhead details: editable by an admin (or anyone when not signed in). */
export function CompanyDetails({ cid, canEdit, onSaved }: { cid: string | null; canEdit: boolean; onSaved?: (c: CompanyProfile) => void }) {
  const [c, setC] = useState<CompanyProfile>({}), [msg, setMsg] = useState<{ bad: boolean; text: string } | null>(null), [busy, setBusy] = useState(false);
  useEffect(() => { loadCompanyProfile(cid).then(setC).catch(e => setMsg({ bad: true, text: e.message })); }, [cid]);
  const set = (k: keyof CompanyProfile) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => setC({ ...c, [k]: e.target.value });
  const logo = (f: File) => {
    if (f.size > 400_000) { setMsg({ bad: true, text: 'Logo is over 400 KB. Use a smaller PNG or JPG.' }); return; }
    const r = new FileReader(); r.onload = () => setC(x => ({ ...x, logo: String(r.result) })); r.readAsDataURL(f);
  };
  const save = async () => { setBusy(true); setMsg(null); try { await saveCompanyProfile(cid, c); setMsg({ bad: false, text: 'Saved. Proposals now use these details.' }); onSaved?.(c); } catch (e) { setMsg({ bad: true, text: (e as Error).message }); } finally { setBusy(false); } };
  return (
    <div className="card">
      <div className="card-h"><h2>Company letterhead <small>printed on every proposal</small></h2></div>
      <fieldset disabled={!canEdit} className="plain">
        <div className="f2">
          <Field label="Company name"><input value={c.legalName ?? ''} onChange={set('legalName')} /></Field>
          <Field label="KRA PIN"><input value={c.kraPin ?? ''} onChange={set('kraPin')} /></Field>
          <Field label="Phone"><input value={c.phone ?? ''} onChange={set('phone')} /></Field>
          <Field label="Email"><input type="email" value={c.email ?? ''} onChange={set('email')} /></Field>
          <Field label="Website"><input value={c.website ?? ''} onChange={set('website')} /></Field>
          <Field label="Address"><input value={c.address ?? ''} onChange={set('address')} /></Field>
        </div>
        <Field label="Bank details for payment"><textarea rows={2} value={c.bank ?? ''} onChange={set('bank')} /></Field>
        <div className="row">
          {c.logo && <img src={c.logo} alt="Logo" className="logo-prev" />}
          <label className="btn">{c.logo ? 'Change logo' : 'Add logo'}<input type="file" accept="image/png,image/jpeg,image/svg+xml" hidden onChange={e => { const f = e.target.files?.[0]; e.target.value = ''; if (f) logo(f); }} /></label>
          {c.logo && <button className="link" onClick={() => setC({ ...c, logo: undefined })}>Remove logo</button>}
          <button className="pri" onClick={save} disabled={busy}>Save company details</button>
        </div>
      </fieldset>
      {!canEdit && <p className="hint">Only an admin can change these.</p>}
      {msg && <div className={`check ${msg.bad ? 'fail' : 'ok'}`}><p>{msg.text}</p></div>}
    </div>
  );
}

/** Step 10: the client-facing proposal and quotation. No formulas or sources are shown to the client. */
export function ProposalStep({ p, update, day, go, cid, admin }: { p: Project; update: (x: Partial<Project>) => void; day: { kw: number[]; label: string } | null; go: (i: number) => void; cid: string | null; admin: boolean }) {
  const r = useMemo(() => panelBlockers(p, day), [p, day]);
  const b = useMemo(() => boqFrom(p, r), [r, p]);
  const fin = useMemo(() => financeFor(p, day), [p, day]);
  const [co, setCo] = useState<CompanyProfile>({});
  const [showCo, setShowCo] = useState(false);
  useEffect(() => { loadCompanyProfile(cid).then(setCo).catch(() => setCo({})); }, [cid]);

  if (!day || !r.d || !b) return <div className="card"><div className="empty"><p>Finish the design first.</p><button className="pri" onClick={() => go(2)}>Go to load</button></div></div>;
  if (r.blockers.length) return <div className="card"><div className="card-h"><h2>Proposal</h2><span className="tag">Step 10</span></div><div className="notes warn"><p>Fix the design first: {r.blockers.join(' ')}</p></div><button className="pri" onClick={() => go(6)}>Go to panels</button></div>;

  const { d, panel, S, T, stale, fromMatch } = r;
  const modules = S && T && !stale ? S * T : fromMatch!.modules;
  const kwp = panel ? (modules * panel.watts) / 1000 : p.trialKwp;
  const g = p.generation;
  const annual = g ? (g.monthlyYield.reduce((a, v, m) => a + v * MDAYS[m], 0) * kwp) / g.inputPeakKwp : 0;
  const monthly = g ? g.monthlyYield.map((v, m) => (v * MDAYS[m] * kwp) / g.inputPeakKwp) : [];
  const usable = d.units * d.unitKwh * (p.batteryDodPct / 100);
  const q = p.quote ?? {}, cl = p.client ?? {};
  const date = q.date || nairobiDate();
  const valid = q.validDays ?? 30;
  const until = nairobiDate(new Date(Date.parse(date + 'T12:00:00+03:00') + valid * 864e5));
  const setQ = (x: Partial<NonNullable<Project['quote']>>) => update({ quote: { ...q, ...x } });
  const setCl = (x: Partial<NonNullable<Project['client']>>) => update({ client: { ...cl, ...x } });
  const t = (k: keyof typeof DEFAULT_TERMS) => q[k] ?? DEFAULT_TERMS[k];
  const print = () => {
    if (!q.number || !q.date) setQ({ number: quoteNo(p), date });
    document.body.classList.add('printing-doc');
    setTimeout(() => { window.print(); document.body.classList.remove('printing-doc'); }, 50);
  };
  const max = Math.max(1, ...monthly);
  const lines = b.lines.filter(l => l.total != null);

  return (
    <div className="proposal">
      <div className="card no-print">
        <div className="card-h"><h2>Proposal and quotation</h2><span className="tag">Step 10</span></div>
        <h3>Client</h3>
        <div className="f2">
          <Field label="Client / company"><input value={cl.name ?? ''} onChange={e => setCl({ name: e.target.value })} /></Field>
          <Field label="Contact person"><input value={cl.contact ?? ''} onChange={e => setCl({ contact: e.target.value })} /></Field>
          <Field label="Phone"><input value={cl.phone ?? ''} onChange={e => setCl({ phone: e.target.value })} /></Field>
          <Field label="Email"><input type="email" value={cl.email ?? ''} onChange={e => setCl({ email: e.target.value })} /></Field>
        </div>
        <Field label="Address"><input value={cl.address ?? ''} onChange={e => setCl({ address: e.target.value })} /></Field>
        <h3>Quotation</h3>
        <div className="f2">
          <Field label="Quote number"><input value={q.number ?? ''} placeholder={quoteNo(p)} onChange={e => setQ({ number: e.target.value })} /></Field>
          <Field label="Date"><input type="date" value={date} onChange={e => setQ({ date: e.target.value })} /></Field>
          <Field label="Valid for" unit="days"><input type="number" min="1" value={valid} onChange={e => setQ({ validDays: Math.max(1, parseInt(e.target.value) || 30) })} /></Field>
        </div>
        <label className="yn"><input type="checkbox" checked={!q.hideSavings} onChange={e => setQ({ hideSavings: !e.target.checked })} /> Show savings and payback ({fin ? (fin.f.basis === 'grid' ? 'against KPLC power' : 'against a diesel generator') : 'set in the Savings step'})</label>
        {(['scope', 'paymentTerms', 'warranty', 'leadTime'] as const).map(k => (
          <Field key={k} label={{ scope: 'Scope of works', paymentTerms: 'Payment terms', warranty: 'Warranty', leadTime: 'Lead time' }[k]}>
            <textarea rows={2} value={t(k)} onChange={e => setQ({ [k]: e.target.value })} />
          </Field>
        ))}
        <Field label="Other notes (optional)"><textarea rows={2} value={q.notes ?? ''} onChange={e => setQ({ notes: e.target.value })} /></Field>
        {b.unpriced.length > 0 && <div className="check fail"><b>{b.unpriced.length} BoQ line{b.unpriced.length > 1 ? 's have' : ' has'} no price</b><p>{b.unpriced.map(l => l.item).join(', ')}. Add the price in the BoQ step; the quotation leaves unpriced lines out.</p><button onClick={() => go(7)}>Go to BoQ</button></div>}
        <div className="row">
          {!isNative() ? <button className="pri" onClick={print}>Print or save as PDF</button> : <p className="hint">To save the proposal as a PDF, open SolarSage PV Studio on a computer and use Print.</p>}
          <button onClick={() => setShowCo(s => !s)}>{showCo ? 'Hide' : 'Edit'} company letterhead</button>
          {!co.legalName && <span className="hint warn">Add your company details for the letterhead.</span>}
        </div>
      </div>
      {showCo && <div className="no-print"><CompanyDetails cid={cid} canEdit={!cid || admin} onSaved={setCo} /></div>}

      <article className="doc" aria-label="Proposal preview">
        <div className="doc-h">
          <div className="doc-co">
            {co.logo && <img src={co.logo} alt="" />}
            <div><b>{co.legalName || 'Your company name'}</b>
              <span>{[co.address, co.phone, co.email, co.website].filter(Boolean).join(' · ')}</span>
              {co.kraPin && <span>KRA PIN {co.kraPin}</span>}</div>
          </div>
          <div className="doc-q"><h1>Quotation</h1><table><tbody>
            <tr><td>Quote no.</td><td>{quoteNo(p)}</td></tr><tr><td>Date</td><td>{longDate(date)}</td></tr><tr><td>Valid until</td><td>{longDate(until)}</td></tr>
          </tbody></table></div>
        </div>

        <section className="doc-to">
          <div><small>Prepared for</small><b>{cl.name || 'Client name'}</b>{cl.contact && <span>Attn: {cl.contact}</span>}<span>{[cl.address, cl.phone, cl.email].filter(Boolean).join(' · ')}</span></div>
          <div><small>Project</small><b>{p.name}</b><span>{p.siteName}{p.siteName ? ', ' : ''}{p.lat.toFixed(4)}, {p.lon.toFixed(4)}</span></div>
        </section>

        <h2>Proposed solar system</h2>
        <div className="doc-kpis">
          <div><b>{n1(kwp)} kWp</b><span>Solar array: {modules} × {panel ? `${panel.watts} W ${panel.brand}` : 'panels'}</span></div>
          <div><b>{d.inverter ? `${n1(d.inverter.ratedKw * d.invCount)} kW` : '–'}</b><span>Inverter: {d.invCount} × {d.inverter ? `${d.inverter.brand} ${d.inverter.model}` : '–'}</span></div>
          {d.gridTie ? <div><b>{Math.round(d.gt!.solarFractionPct)}%</b><span>Of the site's daily energy from solar (grid-tie, no battery)</span></div>
            : <div><b>{n1(d.units * d.unitKwh)} kWh</b><span>Battery storage: {d.units} × {n1(d.unitKwh)} kWh ({n1(usable)} kWh usable)</span></div>}
          <div><b>{Math.round(annual).toLocaleString('en-KE')} kWh</b><span>Estimated solar production per year</span></div>
        </div>
        <p className="doc-p">Your site uses about <b>{n1(d.m.totals.load)} kWh</b> a day. On the design day ({day.label.toLowerCase()}) the array produces about <b>{n1(d.m.totals.solar)} kWh</b>{d.gridTie ? <>, of which the site uses about <b>{n1(d.gt!.selfUsedKwh)} kWh</b> directly. The grid supplies the rest, mainly at night.</> : ', and the battery carries the load through the evening and night.'}</p>
        {monthly.length === 12 && (
          <figure className="doc-chart">
            <svg viewBox="0 0 600 170" role="img" aria-label="Estimated monthly production">
              {monthly.map((v, i) => { const h = (v / max) * 120; return <g key={i}><rect x={10 + i * 49} y={140 - h} width="36" height={h} rx="3" fill="#ffb800" /><text x={28 + i * 49} y="158" textAnchor="middle">{MON[i]}</text><text x={28 + i * 49} y={134 - h} textAnchor="middle" className="v">{Math.round(v).toLocaleString('en-KE')}</text></g>; })}
            </svg>
            <figcaption>Estimated solar production by month, kWh (PVGIS long-term satellite data for this site)</figcaption>
          </figure>
        )}

        {fin && !q.hideSavings && (() => { const fr = fin.f.basis === 'grid' ? fin.grid : fin.diesel; return (
          <>
            <h2>Savings and payback</h2>
            <div className="doc-kpis">
              <div><b>KES {Math.round(fr.year1Savings).toLocaleString('en-KE')}</b><span>Saved in the first year</span></div>
              <div><b>{paybackText(fr)}</b><span>Payback on the system cost</span></div>
              <div><b>KES {Math.round(fr.lifeSavings).toLocaleString('en-KE')}</b><span>Net savings over {fin.f.years} years</span></div>
              <div><b>{fr.irrPct == null ? '–' : `${n1(fr.irrPct)}%`}</b><span>Return on investment per year (IRR)</span></div>
            </div>
            <p className="doc-p">Compared with {fin.f.basis === 'grid' ? <>buying the same <b>{Math.round(fin.energy.servedKwh).toLocaleString('en-KE')} kWh</b> a year from KPLC at about <b>KES {n1(fr.rate)}</b> per kWh today</> : <>making the same <b>{Math.round(fin.energy.servedKwh).toLocaleString('en-KE')} kWh</b> a year with a diesel generator at about <b>KES {n1(fr.rate)}</b> per kWh today</>}, with prices rising {fin.f.basis === 'grid' ? fin.f.tariffEscPct : fin.f.dieselEscPct}% a year. Includes maintenance{fin.hasBattery ? ' and battery replacement' : ''}. Solar power from this system costs about <b>KES {n1(fr.lcoe)}</b> per kWh over its life. Estimates, not a guarantee: actual savings depend on weather, use and future prices.</p>
          </>
        ); })()}

        <h2>Quotation</h2>
        <table className="doc-t"><thead><tr><th>#</th><th>Description</th><th>Qty</th><th>Unit price (KES)</th><th>Amount (KES)</th></tr></thead>
          <tbody>{lines.map((l, i) => <tr key={l.key}><td>{i + 1}</td><td>{l.item}{l.detail ? <small> {l.detail}</small> : null}<small className="vat"> {VAT_NOTE[l.vat]}</small></td><td>{l.qty.toLocaleString('en-KE')} {l.unit === 'Wp' ? 'Wp' : ''}</td><td>{kes(l.unitPrice!)}</td><td>{kes(l.total!)}</td></tr>)}</tbody>
          <tfoot>
            {b.vatAdded > 0 && <tr><td colSpan={4}>VAT 16% on items marked +16%</td><td>{kes(b.vatAdded)}</td></tr>}
            <tr className="tot"><td colSpan={4}>Total (KES)</td><td>{kes(b.total)}</td></tr>
            {b.vatInInclusive > 0 && <tr><td colSpan={5} className="small">Includes VAT of KES {kes(b.vatInInclusive + b.vatAdded)}. Items marked VAT exempt carry no VAT.</td></tr>}
          </tfoot>
        </table>

        <section className="doc-terms">
          <div><h3>Scope of works</h3><p>{t('scope')}</p></div>
          <div><h3>Payment terms</h3><p>{t('paymentTerms')}</p>{co.bank && <p className="pre">{co.bank}</p>}</div>
          <div><h3>Warranty</h3><p>{t('warranty')}</p></div>
          <div><h3>Lead time</h3><p>{t('leadTime')}</p></div>
          {q.notes && <div><h3>Notes</h3><p className="pre">{q.notes}</p></div>}
        </section>

        <section className="doc-sign">
          <div><span>Accepted for the client</span><i />Name, signature and date</div>
          <div><span>For {co.legalName || 'the company'}</span><i />Name, signature and date</div>
        </section>
        <div className="doc-f">This quotation is valid until {longDate(until)}. Prices in Kenya shillings.</div>
      </article>
    </div>
  );
}
