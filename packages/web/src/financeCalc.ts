import { annualEnergy, cashflow, defaultFinance, gridRate, dieselRate, type FinanceInputs, type Project } from '@solarsage/engine';
import { panelBlockers } from './Panels';
import { boqFrom } from './Boq';

/** The project's financial picture: energy served per year, capex from the BoQ, cash flow for both bases. */
export function financeFor(p: Project, day: { kw: number[]; label: string } | null) {
  const r = panelBlockers(p, day);
  const b = boqFrom(p, r);
  if (!day || !r.d || !b || r.blockers.length) return null;
  const { d, panel, S, T, stale, fromMatch } = r;
  const modules = S && T && !stale ? S * T : fromMatch!.modules;
  const kwp = panel ? (modules * panel.watts) / 1000 : p.trialKwp;
  const f: FinanceInputs = { ...defaultFinance(), ...(p.fin ?? {}) };
  const g = p.generation;
  const battery = !d.gridTie && d.units > 0 ? { bankKwh: d.units * d.unitKwh, b: d.b } : null;
  const monthly = !!g?.monthlyDays && g.monthlyDays.length === 12;
  const e = monthly
    ? annualEnergy(d.load, g!.monthlyDays!, d.ref, kwp, battery)
    : annualEnergy(d.load, Array(12).fill(day.kw), d.ref, kwp, battery); // no monthly data: the design day all year
  const exportKwh = d.gridTie && p.gtExport === 'net' ? e.spillKwh : 0;
  const lineTotal = (keys: string[]) => b.lines.filter(l => keys.includes(l.key)).reduce((a, l) => a + (l.total ?? 0) * (l.vat === 'plus16' ? 1.16 : 1), 0);
  const batteryKes = lineTotal(['battery']), inverterKes = lineTotal(['inverter', 'controller']);
  const capex = b.total;
  const run = (basis: FinanceInputs['basis']) => cashflow(capex, e.servedKwh, exportKwh, { ...f, basis }, !!battery, batteryKes, inverterKes);
  return { f, kwp, energy: e, monthly, exportKwh, capex, unpriced: b.unpriced, batteryKes, inverterKes, hasBattery: !!battery, gridTie: d.gridTie,
    grid: run('grid'), diesel: run('diesel'), gridRate: gridRate(f), dieselRate: dieselRate(f) };
}
export type Finance = NonNullable<ReturnType<typeof financeFor>>;
