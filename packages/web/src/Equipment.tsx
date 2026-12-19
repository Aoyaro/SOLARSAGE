import { useState } from 'react';
import type { BatteryModel, InverterModel } from '@solarsage/engine';
import { allBatteries, allInverters, loadCustom, saveCustom, putDatasheet, getDatasheet, pdfText, guessBattery, guessInverter } from './equipmentStore';

type Kind = 'battery' | 'inverter';
const v = (x: number | null | undefined, u = '') => (x == null ? <i className="na">not on datasheet</i> : <>{x}{u && ` ${u}`}</>);

/** Datasheet values of the selected model, with its source. */
export function SpecTable({ kind, m }: { kind: Kind; m: BatteryModel | InverterModel }) {
  const rows: [string, React.ReactNode][] = kind === 'battery' ? (() => {
    const b = m as BatteryModel;
    return [['Energy per unit', v(b.kwh, 'kWh')], ['Nominal voltage', v(b.nominalV, 'V')], ['Capacity', v(b.ah, 'Ah')], ['Max depth of discharge', v(b.maxDodPct, '%')],
      ['Max charge current', v(b.maxChargeA, 'A')], ['Max discharge current', v(b.maxDischargeA, 'A')], ['Units in parallel', v(b.maxParallel)],
      ['Cycle life', b.cycles ?? v(null)], ['Weight', v(b.weightKg, 'kg')], ['Type', `${b.chemistry}, ${b.bus === 'LV' ? 'low voltage (48 V class)' : 'high voltage'}`]];
  })() : (() => {
    const i = m as InverterModel;
    if (i.kind === 'inverter-charger') return [['Type', `Inverter/charger, ${i.phase} phase; solar through MPPT charge controllers`], ['Rated output', v(i.ratedKw, 'kW')], ['Surge', i.surge ?? v(null)],
      ['Battery voltage', `${i.batteryVmin}–${i.batteryVmax} V`], ['AC charger current', v(i.maxChargeA, 'A')], ['PV input', 'None: add charge controllers'], ['Units in parallel', v(i.maxParallel)]];
    if (i.kind === 'grid-tie') return [['Type', `Grid-tie (no battery), ${i.phase} phase`], ['Rated output', v(i.ratedKw, 'kW')],
      ['Max PV input', v(i.maxPvKw, 'kWp')], ['Max DC voltage', v(i.maxDcV, 'V')], ['MPPT range', i.mpptMinV != null && i.mpptMaxV != null ? `${i.mpptMinV}–${i.mpptMaxV} V` : v(null)],
      ['MPPTs', v(i.mppts)], ['Max current per MPPT', v(i.maxImpptA, 'A')], ['Isc per MPPT', v(i.iscMpptA, 'A')], ['Max efficiency', v(i.maxEffPct, '%')]];
    return [['Type', `${i.kind === 'off-grid' ? 'OFF-GRID (not hybrid)' : 'Hybrid'}, ${i.phase} phase`], ['Rated output', v(i.ratedKw, 'kW')], ['Surge', i.surge ?? v(null)],
      ['Battery voltage', `${i.batteryVmin}–${i.batteryVmax} V`], ['Max charge current', v(i.maxChargeA, 'A')], ['Max discharge current', v(i.maxDischargeA, 'A')],
      ['Max PV input', v(i.maxPvKw, 'kWp')], ['Max DC voltage', v(i.maxDcV, 'V')], ['MPPT range', i.mpptMinV != null && i.mpptMaxV != null ? `${i.mpptMinV}–${i.mpptMaxV} V` : v(null)],
      ['MPPTs', v(i.mppts)], ['Max current per MPPT', v(i.maxImpptA, 'A')], ['Isc per MPPT', v(i.iscMpptA, 'A')], ['Units in parallel', v(i.maxParallel)], ['Max efficiency', v(i.maxEffPct, '%')]];
  })();
  const open = async () => { if (!m.attachmentId) return; const f = await getDatasheet(m.attachmentId); if (f) window.open(URL.createObjectURL(f), '_blank'); };
  return (
    <div className="spec">
      <table className="tbl"><tbody>{rows.map(([k, x]) => <tr key={k}><th>{k}</th><td>{x}</td></tr>)}</tbody></table>
      <p className="hint">
        {m.custom ? 'Your own entry. ' : 'Source: '}
        {m.source.url && <a href={m.source.url} target="_blank" rel="noreferrer">maker's datasheet</a>}
        {m.attachmentId && <> <button className="link" onClick={open}>Open the attached datasheet</button></>}
        {m.source.note && <> {m.source.note}</>}
      </p>
    </div>
  );
}

/** Dropdown of catalogue and custom models, plus "Add your own". */
export function ModelPicker({ kind, value, onPick, filter, generic }: { kind: Kind; value: string | null | undefined; onPick: (id: string | null) => void; filter?: (m: any) => boolean; generic: string }) {
  const [adding, setAdding] = useState(false);
  const [, bump] = useState(0);
  const list = (kind === 'battery' ? allBatteries() : allInverters()) as (BatteryModel | InverterModel)[];
  const brands = [...new Set(list.map(m => m.custom ? 'Your equipment' : m.brand))];
  return (
    <>
      <div className="picker">
        <select value={value ?? ''} onChange={e => e.target.value === '+' ? setAdding(true) : onPick(e.target.value || null)}>
          <option value="">{generic}</option>
          {brands.map(b => <optgroup key={b} label={b}>{list.filter(m => (m.custom ? 'Your equipment' : m.brand) === b).map(m => {
            const off = filter && !filter(m);
            return <option key={m.id} value={m.id}>{m.custom ? `${m.brand} ` : ''}{m.model}{(m as InverterModel).incomplete ? ' (datasheet incomplete)' : ''}{off ? ' (does not suit this design)' : ''}</option>;
          })}</optgroup>)}
          <option value="+">+ Add your own {kind}…</option>
        </select>
      </div>
      {adding && <CustomForm kind={kind} onClose={id => { setAdding(false); bump(x => x + 1); if (id) onPick(id); }} />}
    </>
  );
}

const BAT_FIELDS: [keyof BatteryModel, string, string][] = [['kwh', 'Energy per unit', 'kWh'], ['nominalV', 'Nominal voltage', 'V'], ['ah', 'Capacity', 'Ah'], ['maxDodPct', 'Max depth of discharge', '%'],
  ['maxChargeA', 'Max charge current', 'A'], ['maxDischargeA', 'Max discharge current', 'A'], ['maxParallel', 'Units in parallel', ''], ['weightKg', 'Weight', 'kg']];
const INV_FIELDS: [keyof InverterModel, string, string][] = [['ratedKw', 'Rated output', 'kW'], ['batteryVmin', 'Battery voltage, min', 'V'], ['batteryVmax', 'Battery voltage, max', 'V'],
  ['maxChargeA', 'Max charge current', 'A'], ['maxDischargeA', 'Max discharge current', 'A'], ['maxPvKw', 'Max PV input', 'kWp'], ['maxDcV', 'Max DC voltage', 'V'],
  ['mpptMinV', 'MPPT range, min', 'V'], ['mpptMaxV', 'MPPT range, max', 'V'], ['mppts', 'MPPTs', ''], ['maxImpptA', 'Max current per MPPT', 'A'], ['iscMpptA', 'Isc per MPPT', 'A'],
  ['maxParallel', 'Units in parallel', ''], ['maxEffPct', 'Max efficiency', '%']];
const REQUIRED: Record<Kind, string[]> = { battery: ['kwh', 'nominalV', 'maxDodPct'], inverter: ['ratedKw', 'batteryVmin', 'batteryVmax'] };

/** Type the datasheet values; attach the PDF or photo; a text PDF pre-fills what it can, for you to confirm. */
function CustomForm({ kind, onClose }: { kind: Kind; onClose: (id: string | null) => void }) {
  const fields = kind === 'battery' ? BAT_FIELDS : INV_FIELDS;
  const [brand, setBrand] = useState(''); const [model, setModel] = useState('');
  const [vals, setVals] = useState<Record<string, string>>({});
  const [guessed, setGuessed] = useState<Set<string>>(new Set());
  const [file, setFile] = useState<File | null>(null);
  const [msg, setMsg] = useState('');
  const [phase, setPhase] = useState<'single' | 'three'>('single');
  const [invKind, setInvKind] = useState<'hybrid' | 'off-grid'>('hybrid');

  const onFile = async (f: File) => {
    setFile(f); setMsg('');
    if (f.type !== 'application/pdf') { setMsg('Photo attached. Type the values while looking at it.'); return; }
    try {
      const t = await pdfText(f);
      if (t.replace(/\s/g, '').length < 50) { setMsg('This PDF has no readable text (scanned). Type the values.'); return; }
      const g = kind === 'battery' ? guessBattery(t) : guessInverter(t);
      const found = Object.entries(g).filter(([, x]) => x != null && isFinite(x as number)) as [string, number][];
      setVals(s => { const n = { ...s }; for (const [k, x] of found) if (!n[k]) n[k] = String(x); return n; });
      setGuessed(new Set(found.map(([k]) => k)));
      setMsg(found.length ? `Read ${found.length} value(s) from the PDF. Highlighted values must be checked against the datasheet.` : 'No values recognised in the PDF. Type them.');
    } catch { setMsg('Could not read the PDF. Type the values.'); }
  };
  const missing = REQUIRED[kind].filter(k => !(parseFloat(vals[k]) > 0));
  const save = async () => {
    if (!brand.trim() || !model.trim() || missing.length) return;
    const id = 'custom-' + crypto.randomUUID();
    let attachmentId: string | null = null;
    if (file) { attachmentId = id; try { await putDatasheet(id, file); } catch { attachmentId = null; } }
    const n = (k: string) => (vals[k] === undefined || vals[k] === '' ? null : parseFloat(vals[k]));
    const c = loadCustom();
    if (kind === 'battery') {
      const kwh = n('kwh')!, V = n('nominalV')!;
      c.batteries.push({ id, brand: brand.trim(), model: model.trim(), chemistry: 'Lithium', nominalV: V, kwh, ah: n('ah'), maxDodPct: n('maxDodPct')!,
        maxChargeA: n('maxChargeA'), maxDischargeA: n('maxDischargeA'), maxParallel: n('maxParallel'), cycles: null, weightKg: n('weightKg'), bus: V > 100 ? 'HV' : 'LV',
        source: { url: '', note: file ? `Values typed from ${file.name}.` : 'Values typed in.' }, custom: true, attachmentId });
    } else {
      c.inverters.push({ id, brand: brand.trim(), model: model.trim(), kind: invKind, phase, ratedKw: n('ratedKw')!, surge: null, batteryVmin: n('batteryVmin')!, batteryVmax: n('batteryVmax')!,
        maxChargeA: n('maxChargeA'), maxDischargeA: n('maxDischargeA'), maxPvKw: n('maxPvKw'), maxDcV: n('maxDcV'), mpptMinV: n('mpptMinV'), mpptMaxV: n('mpptMaxV'), mppts: n('mppts'),
        maxImpptA: n('maxImpptA'), iscMpptA: n('iscMpptA'), maxParallel: n('maxParallel'), maxEffPct: n('maxEffPct'),
        source: { url: '', note: file ? `Values typed from ${file.name}.` : 'Values typed in.' }, custom: true, attachmentId });
    }
    saveCustom(c); onClose(id);
  };
  return (
    <div className="custom card">
      <div className="card-h"><h3>Add your own {kind}</h3><button className="link" onClick={() => onClose(null)}>Cancel</button></div>
      <div className="f4">
        <label className="field"><span>Brand</span><div className="inp"><input value={brand} onChange={e => setBrand(e.target.value)} /></div></label>
        <label className="field"><span>Model</span><div className="inp"><input value={model} onChange={e => setModel(e.target.value)} /></div></label>
        {kind === 'inverter' && <>
          <label className="field"><span>Type</span><div className="inp"><select value={invKind} onChange={e => setInvKind(e.target.value as any)}><option value="hybrid">Hybrid</option><option value="off-grid">Off-grid</option></select></div></label>
          <label className="field"><span>Phase</span><div className="inp"><select value={phase} onChange={e => setPhase(e.target.value as any)}><option value="single">Single</option><option value="three">Three</option></select></div></label>
        </>}
        <label className="field"><span>Datasheet (PDF or photo)</span><div className="inp"><input type="file" accept="application/pdf,image/*" onChange={e => { const f = e.target.files?.[0]; if (f) onFile(f); }} /></div></label>
      </div>
      {msg && <p className="hint">{msg}</p>}
      <div className="f4">
        {fields.map(([k, label, unit]) => (
          <label key={k} className={`field${guessed.has(k) ? ' guessed' : ''}`}><span>{label}{REQUIRED[kind].includes(k) ? ' *' : ''}</span>
            <div className="inp"><input type="number" step="any" value={vals[k] ?? ''} onChange={e => { setVals(s => ({ ...s, [k]: e.target.value })); setGuessed(g => { const n = new Set(g); n.delete(k); return n; }); }} />{unit && <em>{unit}</em>}</div></label>
        ))}
      </div>
      {guessed.size > 0 && <p className="hint warn">Highlighted values were read from the PDF. Check each one against the datasheet (editing a box marks it as checked). <button className="link" onClick={() => setGuessed(new Set())}>I have checked them all</button></p>}
      <div className="row"><button className="pri" disabled={!brand.trim() || !model.trim() || missing.length > 0 || guessed.size > 0} onClick={save}>Save {kind}</button>
        {(missing.length > 0 || !brand.trim() || !model.trim()) && <span className="hint">Brand, model and the starred values are needed.</span>}
        {guessed.size > 0 && <span className="hint">Confirm the highlighted values first.</span>}</div>
    </div>
  );
}
