/**
 * Grid-tie sizing: no battery; the grid covers what solar does not. In Kenya most sites cannot sell to the grid,
 * so by default the array is sized for self-consumption (zero export): solar above the load is wasted.
 */
import { hourlyMatch } from './match';
import type { Hourly } from './load';

export type ExportMode = 'zero' | 'net';
export const DEFAULT_DC_AC = 1.2;
export const DEFAULT_SPILL_PCT = 5;

export function gridTieResult(load: Hourly, gen: Hourly, refKwp: number, kwp: number) {
  const m = hourlyMatch(load, gen, refKwp, kwp);
  const t = m.totals;
  return {
    m,
    selfUsedKwh: t.direct,
    gridImportKwh: t.deficit,
    spillKwh: t.surplus,
    /** share of the solar that the site uses */
    selfConsumptionPct: t.solar > 0 ? (t.direct / t.solar) * 100 : 0,
    /** share of the load that solar covers */
    solarFractionPct: t.load > 0 ? (t.direct / t.load) * 100 : 0,
    spillPct: t.solar > 0 ? (t.surplus / t.solar) * 100 : 0
  };
}

/** Largest array (0.5 kWp steps) whose spill stays within the limit on the design day. */
export function recommendGridTieKwp(load: Hourly, gen: Hourly, refKwp: number, spillPct = DEFAULT_SPILL_PCT, step = 0.5, maxKwp = 2000) {
  let best = 0;
  for (let k = step; k <= maxKwp + 1e-9; k += step) {
    if (gridTieResult(load, gen, refKwp, k).spillPct <= spillPct + 1e-9) best = k; else break;
  }
  return Math.round(best * 10) / 10;
}

/** AC rating needed for the array at the chosen DC/AC ratio. */
export const gridTieAcKw = (kwp: number, dcAc = DEFAULT_DC_AC) => kwp / dcAc;
