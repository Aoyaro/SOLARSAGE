import { useMemo } from 'react';
import { PANELS, DEFAULT_PANEL_ID, moduleCount, suggestLayout, stringChecks, seriesRange, maxStringsPerMppt, refillCheck, type Project, type PanelModel } from '@solarsage/engine';
import { Field, Kpi, OwnerOnly } from './ui';
import { currentDesign } from './design';

const fmt = (v: number, d = 2) => v.toLocaleString('en-KE', { minimumFractionDigits: d, maximumFractionDigits: d });
const MAKER: Record<string, string> = { jinko: 'Jinko', longi: 'LONGi', canadian: 'Canadian Solar', trina: 'Trina', ja: 'JA Solar' };

export function panelFor(p: Project): PanelModel {
  return PANELS.find(x => x.id === p.panelId)
    ?? PANELS.find(x => x.brand === MAKER[p.moduleManufacturer] && x.watts === p.moduleWatts && x.range === 'utility')
    ?? PANELS.find(x => x.id === DEFAULT_PANEL_ID)!;
}

/** What still blocks moving on from the panel step (Amos, 13 Dec 2026: fix failures before proceeding). */
export function panelBlockers(p: Project, day: { kw: number[] } | null) {
  const d = currentDesign(p, day);
  if (!d) return { d: null, blockers: ['Load and generation are needed first.'] } as const;
  const panel = panelFor(p);
  const inv = d.pvInput;
  const S = p.stringSeries ?? null, T = p.stringCount ?? null;
  const tColdC = p.tColdC ?? 5, tCellHotC = p.tCellHotC ?? 70;
  const fromMatch = moduleCount(p.trialKwp, panel.watts);
  const layoutKwp = S && T ? (S * T * panel.watts) / 1000 : null;
  const stale = layoutKwp != null && Math.abs(layoutKwp - p.trialKwp) > 1e-6;
  const sc = inv && S && T ? stringChecks({ panel, inverter: inv, inverterCount: d.pvCount, series: S, strings: T, tColdC, tCellHotC }) : null;
  if (sc && d.pvLimitSoft) sc.checks.forEach(c => { if (c.key === 'kwp' && c.level === 'fail') c.level = 'warn'; });
  const refill = refillCheck(d.m.deficit, d.m.surplus, d.b);
  const totalKw = d.inverter ? d.inverter.ratedKw * d.invCount : 0;
  const blockers: string[] = [];
  if (!d.inverter) blockers.push('No inverter chosen that suits this design.');
  else {
    if (totalKw < d.inv.continuousKw - 1e-9) blockers.push(d.gridTie ? `The inverter is too small for a ${p.trialKwp} kWp array at DC/AC ratio ${d.dcAc}.` : 'The inverter is too small for the continuous rating.');
    if (!d.vOk) blockers.push('The battery voltage does not suit the inverter.');
  }
  if (!S || !T) blockers.push('Choose a string layout.');
  else if (stale) blockers.push(`The array was changed to ${fmt(p.trialKwp)} kWp in hourly match; the string layout is for ${fmt(layoutKwp!)} kWp.`);
  sc?.checks.filter(c => c.level === 'fail').forEach(c => blockers.push(`${c.label}: ${fmt(c.value!, c.unit === 'A' ? 1 : c.unit === 'kWp' ? 2 : 0)} ${c.unit} against ${c.limit} ${c.unit}.`));
  if (!refill.pass && !d.gridTie) blockers.push(`The array cannot refill the battery each day (puts back ${fmt(refill.storableKwh)} kWh, the battery gives out ${fmt(refill.drawnKwh)} kWh).`);
  return { d, panel, inv, S, T, tColdC, tCellHotC, fromMatch, layoutKwp, stale, sc, refill, blockers } as const;
}

/** Step 7: panels and strings. The module count follows hourly match both ways. */
export function PanelStep({ p, update, day, go }: { p: Project; update: (x: Partial<Project>) => void; day: { kw: number[]; label: string } | null; go: (i: number) => void }) {
  const r = useMemo(() => panelBlockers(p, day), [p, day]);
  if (!day) return <div className="card"><div className="empty"><p>Generation is needed first.</p><button className="pri" onClick={() => go(1)}>Go to site and generation</button></div></div>;
  if (!r.d) return <div className="card"><div className="empty"><p>The load in use is empty.</p><button className="pri" onClick={() => go(2)}>Go to load</button></div></div>;
  const { d, panel, inv, S, T, tColdC, tCellHotC, fromMatch, layoutKwp, stale, sc, refill, blockers } = r;
  const sug = inv ? suggestLayout(fromMatch.modules, panel, inv, d.pvCount, tColdC, tCellHotC) : null;
  const range = inv ? seriesRange(panel, inv, tColdC, tCellHotC) : null;
  const perMpptMax = inv ? maxStringsPerMppt(panel, inv, tCellHotC) : null;
  const setLayout = (s: number, t: number, pnl = panel) => update({ stringSeries: s, stringCount: t, trialKwp: Math.round(s * t * pnl.watts) / 1000 });
  const pickPanel = (id: string) => {
    const np = PANELS.find(x => x.id === id)!;
    update({ panelId: id, moduleWatts: np.watts, stringSeries: null, stringCount: null });
  };
  const families = [...new Set(PANELS.map(x => `${x.range}|${x.brand} ${x.family}`))];
  const lvl = (l: string) => (l === 'ok' ? 'check ok' : l === 'fail' ? 'check fail' : 'check warn');
  const modules = S && T ? S * T : fromMatch.modules;
  const kwp = (modules * panel.watts) / 1000;

  return (
    <section className="load">
      <div className="card">
        <div className="card-h"><h2>Panels and strings <small>Starts from the array size in hourly match; changing the panels here changes it there</small></h2><span className="tag">Step 7</span></div>
        <div className="kpis">
          <Kpi value={fmt(kwp)} unit="kWp" label={S && T && !stale ? 'Array from the string layout' : 'Array from hourly match'} />
          <Kpi accent value={String(modules)} unit="panels" label={`${panel.brand} ${panel.model}`} />
          <Kpi value={S && T ? `${T} × ${S}` : '—'} label={S && T ? `strings × panels in series` : 'String layout not chosen'} />
          <Kpi value={inv ? `${d.pvCount} × ${inv.mppts ?? '?'}` : '—'} label={inv ? `MPPT inputs (${d.controller ? `${d.pvCount} × ` : ''}${inv.brand} ${inv.model})` : 'No inverter'} />
        </div>
        <p className="hint">Hourly match array: <b>{fmt(p.trialKwp)} kWp</b> = {fromMatch.modules} × {panel.watts} W panels{fromMatch.installedKwp !== p.trialKwp ? ` (${fmt(fromMatch.installedKwp)} kWp installed)` : ''}. <button className="link" onClick={() => go(3)}>Change in hourly match</button></p>
      </div>

      <div className="cards2">
        <div className="card">
          <div className="ch-h"><h3>Panel</h3></div>
          <div className="f4">
            <label className="field wide"><span>Panel model</span>
              <select value={panel.id} onChange={e => pickPanel(e.target.value)}>
                {families.map(f => { const [rg, name] = f.split('|'); return <optgroup key={f} label={`${name} · ${rg === 'utility' ? 'large' : 'residential'}`}>
                  {PANELS.filter(x => `${x.range}|${x.brand} ${x.family}` === f).map(x => <option key={x.id} value={x.id}>{x.brand} {x.model} · {x.watts} W</option>)}</optgroup>; })}
              </select></label>
            <Field label="Coldest morning" unit="°C"><input type="number" step="1" value={tColdC} onChange={e => { const v = parseFloat(e.target.value); if (isFinite(v)) update({ tColdC: v }); }} /></Field>
            <Field label="Hottest cell" unit="°C"><input type="number" step="1" value={tCellHotC} onChange={e => { const v = parseFloat(e.target.value); if (isFinite(v)) update({ tCellHotC: v }); }} /></Field>
          </div>
          <div className="spec"><div className="tbl"><table><tbody>
            {([['Rating', `${panel.watts} W`], ['Vmp / Imp', `${panel.vmp} V / ${panel.imp} A`], ['Voc / Isc', `${panel.voc} V / ${panel.isc} A`], ['Efficiency', panel.effPct != null ? `${panel.effPct} %` : null],
              ['Temperature coefficients', `Pmax ${panel.tcPmaxPct} %/°C, Voc ${panel.tcVocPct} %/°C, Isc +${panel.tcIscPct} %/°C`], ['Max system voltage', panel.maxSystemV != null ? `${panel.maxSystemV} V` : null],
              ['Max series fuse', panel.fuseA != null ? `${panel.fuseA} A` : null], ['Size', `${panel.sizeMm} mm`], ['Weight', panel.kg != null ? `${panel.kg} kg` : null]] as [string, string | null][])
              .map(([k, v]) => <tr key={k}><th>{k}</th><td>{v ?? <span className="na">not on datasheet</span>}</td></tr>)}
          </tbody></table></div>
          <p className="hint">Source: <a href={panel.source.url} target="_blank" rel="noreferrer">maker's datasheet</a>{panel.source.note ? `. ${panel.source.note}.` : ''}</p></div>
          {panel.incomplete && <div className="check warn"><b>Datasheet partly read</b><p>{panel.source.note}. Confirm against the printed datasheet.</p></div>}
        </div>

        <div className="card">
          <div className="ch-h"><h3>String layout</h3>{range && <span className="hint">{range.max != null ? `${range.min} to ${range.max} panels in series` : 'Series limits not on the inverter datasheet'}{perMpptMax != null ? `; up to ${perMpptMax} string${perMpptMax === 1 ? '' : 's'} per MPPT` : ''}</span>}</div>
          {!inv && <div className="check fail"><b>No inverter chosen</b><p><button className="link" onClick={() => go(4)}>Choose the inverter</button></p></div>}
          {inv && <>
            <div className="f4">
              <Field label="Panels in series"><input type="number" min="1" step="1" value={S ?? ''} placeholder={sug ? String(sug.series) : ''}
                onChange={e => { const v = Math.round(+e.target.value); if (v >= 1) setLayout(v, T ?? sug?.strings ?? 1); }} /></Field>
              <Field label="Strings"><input type="number" min="1" step="1" value={T ?? ''} placeholder={sug ? String(sug.strings) : ''}
                onChange={e => { const v = Math.round(+e.target.value); if (v >= 1) setLayout(S ?? sug?.series ?? 1, v); }} /></Field>
            </div>
            {sug && (!S || !T || stale || sug.series !== S || sug.strings !== T) && <div className="check warn"><b>Suggested: {sug.strings} string{sug.strings === 1 ? '' : 's'} of {sug.series} = {sug.modules} panels ({fmt(sug.modules * panel.watts / 1000)} kWp)</b>
              <p>{sug.modules !== fromMatch.modules ? `Hourly match asks for ${fromMatch.modules} panels; this layout ${sug.modules > fromMatch.modules ? 'adds' : 'drops'} ${Math.abs(sug.modules - fromMatch.modules)} and sets the array to ${fmt(sug.modules * panel.watts / 1000)} kWp. ` : 'Same panel count as hourly match. '}
                <button className="sm" onClick={() => setLayout(sug.series, sug.strings)}>Use this layout</button></p></div>}
            {!sug && range && <div className="check fail"><b>No layout fits this panel and inverter</b><p>The voltage window or current per MPPT cannot be met. Choose another panel or inverter.</p></div>}
            {S && T && sc && <StringDiagram label={d.controller ? 'Charge controller' : 'Inverter'} invCount={d.pvCount} mppts={inv.mppts ?? 1} strings={T} series={S} />}
            <OwnerOnly>{S && T && sc && <p className="hint">Voc cold = {panel.voc} × (1 {panel.tcVocPct < 0 ? '−' : '+'} {Math.abs(panel.tcVocPct) / 100} × ({tColdC} − 25)) × {S} = <b>{fmt(sc.vocCold, 1)} V</b>. Vmp hot = {panel.vmp} × (1 − {Math.abs(panel.tcPmaxPct) / 100} × ({tCellHotC} − 25)) × {S} = <b>{fmt(sc.vmpHot, 1)} V</b> (Pmax coefficient used for Vmp). Isc hot = {panel.isc} × (1 + {panel.tcIscPct / 100} × ({tCellHotC} − 25)) = {fmt(sc.iscHot)} A per string; {sc.perMppt} per MPPT.</p>}</OwnerOnly>
          </>}
        </div>
      </div>

      {inv && S && T && sc && <div className="card">
        <div className="ch-h"><h3>String checks</h3><span className="hint">Coldest morning {tColdC} °C, hottest cell {tCellHotC} °C</span></div>
        <div className="cards2">{sc.checks.map(c => <div key={c.key} className={lvl(c.level)}><b>{c.label}</b>
          <p>{c.value != null ? `${fmt(c.value, c.unit === 'V' ? 0 : c.unit === 'A' ? 1 : 2)} ${c.unit}` : ''} {c.limit != null ? `${c.level === 'ok' ? 'within' : 'against'} ${c.key === 'vmp-hot' ? 'the minimum of' : 'the limit of'} ${c.limit} ${c.unit}` : '— limit not on the inverter datasheet, not checked'}.
            {c.key === 'vmp-cold' && c.level === 'warn' ? ' The inverter tracks below its best point on cold mornings; not unsafe.' : ''}
            {c.key === 'imp' && c.level === 'warn' ? ' The inverter limits the current, so some power is lost at midday.' : ''}
            {c.key === 'kwp' && c.level === 'warn' ? ' Allowed for this controller: it limits its own output, so some midday power is lost.' : ''}{c.key === 'kwp' && c.level === 'fail' ? <> <button className="link" onClick={() => go(4)}>Change the inverter</button></> : ''}</p></div>)}
          {sc.fusesNeeded && <div className="check warn"><b>String fuses needed</b><p>{sc.perMppt} strings share an MPPT, so a faulted string can see more than the {panel.fuseA} A fuse rating. Fit a fuse in each string.</p></div>}
          <div className={refill.pass ? 'check ok' : 'check fail'}><b>{refill.pass ? 'This array can refill the battery each day' : 'This array cannot refill the battery each day'}</b>
            <p>Puts back {fmt(refill.storableKwh)} kWh; the battery gives out {fmt(refill.drawnKwh)} kWh.{!refill.pass && <> <button className="link" onClick={() => go(3)}>Change the array in hourly match</button></>}</p></div>
        </div>
      </div>}

      <div className={blockers.length ? 'notes warn' : 'notes'} role="status">
        {blockers.length ? <div><p><b>Fix {blockers.length === 1 ? 'this' : `these ${blockers.length}`} before moving on:</b></p>{blockers.map((b, i) => <p key={i}>• {b}</p>)}</div>
          : <p><b>All checks pass.</b> The design is ready for the priced bill of quantities.</p>}
      </div>
    </section>
  );
}

function StringDiagram({ label, invCount, mppts, strings, series }: { label: string; invCount: number; mppts: number; strings: number; series: number }) {
  const total = invCount * mppts;
  // spread the strings round the units first, then round each unit's MPPTs
  const per = new Array(total).fill(0);
  for (let k = 0; k < strings; k++) per[(k % invCount) * mppts + (Math.floor(k / invCount) % mppts)]++;
  return <div className="sdiag">{Array.from({ length: invCount }, (_, k) => <div key={k} className="sinv"><span>{label} {k + 1}</span>
    {Array.from({ length: mppts }, (_, j) => { const n = per[k * mppts + j]; return <div key={j} className={n ? 'smppt' : 'smppt empty'}><i>MPPT {j + 1}</i>
      {n ? Array.from({ length: n }, (_, s) => <div key={s} className="sstr">{Array.from({ length: Math.min(series, 30) }, (_, m) => <b key={m} />)}<em>{series} in series</em></div>) : <em>unused</em>}</div>; })}</div>)}</div>;
}
