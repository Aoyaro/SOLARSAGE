import { useMemo, useState } from 'react';
import { KPLC_TARIFFS, TARIFF_SOURCE, DIESEL_SOURCE, type FinanceInputs, type Project, type FinanceResult } from '@solarsage/engine';
import { financeFor } from './financeCalc';
import { EChart, cashflowOption } from './charts';
import { Field, Kpi, OwnerOnly } from './ui';

const kes0 = (v: number) => Math.round(v).toLocaleString('en-KE');
const n1 = (v: number) => v.toLocaleString('en-KE', { maximumFractionDigits: 1 });
export const paybackText = (r: FinanceResult) => (r.paybackYears == null ? 'Not within the period' : `${n1(r.paybackYears)} years`);

/** Step 9: savings, payback and return against KPLC power or a diesel generator. */
export function SavingsStep({ p, update, day, go }: { p: Project; update: (x: Partial<Project>) => void; day: { kw: number[]; label: string } | null; go: (i: number) => void }) {
  const fin = useMemo(() => financeFor(p, day), [p, day]);
  const [showAll, setShowAll] = useState(false);
  if (!fin) return <div className="card"><div className="card-h"><h2>Savings and payback</h2><span className="tag">Step 9</span></div><div className="empty"><p>Finish the design and the BoQ first.</p><button className="pri" onClick={() => go(6)}>Go to panels</button></div></div>;

  const f = fin.f;
  const set = (x: Partial<FinanceInputs>) => update({ fin: { ...(p.fin ?? {}), ...x } });
  const num = (k: keyof FinanceInputs, nullable = false) => (e: React.ChangeEvent<HTMLInputElement>) => {
    if (nullable && e.target.value === '') return set({ [k]: null } as Partial<FinanceInputs>);
    const v = parseFloat(e.target.value); if (isFinite(v) && v >= 0) set({ [k]: v } as Partial<FinanceInputs>);
  };
  const r = f.basis === 'grid' ? fin.grid : fin.diesel;
  const other = f.basis === 'grid' ? fin.diesel : fin.grid;
  const servedPct = fin.energy.loadKwh > 0 ? (fin.energy.servedKwh / fin.energy.loadKwh) * 100 : 0;
  const rows = showAll ? r.rows : r.rows.filter(x => x.year <= 5 || x.replace > 0 || x.year % 5 === 0);

  return (
    <div className="card savings">
      <div className="card-h"><h2>Savings and payback <small>At today's prices, rising each year as set below</small></h2><span className="tag">Step 9</span></div>

      <div className="seg" role="group" aria-label="Compare against">
        <button aria-pressed={f.basis === 'grid'} onClick={() => set({ basis: 'grid' })}>Against KPLC power</button>
        <button aria-pressed={f.basis === 'diesel'} onClick={() => set({ basis: 'diesel' })}>Against a diesel generator</button>
      </div>

      {fin.unpriced.length > 0 && <div className="check fail"><b>The system cost leaves out {fin.unpriced.length} unpriced BoQ line{fin.unpriced.length > 1 ? 's' : ''}</b><p>{fin.unpriced.map(l => l.item).join(', ')}. Payback will look shorter than it is until they are priced.</p><button onClick={() => go(7)}>Go to BoQ</button></div>}
      {!fin.monthly && <p className="hint warn">No month-by-month solar data for this site, so the design day is used for every month.</p>}

      <div className="kpis">
        <Kpi accent value={r.paybackYears == null ? '–' : n1(r.paybackYears)} unit={r.paybackYears == null ? undefined : 'years'} label={r.paybackYears == null ? `No payback within ${f.years} years` : 'Payback'} />
        <Kpi value={kes0(r.year1Savings)} unit="KES" label="Savings in year 1" />
        <Kpi value={kes0(r.lifeSavings)} unit="KES" label={`Net savings over ${f.years} years`} />
        <Kpi value={r.irrPct == null ? '–' : n1(r.irrPct)} unit={r.irrPct == null ? undefined : '%'} label="Return (IRR)" />
      </div>
      <div className="kpis">
        <Kpi value={kes0(fin.capex)} unit="KES" label="System cost (BoQ total)" />
        <Kpi value={kes0(fin.energy.servedKwh)} unit="kWh" label={`Supplied by the system per year, ${Math.round(servedPct)}% of the load`} />
        <Kpi value={n1(r.rate)} unit="KES/kWh" label={f.basis === 'grid' ? 'KPLC cost per kWh today' : 'Generator cost per kWh today'} />
        <Kpi value={n1(r.lcoe)} unit="KES/kWh" label="Solar cost per kWh over its life" />
      </div>

      <div className="chart-card">
        <div className="ch-h"><h3>Cash position year by year</h3><span className="hint">Red until the system has paid for itself. Faded bars are years with a battery or inverter replacement.</span></div>
        <EChart option={cashflowOption(r.rows, fin.capex)} height={300} label="Cumulative cash position by year" />
      </div>

      <p className="hint">{f.basis === 'grid' ? 'Against a diesel generator' : 'Against KPLC power'} the payback would be {paybackText(other)}, with {kes0(other.year1Savings)} KES saved in year 1.</p>

      <div className="two">
        <div>
          <h3>{f.basis === 'grid' ? 'KPLC tariff' : 'Diesel generator'}</h3>
          {f.basis === 'grid' ? (
            <>
              <div className="f2">
                <Field label="Tariff"><select value={f.tariff} onChange={e => { const t = KPLC_TARIFFS.find(x => x.code === e.target.value); set({ tariff: e.target.value, ...(t ? { baseRate: t.base } : {}) }); }}>
                  {KPLC_TARIFFS.map(t => <option key={t.code} value={t.code}>{t.code}: {t.name}</option>)}
                  <option value="custom">Other (type the rate)</option>
                </select></Field>
                <Field label="Energy charge" unit="KES/kWh"><input type="number" step="0.01" value={f.baseRate} onChange={e => { const v = parseFloat(e.target.value); if (isFinite(v) && v >= 0) set({ tariff: 'custom', baseRate: v }); }} /></Field>
                <Field label="Fuel energy cost" unit="KES/kWh"><input type="number" step="0.01" value={f.fuelCost} onChange={num('fuelCost')} /></Field>
                <Field label="Forex charge" unit="KES/kWh"><input type="number" step="0.0001" value={f.forex} onChange={num('forex')} /></Field>
                <Field label="Inflation adjustment" unit="KES/kWh"><input type="number" step="0.01" value={f.inflationAdj} onChange={num('inflationAdj')} /></Field>
                <Field label="WRA levy" unit="KES/kWh"><input type="number" step="0.01" value={f.wraLevy} onChange={num('wraLevy')} /></Field>
                <Field label="EPRA levy" unit="KES/kWh"><input type="number" step="0.01" value={f.ercLevy} onChange={num('ercLevy')} /></Field>
                <Field label="REP levy" unit="% of energy charge"><input type="number" step="0.5" value={f.repLevyPct} onChange={num('repLevyPct')} /></Field>
                <Field label="VAT" unit="%"><input type="number" step="1" value={f.vatPct} onChange={num('vatPct')} /></Field>
                <Field label="Tariff rise per year" unit="%"><input type="number" step="0.5" value={f.tariffEscPct} onChange={num('tariffEscPct')} /></Field>
                {fin.gridTie && p.gtExport === 'net' && <Field label="Credit for exported kWh" unit="KES/kWh"><input type="number" step="0.5" value={f.exportCredit} onChange={num('exportCredit')} /></Field>}
              </div>
              <p className="hint">Defaults: {TARIFF_SOURCE}. Check the client's latest bill and type its figures. Demand (kVA) charges are not counted as savings, because solar does not reliably lower the monthly peak.</p>
            </>
          ) : (
            <>
              <div className="f2">
                <Field label="Diesel price" unit="KES/litre"><input type="number" step="0.01" value={f.dieselKes} onChange={num('dieselKes')} /></Field>
                <Field label="Fuel use" unit="litres/kWh"><input type="number" step="0.01" value={f.litresPerKwh} onChange={num('litresPerKwh')} /></Field>
                <Field label="Servicing and wear" unit="KES/kWh"><input type="number" step="0.5" value={f.genMaintKes} onChange={num('genMaintKes')} /></Field>
                <Field label="Diesel price rise per year" unit="%"><input type="number" step="0.5" value={f.dieselEscPct} onChange={num('dieselEscPct')} /></Field>
              </div>
              <p className="hint">Default price: {DIESEL_SOURCE}. A generator running near half load uses about 0.3 litres per kWh; lightly loaded sets use more.</p>
            </>
          )}
        </div>
        <div>
          <h3>System over its life</h3>
          <div className="f2">
            <Field label="Period" unit="years"><input type="number" step="1" min="1" max="40" value={f.years} onChange={e => { const v = Math.round(+e.target.value); if (v >= 1 && v <= 40) set({ years: v }); }} /></Field>
            <Field label="Panel ageing per year" unit="%"><input type="number" step="0.1" value={f.degradationPct} onChange={num('degradationPct')} /></Field>
            <Field label="Maintenance per year" unit="% of cost"><input type="number" step="0.5" value={f.omPct} onChange={num('omPct')} /></Field>
            <Field label="Discount rate" unit="%"><input type="number" step="0.5" value={f.discountPct} onChange={num('discountPct')} /></Field>
            {fin.hasBattery && <>
              <Field label="Replace batteries every" unit="years"><input type="number" step="1" value={f.batteryLifeYears} onChange={num('batteryLifeYears')} /></Field>
              <Field label="Battery replacement" unit="KES"><input type="number" step="1000" placeholder={kes0(fin.batteryKes)} value={f.batteryReplaceKes ?? ''} onChange={num('batteryReplaceKes', true)} /></Field>
            </>}
            <Field label="Replace inverters every" unit="years"><input type="number" step="1" value={f.inverterLifeYears} onChange={num('inverterLifeYears')} /></Field>
            <Field label="Inverter replacement" unit="KES"><input type="number" step="1000" placeholder={kes0(fin.inverterKes)} value={f.inverterReplaceKes ?? ''} onChange={num('inverterReplaceKes', true)} /></Field>
          </div>
          <p className="hint">Replacement costs default to today's BoQ price for those items. Set a life of 0 to leave a replacement out. NPV at {f.discountPct}%: KES {kes0(r.npv)}.</p>
          <button className="link" onClick={() => update({ fin: { basis: f.basis } })}>Reset to defaults</button>
        </div>
      </div>

      <h3>Year by year</h3>
      <div className="tbl work"><table>
        <thead><tr><th>Year</th><th>kWh supplied</th><th>KES per kWh</th><th>Savings</th><th>Maintenance</th><th>Replacements</th><th>Net</th><th>Position</th></tr></thead>
        <tbody>
          <tr><td>0</td><td /><td /><td /><td /><td /><td className="neg">−{kes0(fin.capex)}</td><td className="neg">−{kes0(fin.capex)}</td></tr>
          {rows.map(x => <tr key={x.year}><td>{x.year}</td><td>{kes0(x.energyKwh)}</td><td>{x.rate.toFixed(2)}</td><td>{kes0(x.savings)}</td><td>{kes0(x.om)}</td><td>{x.replace ? kes0(x.replace) : ''}</td><td className={x.net < 0 ? 'neg' : 'pos'}>{kes0(x.net)}</td><td className={x.cumulative < 0 ? 'neg' : 'pos'}>{kes0(x.cumulative)}</td></tr>)}
        </tbody>
      </table></div>
      <button className="link" onClick={() => setShowAll(s => !s)}>{showAll ? 'Show key years only' : `Show all ${f.years} years`}</button>

      <OwnerOnly>
        <div className="hint owner">
          <p>Owner: energy = Σ months (load − unmet after the steady-state battery walk) × days; grid-tie uses direct use only (plus export × credit when net metering).</p>
          <p>KPLC rate = (energy + fuel + forex + inflation) × (1 + VAT) + WRA + EPRA levy + energy × REP%. Diesel rate = price × L/kWh + servicing.</p>
          <p>Year y: kWh × (1 − ageing)^(y−1) × rate × (1 + rise)^(y−1) − cost × maintenance% − replacements. Payback interpolated within the year it turns positive. LCOE = (cost + PV of maintenance and replacements) ÷ PV of kWh.</p>
        </div>
      </OwnerOnly>
    </div>
  );
}
