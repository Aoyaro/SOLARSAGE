import { useMemo, useState } from 'react';
import { hourlyMatch, sensitivity, projectLoad, scheduleToHourly, worstMonth, recommendGridTieKwp, gridTieResult, DEFAULT_SPILL_PCT, type Project, type Generation } from '@solarsage/engine';
import { EChart, matchDayOption, sensitivityOption, monthlyMatchOption, MONTHS, HOURS } from './charts';
import { Field, Kpi, OwnerOnly } from './ui';

const FULL = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const fmt = (v: number, d = 2) => v.toLocaleString('en-KE', { minimumFractionDigits: d, maximumFractionDigits: d });
const niceStep = (x: number) => { const p = 10 ** Math.floor(Math.log10(x)); return [1, 2, 2.5, 5, 10].map(k => k * p).find(s => s >= x)!; };

export function MatchStep({ p, update, g, day, go }: {
  p: Project; update: (x: Partial<Project>) => void; g: Generation | null; day: { kw: number[]; label: string } | null; go: (i: number) => void;
}) {
  const [showTable, setShowTable] = useState(false);
  const { load, err } = useMemo(() => { try { return { load: projectLoad(p, scheduleToHourly), err: null }; } catch (e) { return { load: null, err: (e as Error).message }; } }, [p]);
  const ref = g?.inputPeakKwp ?? p.refKwp;
  const total = load ? load.reduce((a, b) => a + b, 0) : 0;
  const genDay = day ? day.kw.reduce((a, b) => a + b, 0) : 0;
  const matchKwp = genDay > 0 ? (total * ref) / genDay : 0; // array size whose solar energy equals the load

  const r = useMemo(() => (load && day ? hourlyMatch(load, day.kw, ref, p.trialKwp) : null), [load, day, ref, p.trialKwp]);
  const maxKwp = useMemo(() => {
    const top = Math.max(2 * p.trialKwp, 2 * matchKwp, 10);
    const step = niceStep(top / 40);
    return { top: Math.ceil(top / step) * step, step };
  }, [p.trialKwp, matchKwp]);
  // Slider range depends only on the load, never on the slider's own value (that fed back and ran away).
  const range = useMemo(() => {
    const top = Math.max(3 * matchKwp, 10);
    const step = niceStep(top / 40);
    return { top: Math.ceil(top / step) * step, step: step / 2 };
  }, [matchKwp]);
  const sens = useMemo(() => {
    if (!load || !day) return null;
    const ks = Array.from({ length: Math.round(maxKwp.top / maxKwp.step) + 1 }, (_, i) => +(i * maxKwp.step).toFixed(3));
    return sensitivity(load, day.kw, ref, ks);
  }, [load, day, ref, maxKwp]);
  const floor = load && day ? load.reduce((a, l, h) => a + (day.kw[h] <= 0 ? l : 0), 0) : 0;
  const months = useMemo(() => (load && g?.monthlyDays ? g.monthlyDays.map(kw => hourlyMatch(load, kw, ref, p.trialKwp).totals) : null), [load, g, ref, p.trialKwp]);
  const wm = g ? worstMonth(g.monthlyYield) : -1;

  const dayChart = useMemo(() => (r && load ? matchDayOption(r, load) : null), [r, load]);
  const sensChart = useMemo(() => (sens ? sensitivityOption(sens, p.trialKwp, floor, matchKwp) : null), [sens, p.trialKwp, floor, matchKwp]);
  const monthChart = useMemo(() => (months ? monthlyMatchOption(months, p.designMonth, wm) : null), [months, p.designMonth, wm]);

  if (!day || !g) return <div className="card"><div className="empty"><p>Generation is needed first.</p><button className="pri" onClick={() => go(1)}>Go to site and generation</button></div></div>;
  if (!load || total <= 0) return <div className="card"><div className="empty"><p>{err ?? `The load in use (${p.loadMode === 'schedule' ? 'appliance schedule' : p.loadMode === 'hourly' ? 'hourly values' : 'logger file'}) is empty.`}</p><button className="pri" onClick={() => go(2)}>Go to load</button></div></div>;
  const t = r!.totals;
  const gridTie = p.systemType === 'grid-tie', zeroExport = (p.gtExport ?? 'zero') === 'zero';
  const gtRec = gridTie ? recommendGridTieKwp(load, day.kw, ref, p.gtSpillPct ?? DEFAULT_SPILL_PCT) : null;
  const gtNow = gridTie ? gridTieResult(load, day.kw, ref, p.trialKwp) : null;

  return (
    <section className="load">
      <div className="card">
        <div className="card-h"><h2>Hourly match <small>Load against solar, hour by hour, on the design day</small></h2><span className="tag">Step 4</span></div>

        <div className="trial">
          <label className="field"><span>Trial array size</span>
            <div className="inp"><input type="number" min="0" step="0.5" value={p.trialKwp} onChange={e => { const v = +e.target.value; if (v >= 0) update({ trialKwp: v }); }} /><em>kWp</em></div>
          </label>
          <input type="range" aria-label="Trial array size" min="0" max={range.top} step={range.step} value={Math.min(p.trialKwp, range.top)} onChange={e => update({ trialKwp: +e.target.value })} />
          <div className="seg" role="group" aria-label="Design day">
            <button aria-pressed={p.designMonth == null && p.designDay === 'worst'} onClick={() => update({ designDay: 'worst', designMonth: null })}>Worst month</button>
            <button aria-pressed={p.designMonth == null && p.designDay === 'annual'} onClick={() => update({ designDay: 'annual', designMonth: null })}>Annual average</button>
            <select aria-label="Design month" value={p.designMonth ?? ''} onChange={e => update({ designMonth: e.target.value === '' ? null : +e.target.value })}>
              <option value="">Any month…</option>{MONTHS.map((m, i) => <option key={m} value={i}>{FULL[i]}</option>)}
            </select>
          </div>
        </div>
        <p className="hint">Design day: <b>{day.label}</b>. <OwnerOnly>{Math.abs(ref - p.trialKwp) < 1e-3 ? <>Solar = PVGIS run at exactly {ref} kWp (not scaled). </> : <>Solar at {p.trialKwp} kWp = PVGIS output × {p.trialKwp} ÷ {ref} kWp (scaled). </>}</OwnerOnly>Solar energy equals the load at <b>{fmt(matchKwp, 1)} kWp</b>.</p>

        <div className="kpis six">
          <Kpi value={fmt(t.load, 1)} unit="kWh" label="Load" />
          <Kpi value={fmt(t.solar, 1)} unit="kWh" label={`Solar at ${p.trialKwp} kWp`} />
          <Kpi value={fmt(t.direct, 1)} unit="kWh" label="Solar used directly" />
          <Kpi accent value={fmt(t.pctMetDirect, 1)} unit="%" label="Of load met directly" />
          <div className="kpi bad"><b>{fmt(t.deficit, 2)}<small> kWh</small></b><span>{gridTie ? 'Deficit: from the grid' : 'Deficit: from battery or grid'}</span></div>
          <div className="kpi good"><b>{fmt(t.surplus, 2)}<small> kWh</small></b><span>{gridTie ? (zeroExport ? 'Surplus: wasted (no export)' : 'Surplus: exported') : 'Surplus: to battery or export'}</span></div>
        </div>
        {gridTie && gtRec != null && (
          <div className="gtbox">
            <div className="row">
              <Field label="Grid export"><select value={p.gtExport ?? 'zero'} onChange={e => update({ gtExport: e.target.value as 'zero' | 'net' })}><option value="zero">Not allowed (zero export)</option><option value="net">Net metering (export credited)</option></select></Field>
              <Field label="Allowed waste" unit="% of solar"><input type="number" min="0" max="50" step="1" value={p.gtSpillPct ?? DEFAULT_SPILL_PCT} onChange={e => { const v = +e.target.value; if (v >= 0 && v <= 50) update({ gtSpillPct: v }); }} /></Field>
            </div>
            <p><b>Self-consumption sizing:</b> about <b>{fmt(gtRec, 1)} kWp</b> is the largest array whose surplus stays within {p.gtSpillPct ?? DEFAULT_SPILL_PCT}% of its output on this design day.{Math.abs(gtRec - p.trialKwp) > 0.05 && <> <button className="sm" onClick={() => update({ trialKwp: gtRec })}>Use {fmt(gtRec, 1)} kWp</button></>}</p>
            {!zeroExport && <p className="hint">With net metering a larger array can pay off. Check the utility's export terms before sizing above this.</p>}
            <p className="hint">At {p.trialKwp} kWp the site uses {fmt(gtNow!.selfConsumptionPct, 0)}% of the solar, and solar covers {fmt(gtNow!.solarFractionPct, 0)}% of the day's load.</p>
          </div>
        )}
        <p className="hint">Load in use: <b>{p.loadMode === 'schedule' ? 'appliance schedule' : p.loadMode === 'hourly' ? 'hourly values' : `logger ${p.loadSource?.selectedDay === 'average' ? 'average day' : p.loadSource?.selectedDay === 'peak' ? 'peak day' : p.loadSource?.selectedDay}`}</b>. <button className="link" onClick={() => go(2)}>Change it in step 3</button></p>

        <div className="chart-card">
          <div className="ch-h"><h3>Hour by hour</h3><span className="hint">Bars: solar used directly, then deficit or surplus. Black line: load.</span></div>
          <EChart option={dayChart!} height={320} label="Hourly match chart" />
        </div>
        <OwnerOnly>
        <button className="link" onClick={() => setShowTable(x => !x)}>{showTable ? 'Hide the hourly working' : 'Show the hourly working'}</button>
        {showTable && (
          <div className="tbl work"><table>
            <thead><tr><th>Hour</th><th>Load</th><th>Solar at {ref} kWp</th><th>Solar at {p.trialKwp} kWp</th><th>Used directly</th><th>Deficit</th><th>Surplus</th></tr></thead>
            <tbody>{HOURS.map((h, i) => (
              <tr key={h}><td>{h}</td><td>{fmt(load[i], 3)}</td><td>{fmt(day.kw[i], 3)}</td><td>{fmt(r!.scaled[i], 3)}</td><td>{fmt(r!.direct[i], 3)}</td>
                <td className={r!.deficit[i] > 0 ? 'neg' : ''}>{fmt(r!.deficit[i], 3)}</td><td className={r!.surplus[i] > 0 ? 'pos' : ''}>{fmt(r!.surplus[i], 3)}</td></tr>
            ))}</tbody>
            <tfoot><tr><td>Total, kWh</td><td>{fmt(t.load)}</td><td>{fmt(genDay)}</td><td>{fmt(t.solar)}</td><td>{fmt(t.direct)}</td><td>{fmt(t.deficit)}</td><td>{fmt(t.surplus)}</td></tr></tfoot>
          </table></div>
        )}
        </OwnerOnly>
      </div>

      <div className="two">
        <div className="card">
          <div className="ch-h"><h3>How array size changes the deficit</h3></div>
          <EChart option={sensChart!} height={340} label="Deficit and surplus against array size" />
          <p className="hint">Above about {fmt(matchKwp, 0)} kWp the deficit hardly falls: the energy still missing is used at night, when there is no sun ({fmt(floor, 1)} kWh on this day). Extra panels only add surplus. That night energy has to come from the battery or the grid.</p>
        </div>
        <div className="card">
          <div className="ch-h"><h3>Month by month at {p.trialKwp} kWp</h3><span className="hint">▼ worst month</span></div>
          <EChart option={monthChart!} height={340} onClick={(e: any) => update({ designMonth: e.dataIndex === p.designMonth ? null : e.dataIndex })} label="Deficit and surplus by month" />
          <p className="hint">Average day of each month. Tap a month to design on it.</p>
        </div>
      </div>
    </section>
  );
}
