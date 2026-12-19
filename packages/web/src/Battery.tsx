import { useMemo, useState } from 'react';
import {
  hourlyMatch, projectLoad, scheduleToHourly, sizeBattery, steadyStateWalk, unitsWithCRate, refillCheck, minKwpForRefill, dischargeStretchCheck, dischargeCheck, loadStats,
  type Project, type BatteryInputs
} from '@solarsage/engine';
import { EChart, socOption, HOURS } from './charts';
import { Field, Kpi, OwnerOnly, isOwner } from './ui';
import { currentDesign } from './design';
import { ModelPicker, SpecTable } from './Equipment';

const fmt = (v: number, d = 2) => v.toLocaleString('en-KE', { minimumFractionDigits: d, maximumFractionDigits: d });

export function BatteryStep({ p, update, day, go }: { p: Project; update: (x: Partial<Project>) => void; day: { kw: number[]; label: string } | null; go: (i: number) => void }) {
  const [showWalk, setShowWalk] = useState(false);
  const d = useMemo(() => currentDesign(p, day), [p, day]);
  if (p.systemType === 'grid-tie') return <div className="card"><div className="card-h"><h2>Battery</h2><span className="tag">Step 6</span></div><div className="empty"><p>This is a grid-tie design, so it has no battery. The grid covers the load at night and when solar falls short. To add storage, change the system type to hybrid on the site step.</p><button className="pri" onClick={() => go(6)}>Next: panels</button></div></div>;
  if (!day) return <div className="card"><div className="empty"><p>Generation is needed first.</p><button className="pri" onClick={() => go(1)}>Go to site and generation</button></div></div>;
  if (!d) return <div className="card"><div className="empty"><p>The load in use is empty.</p><button className="pri" onClick={() => go(2)}>Go to load</button></div></div>;
  const { load, m, ref, b, s, cr, rec, units, battery, inverter, invCount, chargeKw, chargeable, maxUnits, vOk } = d;
  const bank = units * b.unitKwh;
  const walk = steadyStateWalk(m.deficit, m.surplus, bank, b);
  const refill = refillCheck(m.deficit, m.surplus, b);
  const minKwp = refill.pass ? null : minKwpForRefill(load, day.kw, ref, b);
  const night = dischargeStretchCheck(m.deficit, m.surplus, walk.steps, bank, b);
  const peak = loadStats(load).peakKw;
  const intervalPeak = p.loadMode === 'logger' ? p.loadSource?.peakKw : undefined;
  const dis = dischargeCheck(bank, b.cRate, peak);
  const disInt = intervalPeak != null ? dischargeCheck(bank, b.cRate, intervalPeak) : null;
  const floorPct = 100 - b.dodPct;
  const endPct = walk.steps[23].socPct;
  const chart = socOption(walk.steps, floorPct, Math.round(walk.startSocPct));
  const num = (k: keyof Project, min = 0) => (e: React.ChangeEvent<HTMLInputElement>) => { const v = parseFloat(e.target.value); if (isFinite(v) && v >= min) update({ [k]: v } as Partial<Project>); };

  return (
    <section className="load">
      <div className="card">
        <div className="card-h"><h2>Battery <small>Sized from the energy drawn on the design day</small></h2><span className="tag">Step 6</span></div>
        <p className="hint">Design day: <b>{day.label}</b> at {p.trialKwp} kWp. Energy drawn from the battery: <b>{fmt(m.totals.deficit)} kWh</b>. <button className="link" onClick={() => go(3)}>Change in hourly match</button></p>

        <OwnerOnly>
        <div className="chain" aria-label="Battery sizing working">
          <Link v={fmt(s.drawnKwh)} u="kWh" t="Drawn from battery" />
          <Op o={`÷ ${fmt(b.invEffPct / 100, 2)}`} t="inverter efficiency" />
          <Link v={fmt(s.neededKwh)} u="kWh" t="Energy needed" />
          <Op o={`× ${fmt(1 + b.marginPct / 100, 2)}`} t={b.marginPct ? `${b.marginPct}% margin` : 'no margin'} />
          <Link v={fmt(s.usableKwh)} u="kWh" t="Usable bank" />
          <Op o={`÷ ${fmt(b.dodPct / 100, 2)}`} t="depth of discharge" />
          <Link v={fmt(s.installedKwh)} u="kWh" t="Installed bank" />
          <Op o={`÷ ${b.unitKwh}, round up`} t="unit size" />
          <Link accent v={String(s.units)} u="units" t={`= ${fmt(s.bankKwh)} kWh installed`} />
        </div>
        </OwnerOnly>

        {cr && (
          <div className={cr.units > cr.energy ? 'check warn' : 'check ok'}>
            <b>{cr.units > cr.energy ? `The C-rate raises the recommendation from ${cr.energy} to ${cr.units} units` : `The C-rate (${b.cRate} C) does not change the recommendation`}</b>
            <p>For energy: <b>{cr.energy}</b> units. To supply the {fmt(d.peakKw)} kW peak at {fmt(b.cRate)} C: <b>{cr.discharge}</b> units. To recharge fast enough to meet the whole day: <b>{cr.charging ?? 'not reachable by adding units'}</b>{cr.charging == null ? '' : ' units'}.</p>
          </div>
        )}
        <div className="kpis">
          <Kpi accent value={`${units} × ${b.unitKwh}`} unit="kWh" label={`${fmt(bank)} kWh bank, ${fmt((bank * 1000) / b.systemVoltage, 0)} Ah at ${b.systemVoltage} V${units !== rec ? ` (your choice; recommended ${rec})` : ''}`} />
          <Kpi value={fmt(bank * (b.dodPct / 100), 1)} unit="kWh" label={`Usable at ${b.dodPct}% depth of discharge`} />
          <div className={walk.unmetKwh > 0.005 ? 'kpi bad' : 'kpi good'}><b>{fmt(walk.unmetKwh, 2)}<small> kWh</small></b><span>{walk.unmetKwh > 0.005 ? 'Unmet load on the design day' : 'Unmet load: none'}</span></div>
          <Kpi value={`${fmt(walk.minSocPct, 0)}%`} label={`Lowest charge in the day. At midnight: ${fmt(endPct, 0)}%, carried over from the day before`} />
        </div>
      </div>

      <div className="two">
        <div className="card">
          <div className="ch-h"><h3>Charge through the day</h3><span className="hint">Lowest allowed charge {floorPct}%</span></div>
          <EChart option={chart} height={320} label="Battery state of charge through the day" />
          <OwnerOnly>
          <button className="link" onClick={() => setShowWalk(x => !x)}>{showWalk ? 'Hide the hourly working' : 'Show the hourly working'}</button>
          {showWalk && (
            <div className="tbl work"><table>
              <thead><tr><th>Hour</th><th>Start</th><th>Charged</th><th>Drawn</th><th>Unmet</th><th>End</th><th>Charge</th></tr></thead>
              <tbody>{walk.steps.map(x => (
                <tr key={x.hour}><td>{HOURS[x.hour]}</td><td>{fmt(x.startKwh)}</td><td className={x.charged > 0 ? 'pos' : ''}>{fmt(x.charged)}</td>
                  <td className={x.discharged > 0 ? 'neg' : ''}>{fmt(x.discharged)}</td><td className={x.unmet > 0 ? 'neg' : ''}>{fmt(x.unmet)}</td><td>{fmt(x.endKwh)}</td><td>{fmt(x.socPct, 0)}%</td></tr>
              ))}</tbody>
            </table><p className="hint">kWh in the bank. Charged = surplus × {b.invEffPct / 100}; drawn = deficit ÷ {b.invEffPct / 100}; midnight charge carried over from the day before. The bank never goes below the {floorPct}% floor; anything more is unmet.</p></div>
          )}
          </OwnerOnly>
        </div>

        <div className="card">
          <div className="ch-h"><h3>Checks</h3><span className="hint">Flagged for you to decide; nothing is changed automatically</span></div>
          {inverter && !vOk && <div className="check fail"><b>Battery voltage does not suit the inverter</b><p>The bank is {fmt(d.batteryV, 1)} V; the {inverter.brand} {inverter.model} takes {inverter.batteryVmin}–{inverter.batteryVmax} V. Choose another battery or inverter. <button className="link" onClick={() => go(4)}>Inverter step</button></p></div>}
          {inverter && maxUnits != null && units > maxUnits && <div className="check warn"><b>{units} units: more than one day of charging can fill from the {100 - b.dodPct}% floor</b><p>{invCount} × {inverter.brand} {inverter.model} charge at most {fmt(chargeKw!)} kW ({inverter.maxChargeA} A{invCount > 1 ? ` × ${invCount}` : ''} at {fmt(d.batteryV, 1)} V). From this day's surplus that puts back <b>{fmt(chargeable!)} kWh</b>, enough to refill <b>{maxUnits}</b> unit{maxUnits === 1 ? '' : 's'} from the {100 - b.dodPct}% floor. This is a warning, not a failure: the energy drawn each day is still put back (see the refill check), so the extra units act as reserve and cycle shallow. After a full discharge, for example cloudy days, the bank needs about <b>{Math.ceil(units * d.unitKwh * b.dodPct / 100 / Math.max(chargeable!, 1e-9))}</b> sunny days to fill again.{d.limitedBy === 'array' ? ' The inverter is not the limit here: all the surplus is already going in, so another inverter would not help; more panels would.' : ''} {d.limitedBy === 'inverter' ? <button className="link" onClick={() => update({ inverterCount: invCount + 1 })}>Add an inverter in parallel ({invCount + 1})</button> : <button className="link" onClick={() => go(3)}>Change the array size</button>}{' '}<button className="link" onClick={() => update({ batteryUnitsChosen: maxUnits })}>Use {maxUnits} units</button></p>
            <OwnerOnly><ChargeTable surplus={m.surplus} effPct={b.invEffPct} chargeKw={chargeKw!} unitKwh={d.unitKwh} dodPct={b.dodPct} units={units} /></OwnerOnly></div>}
          {inverter && maxUnits != null && units <= maxUnits && units > 0 && <div className="check ok"><b>The inverter can charge the bank</b><p>Up to {fmt(chargeKw!)} kW of charging; {fmt(chargeable!)} kWh a day from this surplus, enough for {maxUnits} units.</p></div>}
          {inverter && chargeKw == null && <div className="check warn"><b>Charging limit unknown</b><p>The {inverter.brand} {inverter.model} datasheet in the library has no charge current, so charging is not limited by the inverter here.</p></div>}
          {!inverter && <div className="check warn"><b>No inverter chosen yet</b><p>The charging limit is checked once an inverter is picked. <button className="link" onClick={() => go(4)}>Choose the inverter</button></p></div>}
          {battery?.maxParallel != null && units > battery.maxParallel && <div className="check fail"><b>{units} units is more than the {battery.maxParallel} the maker allows in parallel</b><p>Choose a bigger battery model, or split the bank across inverters.</p></div>}
          {battery && p.batteryDodPct > battery.maxDodPct && <div className="check fail"><b>Depth of discharge is above the maker's {battery.maxDodPct}%</b><p>You set {p.batteryDodPct}%. <button className="link" onClick={() => update({ batteryDodPct: battery.maxDodPct })}>Use {battery.maxDodPct}%</button></p></div>}
          {units < rec && <div className="check fail"><b>{units === 0 ? 'No battery installed' : `${units} units is below the recommended ${rec}`}</b><p>{units === 0 ? <>Every hour that solar does not cover goes unmet: <b>{fmt(walk.unmetKwh)} kWh</b> a day.</> : walk.unmetKwh > 1e-6 ? <><b>{fmt(walk.unmetKwh)} kWh</b> of load a day is not met.</> : <>The design day is still met, but with less reserve than recommended.</>} <button className="link" onClick={() => update({ batteryUnitsChosen: null })}>Go back to {rec} units</button></p></div>}
          <div className={refill.pass ? 'check ok' : 'check fail'}>
            <b>{refill.pass ? 'Solar can refill the battery each day' : `The array is too small to refill the battery`}</b>
            <p>{isOwner() ? <>Stored from surplus: {fmt(m.totals.surplus)} × {b.invEffPct / 100} = <b>{fmt(refill.storableKwh)} kWh</b>; given out: {fmt(m.totals.deficit)} ÷ {b.invEffPct / 100} = <b>{fmt(refill.drawnKwh)} kWh</b>.</>
              : <>Solar can put back <b>{fmt(refill.storableKwh)} kWh</b> a day; the battery has to give out <b>{fmt(refill.drawnKwh)} kWh</b>.</>}
              {!refill.pass && <> A bigger bank does not fix this: it would still run down every day. {minKwp != null ? <>On this design day the array needs at least <b>{fmt(minKwp, 1)} kWp</b>, or another source (grid or generator) must cover the gap.</> : 'Another source (grid or generator) must cover the gap.'}</>}</p>
            {!refill.pass && minKwp != null && <button className="sm" onClick={() => update({ trialKwp: minKwp })}>Set the array to {fmt(minKwp, 1)} kWp</button>}
          </div>
          <label className="toggle"><input type="checkbox" checked={p.overnightCheckEnabled} onChange={e => update({ overnightCheckEnabled: e.target.checked })} /> Discharge stretch, {HOURS[night.startHour]} to {HOURS[night.endHour]}</label>
          {p.overnightCheckEnabled && (
            <div className={night.pass ? 'check ok' : 'check fail'}>
              <b>{night.pass ? 'Passes' : 'Fails'}</b>
              <p>From {HOURS[night.startHour]} to {HOURS[night.endHour]} ({night.hours} h) solar does not cover the load, so the battery carries it.<br />
                Needed: <b>{fmt(night.neededKwh)} kWh</b>. Available: {isOwner() && <>({fmt(night.startKwh)} kWh in the bank at {HOURS[night.startHour]} − {fmt(bank * floorPct / 100)} kWh floor) × {b.invEffPct / 100} = </>}<b>{fmt(night.availableKwh)} kWh</b>.</p>
            </div>
          )}
          {p.batteryCRateCheck && <>
          <div className={dis.pass ? 'check ok' : 'check fail'}>
            <b>Discharge rate {dis.pass ? 'covers' : 'is below'} the peak hourly load</b>
            <p>{isOwner() ? `${fmt(bank)} kWh × ${b.cRate} C = ` : 'Bank can supply '}<b>{fmt(dis.maxKw)} kW</b> against a peak hourly load of <b>{fmt(dis.peakKw)} kW</b>.</p>
          </div>
          </>}
          {p.batteryCRateCheck && <>
          {disInt && (
            <div className={disInt.pass ? 'check ok' : 'check warn'}>
              <b>Short peaks: {disInt.pass ? 'covered' : 'above the discharge rate'}</b>
              <p>The logger's highest {p.loadSource?.intervalSec ? `${Math.round(p.loadSource.intervalSec / 60)}-minute` : 'interval'} demand was <b>{fmt(disInt.peakKw)} kW</b>.{!disInt.pass && ' Check the battery datasheet for its peak (surge) discharge, or add units.'}</p>
            </div>
          )}
          </>}
          {p.batteryCRateCheck && <>
          <div className={walk.cappedKwh > 0.005 ? 'check warn' : 'check ok'}>
            <b>Charging limit {fmt(walk.chargeLimitKw)} kW{walk.cappedKwh > 0.005 ? ': some surplus is not stored' : ': not reached'}</b>
            <p>{walk.cappedKwh > 0.005
              ? <><b>{fmt(walk.cappedKwh)} kWh</b> of surplus arrives faster than the bank can take it and is exported or lost.</>
              : 'The bank can take all the surplus it has room for.'}{isOwner() && ` Limit = ${fmt(bank)} kWh × ${b.cRate} C; the inverter's charge rating will be added from step 6.`}</p>
          </div>
          </>}
          {walk.unmetKwh > 0.005 && (() => {
            const hrs = walk.steps.filter(x => x.unmet > 0.0005).map(x => HOURS[x.hour]);
            return <div className="check fail"><b>The bank reaches its {floorPct}% floor</b><p><b>{fmt(walk.unmetKwh)} kWh</b> of load is not met, at {hrs.join(', ')}. This happens every day, because the bank does not recover enough charge from solar. Add units or panels, or accept it.</p></div>;
          })()}
        </div>
      </div>

      <div className="card">
        <div className="card-h"><h2>Battery settings</h2><span className="hint">Saved with the project</span></div>
        <label className="field wide"><span>Battery model</span>
          <ModelPicker kind="battery" value={p.batteryModelId} generic="Generic battery (type the unit size and voltage)"
            filter={inverter ? (x: any) => x.nominalV >= inverter.batteryVmin && x.nominalV <= inverter.batteryVmax : undefined}
            onPick={id => update({ batteryModelId: id })} /></label>
        {battery && <SpecTable kind="battery" m={battery} />}
        <div className="f4">
          <Field label="Unit size" unit="kWh"><input type="number" step="0.01" min="0.1" value={battery ? battery.kwh : p.batteryUnitKwh} disabled={!!battery} onChange={num('batteryUnitKwh', 0.1)} /></Field>
          <Field label="System voltage" unit="V"><input type="number" step="1" min="12" value={battery ? battery.nominalV : p.batterySystemVoltage} disabled={!!battery} onChange={num('batterySystemVoltage', 12)} /></Field>
          <Field label="Depth of discharge" unit="%"><input type="number" step="1" min="10" max="100" value={p.batteryDodPct} onChange={num('batteryDodPct', 10)} /></Field>
          <Field label="Inverter efficiency" unit="%"><input type="number" step="0.5" min="50" max="100" value={p.batteryInvEffPct} onChange={num('batteryInvEffPct', 50)} /></Field>
          <Field label="Margin (optional)"><select value={p.batteryMarginPct} onChange={e => update({ batteryMarginPct: +e.target.value })}>
            <option value={0}>No margin</option>
            {Array.from({ length: 10 }, (_, i) => i + 1).map(v => <option key={v} value={v}>{v}%</option>)}
            {(p.batteryMarginPct > 10 || !Number.isInteger(p.batteryMarginPct)) && <option value={p.batteryMarginPct}>{p.batteryMarginPct}% (saved)</option>}
          </select></Field>
          <Field label="C-rate"><select value={p.batteryCRate} disabled={!p.batteryCRateCheck} onChange={e => update({ batteryCRate: +e.target.value })}>
            {Array.from({ length: 10 }, (_, i) => +((i + 1) / 10).toFixed(1)).map(v => <option key={v} value={v}>{v.toFixed(1)} C</option>)}
            {![0.1, 0.2, 0.3, 0.4, 0.5, 0.6, 0.7, 0.8, 0.9, 1].includes(p.batteryCRate) && <option value={p.batteryCRate}>{p.batteryCRate} C (saved)</option>}
          </select></Field>
          <Field label="Units to install" unit={p.batteryUnitsChosen != null ? 'set' : 'auto'}><input type="number" step="1" min="0" value={p.batteryUnitsChosen ?? ''} placeholder={String(rec)} onChange={e => update({ batteryUnitsChosen: e.target.value === '' ? null : Math.max(0, Math.round(+e.target.value)) })} /></Field>
        </div>
        <label className="toggle"><input type="checkbox" checked={!!p.batteryCRateCheck} onChange={e => update({ batteryCRateCheck: e.target.checked })} /> Check the C-rate (limits how fast the bank charges, and checks discharge against the peaks)</label>
        {p.batteryUnitsChosen != null && <p className="hint">You set {p.batteryUnitsChosen} units. <button className="link" onClick={() => update({ batteryUnitsChosen: null })}>Go back to the recommended {rec}</button></p>}
      </div>
    </section>
  );
}

function Link({ v, u, t, accent }: { v: string; u: string; t: string; accent?: boolean }) {
  return <div className={accent ? 'ln accent' : 'ln'}><b>{v}<small> {u}</small></b><span>{t}</span></div>;
}
function Op({ o, t }: { o: string; t: string }) {
  return <div className="op"><b>{o}</b><span>{t}</span></div>;
}

/** Hour by hour: what the inverter can put into the bank on the design day (owner view only). */
function ChargeTable({ surplus, effPct, chargeKw, unitKwh, dodPct, units }: { surplus: number[]; effPct: number; chargeKw: number; unitKwh: number; dodPct: number; units: number }) {
  const rows = surplus.map((s, h) => ({ h, avail: s * effPct / 100, put: Math.min(s * effPct / 100, chargeKw) })).filter(r => r.avail > 0);
  const total = rows.reduce((a, r) => a + r.put, 0);
  const need = units * unitKwh * dodPct / 100;
  return <div className="tbl"><table><thead><tr><th>Hour</th><th>Surplus × {effPct / 100} (kWh)</th><th>Inverter cap (kWh)</th><th>Put back (kWh)</th></tr></thead>
    <tbody>{rows.map(r => <tr key={r.h} className={r.avail > chargeKw ? 'cap' : undefined}><td>{String(r.h).padStart(2, '0')}:00</td><td>{fmt(r.avail)}</td><td>{fmt(chargeKw)}</td><td>{fmt(r.put)}</td></tr>)}
      <tr><td><b>Day</b></td><td></td><td></td><td><b>{fmt(total)}</b></td></tr></tbody></table>
    <p className="hint">To refill {units} units from the {100 - dodPct}% floor needs {units} × {fmt(unitKwh)} × {dodPct / 100} = <b>{fmt(need)} kWh</b>; the day puts back {fmt(total)} kWh, so {Math.floor(total / (unitKwh * dodPct / 100) + 1e-9)} units can be refilled.</p></div>;
}
