import { useMemo } from 'react';
import { pvRatioCheck, CHARGE_CONTROLLERS, SURVEY_LINE, type Project } from '@solarsage/engine';
import { Field, Kpi, OwnerOnly } from './ui';
import { currentDesign } from './design';
import { ModelPicker, SpecTable } from './Equipment';

const fmt = (v: number, d = 2) => v.toLocaleString('en-KE', { minimumFractionDigits: d, maximumFractionDigits: d });

/** Step 6: inverter. Continuous rating = (peak ÷ 0.8) × (1 + margin), Amos's formula; the model's datasheet drives the checks. */
export function InverterStep({ p, update, day, go }: { p: Project; update: (x: Partial<Project>) => void; day: { kw: number[]; label: string } | null; go: (i: number) => void }) {
  const d = useMemo(() => currentDesign(p, day), [p, day]);
  if (!day) return <div className="card"><div className="empty"><p>Generation is needed first.</p><button className="pri" onClick={() => go(1)}>Go to site and generation</button></div></div>;
  if (!d) return <div className="card"><div className="empty"><p>The load in use is empty.</p><button className="pri" onClick={() => go(2)}>Go to load</button></div></div>;
  const { inv, inverter, invNeeded, invCount, recInv, units, unitKwh, batteryV, chargeKw, chargeable, maxUnits, vOk, b } = d;
  const totalKw = inverter ? inverter.ratedKw * invCount : 0;
  const { controller, ctrlCount, ctrlNeeded } = d;
  const pvLimit = controller ? (controller.pvW48 * ctrlCount) / 1000 : inverter ? (inverter.maxPvKw != null ? inverter.maxPvKw * invCount : null) : null;
  const pvFallback = inverter && !controller && pvLimit == null ? pvRatioCheck(p.trialKwp, totalKw, p.inverterPvRatio) : null;
  const intervalPeak = p.loadMode === 'logger' ? p.loadSource?.peakKw : undefined;
  const auto = !p.inverterModelId;
  // cookers that overlap for part of an hour draw more at once than the hourly load shows
  const together = !d.gridTie && p.loadMode === 'schedule' && p.schedule.some(l => l.id.startsWith(SURVEY_LINE)) ? p.survey?.applied?.peakKw : undefined;
  const gt = d.gridTie;

  return (
    <section className="load">
      <div className="card">
        <div className="card-h"><h2>Inverter <small>{gt ? 'Sized from the array' : 'Sized from the peak load'}; checked against the chosen model's datasheet</small></h2><span className="tag">{gt ? "Step 5 · grid-tie" : "Step 5"}</span></div>
        <div className="kpis">
          {gt ? <Kpi value={fmt(p.trialKwp)} unit="kWp" label="Solar array" /> : <Kpi value={fmt(d.peakKw)} unit="kW" label="Peak hourly load" />}
          <Kpi accent value={fmt(inv.continuousKw)} unit="kW" label={gt ? 'Inverter AC rating needed' : 'Continuous rating needed'} />
          <Kpi value={inverter ? `${invCount} × ${fmt(inverter.ratedKw, inverter.ratedKw % 1 ? 1 : 0)}` : '—'} unit="kW" label={inverter ? `${inverter.brand} ${inverter.model}${auto ? ' (recommended)' : ''}` : 'No model suits this design'} />
          {gt ? <Kpi value={fmt(d.dcAc)} label="DC/AC ratio" /> : <Kpi value={chargeKw != null ? fmt(chargeKw) : '—'} unit="kW" label={chargeKw != null ? 'Battery charging power' : 'Charging power not on datasheet'} />}
        </div>
        {gt && <p className="hint">Grid-tie: the grid covers the load peaks, so the inverter is sized from the array. The site's peak load is {fmt(d.peakKw)} kW.</p>}
        <OwnerOnly>{gt ? <p className="hint">{fmt(p.trialKwp)} kWp ÷ {d.dcAc} DC/AC = <b>{fmt(inv.continuousKw)} kW</b> AC.</p> : <p className="hint">Peak {fmt(d.peakKw)} kW ÷ 0.8 = {fmt(inv.deratedKw)} kW derated; × {1 + inv.marginPct / 100} margin = <b>{fmt(inv.continuousKw)} kW</b> continuous.</p>}</OwnerOnly>
        {!gt && intervalPeak != null && <p className="hint">The logger's highest interval reading was {fmt(intervalPeak)} kW. Use the surge rating below to judge short peaks.</p>}
      </div>

      <div className="cards2">
        <div className="card">
          <div className="ch-h"><h3>Model</h3></div>
          <div className="f4">
            <label className="field wide"><span>Inverter model</span>
              <ModelPicker kind="inverter" value={p.inverterModelId} generic={recInv ? `Recommended: ${recInv.count} × ${recInv.m.brand} ${recInv.m.model}` : 'No catalogue model suits; add your own'}
                filter={(x: any) => (gt ? x.kind === 'grid-tie' : x.kind !== 'grid-tie' && x.batteryVmin <= batteryV && batteryV <= x.batteryVmax)}
                onPick={id => update({ inverterModelId: id, inverterCount: null })} /></label>
            <Field label="Phase"><select value={p.inverterPhase} onChange={e => update({ inverterPhase: e.target.value, inverterModelId: null, inverterCount: null })}>
              <option value="single">Single phase</option><option value="three">Three phase</option><option value="any">Any</option></select></Field>
            {gt ? <Field label="DC/AC ratio"><input type="number" min="0.8" max="1.6" step="0.05" value={d.dcAc} onChange={e => { const v = parseFloat(e.target.value); if (v >= 0.8 && v <= 1.6) update({ gtDcAc: v }); }} /></Field>
              : <Field label="Margin" unit="%"><input type="number" min="0" step="5" value={p.inverterMarginPct} onChange={e => { const v = parseFloat(e.target.value); if (isFinite(v) && v >= 0) update({ inverterMarginPct: v }); }} /></Field>}
            <Field label="Inverters in parallel" unit={p.inverterCount != null ? 'set' : 'auto'}><input type="number" min="1" step="1" value={p.inverterCount ?? ''} placeholder={String(invNeeded?.count ?? 1)}
              onChange={e => update({ inverterCount: e.target.value === '' ? null : Math.max(1, Math.round(+e.target.value)) })} /></Field>
          </div>
          {inverter && <SpecTable kind="inverter" m={inverter} />}
          {controller && <div className="custom">
            <h3>Solar charge controllers</h3>
            <p className="hint">This inverter/charger has no PV input. Panels connect to MPPT charge controllers on the battery; they set the solar charging power.</p>
            <div className="f4">
              <label className="field wide"><span>Charge controller</span>
                <select value={p.controllerModelId ?? ''} onChange={e => update({ controllerModelId: e.target.value || null, controllerCount: null })}>
                  <option value="">Recommended: {d.ctrlRec!.n} × {d.ctrlRec!.c.model}</option>
                  {CHARGE_CONTROLLERS.map(c => <option key={c.id} value={c.id}>{c.brand} {c.model} · {c.chargeA} A, {c.pvW48 / 1000} kWp at 48 V</option>)}
                </select></label>
              <Field label="Controllers" unit={p.controllerCount != null ? 'set' : 'auto'}><input type="number" min="1" step="1" value={p.controllerCount ?? ''} placeholder={String(ctrlNeeded)}
                onChange={e => update({ controllerCount: e.target.value === '' ? null : Math.max(1, Math.round(+e.target.value)) })} /></Field>
            </div>
            <div className="spec"><table className="tbl"><tbody>
              {([['Charge current', `${controller.chargeA} A each`], ['PV power at 48 V', `${controller.pvW48} W each${controller.pvLimitHard ? ' (limit)' : ' (nominal; more panels allowed)'}`], ['Max PV voltage', `${controller.maxPvV} V (coldest morning)`],
                ['Working PV voltage', `${controller.mpptMinV ?? `battery + ${controller.mpptMinAboveBatteryV}`}–${controller.mpptMaxV} V`], ['Trackers', String(controller.trackers)], ['Isc per tracker', controller.iscA != null ? `${controller.iscA} A` : null]] as [string, string | null][])
                .map(([k, x]) => <tr key={k}><th>{k}</th><td>{x ?? <span className="na">not on datasheet</span>}</td></tr>)}
            </tbody></table><p className="hint">Source: <a href={controller.source.url} target="_blank" rel="noreferrer">maker's datasheet</a>. {controller.source.note}</p></div>
          </div>}
        </div>

        <div className="card">
          <div className="ch-h"><h3>Checks</h3><span className="hint">Flagged for you to decide; nothing is changed automatically</span></div>
          {!inverter && <div className="check fail"><b>No inverter in the library suits this design</b><p>No {p.inverterPhase === 'any' ? '' : `${p.inverterPhase}-phase `}model takes a {fmt(batteryV, 1)} V battery and covers {fmt(inv.continuousKw)} kW within its parallel limit. Change the phase, the battery, or add your own model.</p></div>}
          {inverter && <>
            {inverter.kind === 'off-grid' && <div className="check warn"><b>Off-grid inverter, not hybrid</b><p>It has no grid-tie function.</p></div>}
            {(p.inverterPhase === 'single' || p.inverterPhase === 'three') && inverter.phase !== p.inverterPhase && <div className="check warn"><b>{inverter.phase === 'single' ? 'Single-phase model on a three-phase design' : 'Three-phase model on a single-phase design'}</b><p>{inverter.phase === 'single' ? 'Use them in sets of three, one per phase, if the maker allows it.' : 'Check the site supply.'}</p></div>}
            {controller && <div className="check ok"><b>{ctrlCount} × {controller.model} charge the battery</b><p>Up to {fmt(chargeKw!)} kW of solar charging ({controller.chargeA} A × {ctrlCount} at {fmt(batteryV, 1)} V).</p></div>}
            {inverter.incomplete && <div className="check warn"><b>Datasheet incomplete</b><p>{inverter.source.note ?? 'Some values are missing.'} Checks that need the missing values are skipped.</p></div>}
            <div className={totalKw >= inv.continuousKw - 1e-9 ? 'check ok' : 'check fail'}><b>{totalKw >= inv.continuousKw - 1e-9 ? (gt ? 'AC rating suits the array' : 'Covers the continuous rating') : (gt ? 'Too small for the array' : 'Too small for the continuous rating')}</b>
              <p>{invCount} × {fmt(inverter.ratedKw, 1)} kW = <b>{fmt(totalKw, 1)} kW</b> against <b>{fmt(inv.continuousKw)} kW</b> needed.{totalKw < inv.continuousKw && invNeeded && <> <button className="link" onClick={() => update({ inverterCount: invNeeded.count })}>Use {invNeeded.count} in parallel</button></>}</p></div>
            {together != null && <div className={totalKw >= together - 1e-9 ? 'check ok' : 'check fail'}><b>{totalKw >= together - 1e-9 ? 'Covers all the surveyed loads running together' : 'Too small when the surveyed loads run together'}</b><p>From the site survey, up to {fmt(together, 1)} kW can be drawn at one moment; the inverter gives {fmt(totalKw, 1)} kW.{totalKw < together - 1e-9 && ' Add inverters, choose a larger model, or start the cookers at different times.'}</p></div>}
            {inverter.maxParallel != null && invCount > inverter.maxParallel && <div className="check fail"><b>{invCount} in parallel is more than the {inverter.maxParallel} the maker allows</b><p>Choose a larger model.</p></div>}
            {invCount > 1 && inverter.maxParallel == null && <div className="check warn"><b>Parallel operation not on the datasheet</b><p>Confirm with the supplier that {invCount} units can run in parallel.</p></div>}
            {!gt && <div className={vOk ? 'check ok' : 'check fail'}><b>{vOk ? 'Battery voltage suits the inverter' : 'Battery voltage does not suit the inverter'}</b><p>Bank {fmt(batteryV, 1)} V; inverter takes {inverter.batteryVmin}–{inverter.batteryVmax} V.{!vOk && <> <button className="link" onClick={() => go(5)}>Change the battery</button></>}</p></div>}
            {pvLimit != null && <div className={p.trialKwp <= pvLimit + 1e-9 ? 'check ok' : d.pvLimitSoft ? 'check warn' : 'check fail'}><b>{p.trialKwp <= pvLimit + 1e-9 ? 'The array fits the PV input' : 'The array is bigger than the PV input allows'}</b><p>Array {fmt(p.trialKwp, 1)} kWp; the datasheet allows {fmt(pvLimit, 1)} kWp{controller ? ` across ${ctrlCount} charge controller${ctrlCount > 1 ? 's' : ''}` : invCount > 1 ? ` across ${invCount} inverters` : ''}.{controller && p.trialKwp > pvLimit + 1e-9 && (d.pvLimitSoft ? ' The controllers limit their own output, so this is allowed; some midday power is lost.' : <> <button className="link" onClick={() => update({ controllerCount: ctrlCount + 1 })}>Add a controller ({ctrlCount + 1})</button></>)}</p></div>}
            {pvFallback && <div className={pvFallback.pass ? 'check ok' : 'check fail'}><b>{pvFallback.pass ? 'The array fits the PV input' : 'The array is bigger than the PV input allows'}</b><p>Max PV is not on this datasheet, so the {p.inverterPvRatio} kWp per kW rule is used: limit {fmt(pvFallback.limitKwp, 1)} kWp for {fmt(p.trialKwp, 1)} kWp.</p></div>}
            {chargeKw != null && maxUnits != null && <div className={units <= maxUnits ? 'check ok' : 'check warn'}><b>{units <= maxUnits ? `Can charge the ${units}-unit bank` : `${units} units: more than one day of charging can fill from the floor`}</b>
              <p>{fmt(chargeKw)} kW of charging puts back {fmt(chargeable!)} kWh on the design day, enough to refill {maxUnits} × {fmt(unitKwh)} kWh units from the {100 - b.dodPct}% floor.{units > maxUnits && ` The daily draw is still put back (see the battery step); the extra units are reserve, and after a full discharge the bank needs about ${Math.ceil(units * unitKwh * b.dodPct / 100 / Math.max(chargeable!, 1e-9))} sunny days to fill again.`}{units > maxUnits && (d.limitedBy === 'inverter' ? <> <button className="link" onClick={() => update({ inverterCount: invCount + 1 })}>Add an inverter in parallel ({invCount + 1})</button></> : <> All the surplus already goes in; more panels would help, not another inverter. <button className="link" onClick={() => go(3)}>Change the array size</button></>)}</p></div>}
          </>}
        </div>
      </div>
    </section>
  );
}
