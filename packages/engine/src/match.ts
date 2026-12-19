/** Step 2 design-day selection and Step 4 hourly match. */
import { Hourly, sum } from './load';

export interface Generation {
  source: 'pvgis' | 'nasa-power' | 'test-data' | 'offline-table';
  /** offline-table only: the stored county site used and its distance from the project site */
  storedSite?: string;
  storedKm?: number;
  inputLat: number;
  inputLon: number;
  inputTilt: number;
  inputBearing: number;
  inputLossPct: number;
  inputPeakKwp: number; // reference kWp the series was fetched at
  /** obstacles sent as the user horizon (shadingKey); missing or '' = terrain horizon only */
  inputShading?: string;
  radiationDb?: string;
  meteoDb?: string;
  years?: string;
  elevation?: number;
  fetchedAt: string;
  /** monthlyDays[m][h]: average-day kW for month m (0 = Jan) at the reference kWp */
  monthlyDays?: number[][];
  annualDay?: number[];
  /** kWh/day average for each month at the reference kWp */
  monthlyYield: number[];
  worstMonth: number; // 0-based index of the lowest monthly yield
}

const MONTH_NAMES = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];

export function worstMonth(monthlyYield: number[]): number {
  let w = 0;
  monthlyYield.forEach((v, i) => { if (v < monthlyYield[w]) w = i; });
  return w;
}

/** Design day: chosen month if given, else worst month (default) or the annual-average day. */
export function designDay(gen: Generation, rule: 'worst' | 'annual', month: number | null): { kw: Hourly; label: string } {
  if (!gen.monthlyDays || !gen.annualDay) throw new Error('Generation hourly data missing: re-fetch from PVGIS');
  if (month != null) return { kw: gen.monthlyDays[month], label: `Average ${MONTH_NAMES[month]} day` };
  if (rule === 'annual') return { kw: gen.annualDay, label: 'Annual-average day' };
  const w = worstMonth(gen.monthlyYield);
  return { kw: gen.monthlyDays[w], label: `Average ${MONTH_NAMES[w]} day (worst month)` };
}

export interface MatchResult {
  trialKwp: number;
  refKwp: number;
  scaled: Hourly;
  deficit: Hourly; // = drawn from battery / grid
  surplus: Hourly; // = into battery / export
  direct: Hourly; // solar used directly
  totals: { load: number; solar: number; direct: number; deficit: number; surplus: number; pctMetDirect: number };
}

/** Scaled(h) = Gen(h) × Trial ÷ Reference; deficit = max(0, Load − Scaled); surplus = max(0, Scaled − Load) */
export function hourlyMatch(load: Hourly, gen: Hourly, refKwp: number, trialKwp: number): MatchResult {
  if (!(refKwp > 0)) throw new Error('Reference kWp must be positive');
  const scaled = gen.map(g => (g * trialKwp) / refKwp);
  const deficit = load.map((l, h) => Math.max(0, l - scaled[h]));
  const surplus = load.map((l, h) => Math.max(0, scaled[h] - l));
  const direct = load.map((l, h) => Math.min(l, scaled[h]));
  const L = sum(load);
  return {
    trialKwp, refKwp, scaled, deficit, surplus, direct,
    totals: { load: L, solar: sum(scaled), direct: sum(direct), deficit: sum(deficit), surplus: sum(surplus), pctMetDirect: L > 0 ? (sum(direct) / L) * 100 : 0 }
  };
}

/** Deficit and surplus against trial kWp: shows where extra PV stops reducing the deficit. */
export function sensitivity(load: Hourly, gen: Hourly, refKwp: number, kwps: number[]) {
  return kwps.map(k => {
    const t = hourlyMatch(load, gen, refKwp, k).totals;
    return { kwp: k, deficit: t.deficit, surplus: t.surplus, direct: t.direct };
  });
}
