import { useMemo } from 'react';
import { buildBoq, boqCsv, MOUNTING, PANEL_KES_PER_W, type Project, type MountingType, type Vat } from '@solarsage/engine';
import { panelBlockers } from './Panels';
import { findBattery } from './equipmentStore';

const kes = (v: number) => v.toLocaleString('en-KE', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const VAT_LABEL: Record<Vat, string> = { exempt: 'VAT exempt', inclusive: 'VAT inclusive', plus16: '+16% VAT' };

export const mountingOf = (p: Project): MountingType => ((p.boqMountingType as MountingType) in MOUNTING ? (p.boqMountingType as MountingType) : p.mounting === 'ground' ? 'ground' : 'pitched');

/** The BoQ for the design as it stands (null when the design is not complete). */
export function boqFrom(p: Project, r: ReturnType<typeof panelBlockers>) {
  if (!r.d) return null;
  const { d, panel, S, T, stale, fromMatch } = r;
  const count = S && T && !stale ? S * T : fromMatch!.modules;
  const bat = findBattery(p.batteryModelId);
  return buildBoq({
    panel: panel ? { id: panel.id, label: `${panel.brand} ${panel.model}`, watts: panel.watts, count } : null,
    inverter: d.inverter ? { id: d.inverter.id, label: `${d.inverter.brand} ${d.inverter.model}`, count: d.invCount } : null,
    controller: d.controller ? { id: d.controller.id, label: `${d.controller.brand} ${d.controller.model}`, count: d.ctrlCount } : null,
    battery: d.units > 0 ? { id: bat?.id ?? null, label: bat ? `${bat.brand} ${bat.model}` : `Battery unit ${d.unitKwh} kWh (no model picked)`, count: d.units } : null,
    mounting: mountingOf(p), overrides: p.boqPrices, extras: p.boqExtras
  });
}

/** Step 8: priced BoQ from the design. Locked until the panel step has no failures. */
export function BoqStep({ p, update, day, go }: { p: Project; update: (x: Partial<Project>) => void; day: { kw: number[]; label: string } | null; go: (i: number) => void }) {
  const r = useMemo(() => panelBlockers(p, day), [p, day]);
  const mounting = mountingOf(p);
  const boq = useMemo(() => boqFrom(p, r), [r, p]);

  if (!day || !r.d) return <div className="card"><div className="empty"><p>Finish the design first.</p><button className="pri" onClick={() => go(2)}>Go to load</button></div></div>;
  if (r.blockers.length) return <div className="card"><div className="card-h"><h2>Priced bill of quantities</h2><span className="tag">Step 8</span></div>
    <div className="notes warn"><div><p><b>Fix {r.blockers.length === 1 ? 'this' : `these ${r.blockers.length}`} in the design first:</b></p>{r.blockers.map((b, i) => <p key={i}>• {b}</p>)}</div></div>
    <div className="row"><button className="pri" onClick={() => go(6)}>Go to panels and strings</button></div></div>;
  const b = boq!;
  const setPrice = (key: string, v: string) => {
    const n = { ...(p.boqPrices ?? {}) };
    if (v === '' || !(parseFloat(v) >= 0)) delete n[key]; else n[key] = parseFloat(v);
    update({ boqPrices: n });
  };
  const extras = p.boqExtras ?? [];
  const setExtra = (id: string, x: Partial<(typeof extras)[number]>) => update({ boqExtras: extras.map(e => (e.id === id ? { ...e, ...x } : e)) });
  const csv = () => {
    const blob = new Blob([boqCsv(b.lines, b.total)], { type: 'text/csv' });
    const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = `${p.name || 'project'} BoQ.csv`; a.click(); URL.revokeObjectURL(a.href);
  };

  return (
    <section className="load">
      <div className="card">
        <div className="card-h"><h2>Priced bill of quantities <small>Retail prices; VAT as each price list states it</small></h2><span className="tag">Step 8</span></div>
        <div className="kpis">
          <div className="kpi accent"><b>KES {kes(b.total)}</b><span>Total{b.unpriced.length ? ` (${b.unpriced.length} line${b.unpriced.length > 1 ? 's' : ''} without a price)` : ''}</span></div>
          <div className="kpi"><b>KES {kes(b.exempt)}</b><span>VAT-exempt lines</span></div>
          <div className="kpi"><b>KES {kes(b.inclusive)}</b><span>VAT-inclusive lines (VAT KES {kes(b.vatInInclusive)} included)</span></div>
          <div className="kpi"><b>KES {kes(b.vatAdded)}</b><span>VAT added on +16% lines</span></div>
        </div>
        <div className="f4">
          <label className="field"><span>Mounting</span><div className="inp"><select value={mounting} onChange={e => update({ boqMountingType: e.target.value })}>
            {(Object.keys(MOUNTING) as MountingType[]).map(k => <option key={k} value={k}>{MOUNTING[k].label}</option>)}</select></div></label>
        </div>
      </div>

      <div className="card">
        <div className="tbl work boq"><table>
          <thead><tr><th>Item</th><th>Qty</th><th>Unit price (KES)</th><th>Total (KES)</th><th>VAT</th><th>Source</th></tr></thead>
          <tbody>
            {b.lines.filter(l => !l.key.startsWith('x-')).map(l => <tr key={l.key} className={l.total == null ? 'nop' : undefined}>
              <td>{l.item}{l.detail ? <small> · {l.detail}</small> : null}{l.note ? <small className="warnt"> · {l.note}</small> : null}</td>
              <td>{l.qty.toLocaleString('en-KE')} {l.unit}{l.qty === 1 || l.unit === 'Wp' ? '' : 's'}</td>
              <td><input type="number" min="0" step="any" className={l.overridden ? 'own' : undefined} value={p.boqPrices?.[l.key] ?? ''} placeholder={l.unitPrice != null && !l.overridden ? String(l.unitPrice) : 'enter price'} onChange={e => setPrice(l.key, e.target.value)} /></td>
              <td>{l.total != null ? kes(l.total) : <span className="na">no price</span>}</td>
              <td>{VAT_LABEL[l.vat]}</td>
              <td><small>{l.source}{l.sku ? ` · ${l.sku}` : ''}</small></td></tr>)}
            {extras.map(e => <tr key={e.id}>
              <td><input value={e.item} placeholder="Item" onChange={ev => setExtra(e.id, { item: ev.target.value })} /></td>
              <td><input type="number" min="0" step="any" value={e.qty} onChange={ev => setExtra(e.id, { qty: Math.max(0, +ev.target.value) })} /></td>
              <td><input type="number" min="0" step="any" value={e.unitPrice} onChange={ev => setExtra(e.id, { unitPrice: Math.max(0, +ev.target.value) })} /></td>
              <td>{kes(e.qty * e.unitPrice)}</td>
              <td><select value={e.vat} onChange={ev => setExtra(e.id, { vat: ev.target.value as Vat })}><option value="exempt">VAT exempt</option><option value="inclusive">VAT inclusive</option><option value="plus16">+16% VAT</option></select></td>
              <td><button className="link" onClick={() => update({ boqExtras: extras.filter(x => x.id !== e.id) })}>Remove</button></td></tr>)}
          </tbody>
          <tfoot>
            {b.vatAdded > 0 && <tr><td colSpan={3}>VAT 16% on +16% lines</td><td>{kes(b.vatAdded)}</td><td colSpan={2}></td></tr>}
            <tr><td colSpan={3}>Total</td><td>{kes(b.total)}</td><td colSpan={2}></td></tr>
          </tfoot>
        </table></div>
        <div className="row">
          <button onClick={() => update({ boqExtras: [...extras, { id: Math.random().toString(36).slice(2, 9), item: '', qty: 1, unitPrice: 0, vat: 'inclusive' }] })}>Add a line</button>
          <button onClick={csv}>Download CSV</button>
          <button onClick={() => window.print()}>Print</button>
        </div>
        <p className="hint">Panels at a flat KES {PANEL_KES_PER_W}/W. GX prices are the retail column, valid from 1 Oct 2026; Livoltek prices are EPC L2 list, W4 September 2026. Type a unit price to replace any line's price; clear it to go back to the list. Re-check prices with the supplier before quoting.</p>
        {b.unpriced.length > 0 && <div className="check warn"><b>{b.unpriced.length === 1 ? 'One line has' : `${b.unpriced.length} lines have`} no price on file</b><p>{b.unpriced.map(l => l.item).join(', ')}: the price lists we have don't include {b.unpriced.length === 1 ? 'it' : 'them'}. Type the unit price you were quoted.</p></div>}
      </div>
    </section>
  );
}
