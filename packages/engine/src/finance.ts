/**
 * Financials: what the system saves against KPLC power or a diesel generator, payback, NPV, IRR and
 * cost per kWh over its life. Every input is editable; the defaults name their source and date.
 */
import { hourlyMatch } from './match';
import { steadyStateWalk, type BatteryInputs } from './battery';
import type { Hourly } from './load';

/** KPLC base energy charges, KES/kWh, EPRA schedule effective July 2025 (regular, not time-of-use). */
export const KPLC_TARIFFS: { code: string; name: string; base: number; demandKva: number | null }[] = [
  { code: 'DC', name: 'Domestic, up to 30 kWh/month', base: 12.14, demandKva: null },
  { code: 'DC1', name: 'Domestic, 31–100 kWh/month', base: 16.5, demandKva: null },
  { code: 'DC2', name: 'Domestic, over 100 kWh/month', base: 18.57, demandKva: null },
  { code: 'SC1', name: 'Small commercial, up to 30 kWh/month', base: 12.28, demandKva: null },
  { code: 'SC2', name: 'Small commercial, 31–100 kWh/month', base: 16.3, demandKva: null },
  { code: 'SC3', name: 'Small commercial, over 100 kWh/month', base: 19.0, demandKva: null },
  { code: 'CI1', name: 'Commercial/industrial, 415 V', base: 13.44, demandKva: 1100 },
  { code: 'CI2', name: 'Commercial/industrial, 11 kV', base: 12.16, demandKva: 700 },
  { code: 'CI3', name: 'Commercial/industrial, 33 kV', base: 11.68, demandKva: 370 },
  { code: 'CI4', name: 'Commercial/industrial, 66 kV', base: 11.42, demandKva: 300 },
  { code: 'CI5', name: 'Commercial/industrial, 132 kV', base: 11.16, demandKva: 300 },
];

export const TARIFF_SOURCE = 'EPRA retail tariffs from July 2025; fuel cost and forex charges for December 2026';
export const DIESEL_SOURCE = 'EPRA Nairobi pump price from 15 December 2026';

export interface FinanceInputs {
  basis: 'grid' | 'diesel';
  tariff: string;
  /** KES/kWh */
  baseRate: number; fuelCost: number; forex: number; inflationAdj: number; wraLevy: number; ercLevy: number;
  repLevyPct: number; vatPct: number;
  /** grid-tie with net metering: credit for exported kWh, KES/kWh (0 = no credit) */
  exportCredit: number;
  dieselKes: number; litresPerKwh: number; genMaintKes: number;
  tariffEscPct: number; dieselEscPct: number; degradationPct: number; omPct: number; discountPct: number; years: number;
  batteryLifeYears: number; batteryReplaceKes: number | null;
  inverterLifeYears: number; inverterReplaceKes: number | null;
}

export const defaultFinance = (): FinanceInputs => ({
  basis: 'grid', tariff: 'CI1', baseRate: 13.44, fuelCost: 3.51, forex: 0.8871, inflationAdj: 0, wraLevy: 0, ercLevy: 0.08, repLevyPct: 5, vatPct: 16,
  exportCredit: 0,
  dieselKes: 224.76, litresPerKwh: 0.3, genMaintKes: 5,
  tariffEscPct: 5, dieselEscPct: 5, degradationPct: 0.5, omPct: 1, discountPct: 12, years: 25,
  batteryLifeYears: 10, batteryReplaceKes: null, inverterLifeYears: 12, inverterReplaceKes: null,
});

/** KES per kWh actually paid to KPLC: VAT on the energy and pass-through charges, levies on top. */
export function gridRate(f: FinanceInputs): number {
  const taxed = f.baseRate + f.fuelCost + f.forex + f.inflationAdj;
  return taxed * (1 + f.vatPct / 100) + f.wraLevy + f.ercLevy + f.baseRate * f.repLevyPct / 100;
}

/** KES per kWh from a diesel generator: fuel plus servicing. */
export const dieselRate = (f: FinanceInputs) => f.dieselKes * f.litresPerKwh + f.genMaintKes;

export const DAYS_IN_MONTH = [31, 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];

/**
 * Energy the system supplies over a year, month by month (each month's average day): solar used
 * directly plus what the battery gives back; for grid-tie, what the site uses plus any export.
 */
export function annualEnergy(load: Hourly, monthlyDays: number[][], refKwp: number, kwp: number, battery: { bankKwh: number; b: BatteryInputs } | null) {
  let loadKwh = 0, servedKwh = 0, solarKwh = 0, spillKwh = 0;
  const months = monthlyDays.map((gen, m) => {
    const r = hourlyMatch(load, gen, refKwp, kwp);
    let served = r.totals.direct, spill = r.totals.surplus;
    if (battery && battery.bankKwh > 0) {
      const w = steadyStateWalk(r.deficit, r.surplus, battery.bankKwh, battery.b);
      served = r.totals.load - w.unmetKwh;
      const charged = w.steps.reduce((a, s) => a + s.charged, 0);
      spill = Math.max(0, r.totals.surplus - charged / (battery.b.invEffPct / 100));
    }
    const d = DAYS_IN_MONTH[m];
    loadKwh += r.totals.load * d; servedKwh += served * d; solarKwh += r.totals.solar * d; spillKwh += spill * d;
    return { load: r.totals.load * d, served: served * d };
  });
  return { loadKwh, servedKwh, solarKwh, spillKwh, months };
}

export interface CashYear { year: number; energyKwh: number; rate: number; savings: number; om: number; replace: number; net: number; cumulative: number }

export interface FinanceResult {
  rate: number; capex: number; year1Savings: number; rows: CashYear[];
  paybackYears: number | null; npv: number; irrPct: number | null; lcoe: number; lifeSavings: number; roiPct: number;
}

/** Year-by-year cash flow. Year 0 is the purchase (capex). */
export function cashflow(capex: number, servedKwh: number, exportKwh: number, f: FinanceInputs, hasBattery: boolean, batteryKes: number, inverterKes: number): FinanceResult {
  const rate0 = f.basis === 'grid' ? gridRate(f) : dieselRate(f);
  const esc = (f.basis === 'grid' ? f.tariffEscPct : f.dieselEscPct) / 100;
  const credit0 = f.basis === 'grid' ? f.exportCredit : 0;
  const rows: CashYear[] = [];
  let cum = -capex, payback: number | null = null, npv = -capex, pvEnergy = 0, pvCost = capex;
  const disc = (y: number) => Math.pow(1 + f.discountPct / 100, y);
  for (let y = 1; y <= f.years; y++) {
    const deg = Math.pow(1 - f.degradationPct / 100, y - 1);
    const energy = servedKwh * deg, rate = rate0 * Math.pow(1 + esc, y - 1);
    const savings = energy * rate + exportKwh * deg * credit0 * Math.pow(1 + esc, y - 1);
    const om = capex * f.omPct / 100;
    const replace = (hasBattery && f.batteryLifeYears > 0 && y % f.batteryLifeYears === 0 && y < f.years ? f.batteryReplaceKes ?? batteryKes : 0)
      + (f.inverterLifeYears > 0 && y % f.inverterLifeYears === 0 && y < f.years ? f.inverterReplaceKes ?? inverterKes : 0);
    const net = savings - om - replace;
    const before = cum;
    cum += net;
    if (payback == null && cum >= 0 && net > 0) payback = y - 1 + -before / net;
    npv += net / disc(y);
    pvEnergy += (energy + exportKwh * deg) / disc(y);
    pvCost += (om + replace) / disc(y);
    rows.push({ year: y, energyKwh: energy, rate, savings, om, replace, net, cumulative: cum });
  }
  const lifeSavings = rows.reduce((a, r) => a + r.net, 0);
  return {
    rate: rate0, capex, year1Savings: rows[0]?.savings ?? 0, rows, paybackYears: payback, npv, irrPct: irr([-capex, ...rows.map(r => r.net)]),
    lcoe: pvEnergy > 0 ? pvCost / pvEnergy : 0, lifeSavings, roiPct: capex > 0 ? ((lifeSavings - capex) / capex) * 100 : 0,
  };
}

/** Internal rate of return by bisection; null when the flows never pay back. */
export function irr(flows: number[]): number | null {
  const npvAt = (r: number) => flows.reduce((a, c, i) => a + c / Math.pow(1 + r, i), 0);
  let lo = -0.99, hi = 10;
  if (npvAt(lo) * npvAt(hi) > 0) return null;
  for (let i = 0; i < 200; i++) {
    const mid = (lo + hi) / 2;
    if (npvAt(lo) * npvAt(mid) <= 0) hi = mid; else lo = mid;
  }
  return ((lo + hi) / 2) * 100;
}
