/**
 * Step 7: panel library and stringing (Amos, 13 Dec 2026).
 * Every value is from the linked datasheet. A value the datasheet copy did not give is null.
 */
import type { InverterModel } from './equipment';

export interface PanelModel {
  id: string; brand: string; family: string; model: string; watts: number;
  vmp: number; imp: number; voc: number; isc: number; effPct: number | null;
  /** temperature coefficients, % per °C */
  tcPmaxPct: number; tcVocPct: number; tcIscPct: number;
  maxSystemV: number | null; fuseA: number | null; sizeMm: string; kg: number | null;
  range: 'utility' | 'residential';
  source: { url: string; note?: string }; custom?: boolean; incomplete?: boolean;
}

type Row = [number, number, number, number, number, number | null]; // W, Vmp, Imp, Voc, Isc, eff
interface Family extends Omit<PanelModel, 'id' | 'model' | 'watts' | 'vmp' | 'imp' | 'voc' | 'isc' | 'effPct'> { idp: string; name: (w: number) => string; rows: Row[] }

const FAMILIES: Family[] = [
  { idp: 'jinko-66hl4m-bdv', brand: 'Jinko', family: 'Tiger Neo 66HL4M-BDV (bifacial)', name: w => `JKM${w}N-66HL4M-BDV`, range: 'utility',
    tcPmaxPct: -0.29, tcVocPct: -0.25, tcIscPct: 0.045, maxSystemV: 1500, fuseA: 35, sizeMm: '2382×1134×30', kg: 32.4,
    source: { url: 'https://www.enfsolar.com/pv/panel-datasheet/crystalline/57560', note: '620 W values match the handover brief' },
    rows: [[605, 40.31, 15.01, 48.48, 15.9, 22.4], [610, 40.46, 15.08, 48.68, 15.96, 22.58], [615, 40.6, 15.15, 48.88, 16.02, 22.77], [620, 40.74, 15.22, 49.08, 16.08, 22.95], [625, 40.88, 15.29, 49.28, 16.14, 23.14], [630, 41.02, 15.36, 49.48, 16.2, 23.32]] },
  { idp: 'longi-lr8-66hgd', brand: 'LONGi', family: 'Hi-MO 7 LR8-66HGD (bifacial)', name: w => `LR8-66HGD-${w}M`, range: 'utility',
    tcPmaxPct: -0.28, tcVocPct: -0.23, tcIscPct: 0.045, maxSystemV: 1500, fuseA: 35, sizeMm: '2382×1134×30', kg: 32.5,
    source: { url: 'https://cdn.enfsolar.com/z/pp/2026/1/i20k2rg551gg1/lr8-66hgd-595-625m.pdf', note: 'datasheet weight 32.5 kg (brief had 33.5 kg)' },
    rows: [[595, 39.91, 14.91, 47.78, 15.8, 22.0], [600, 40.11, 14.96, 47.98, 15.85, 22.2], [605, 40.31, 15.01, 48.18, 15.9, 22.4], [610, 40.51, 15.06, 48.38, 15.95, 22.6], [615, 40.71, 15.11, 48.58, 16.0, 22.8], [620, 40.91, 15.16, 48.78, 16.05, 23.0], [625, 41.11, 15.21, 48.98, 16.1, 23.1]] },
  { idp: 'cs-cs62-66tb', brand: 'Canadian Solar', family: 'TOPBiHiKu6 CS6.2-66TB (bifacial)', name: w => `CS6.2-66TB-${w}`, range: 'utility',
    tcPmaxPct: -0.29, tcVocPct: -0.25, tcIscPct: 0.05, maxSystemV: 1500, fuseA: 35, sizeMm: '2382×1134×30', kg: 32.8,
    source: { url: 'https://media.mmem.com.au/Datasheets/CanadianSolar/CanadianSolar_TOPBiHiKu6_570W-630W.pdf' },
    rows: [[595, 40.2, 14.81, 47.4, 15.79, 22.0], [600, 40.4, 14.86, 47.6, 15.85, 22.2], [605, 40.6, 14.91, 47.8, 15.91, 22.4], [610, 40.8, 14.96, 48.0, 15.97, 22.6], [615, 41.0, 15.01, 48.2, 16.02, 22.8], [620, 41.2, 15.06, 48.4, 16.08, 23.0], [625, 41.4, 15.11, 48.6, 16.14, 23.1], [630, 41.6, 15.16, 48.8, 16.2, 23.3]] },
  { idp: 'trina-neg19rc20', brand: 'Trina', family: 'Vertex N TSM-NEG19RC.20 (bifacial)', name: w => `TSM-${w}NEG19RC.20`, range: 'utility',
    tcPmaxPct: -0.29, tcVocPct: -0.24, tcIscPct: 0.04, maxSystemV: 1500, fuseA: 30, sizeMm: '2382×1134×30', kg: 33.7,
    source: { url: 'https://mgr.trinasolar.com/sites/default/files/VertexN_TSM-NEG19RC.20_590-620W_2024_A.pdf', note: 'datasheet weight 33.7 kg (brief had 33.0 kg)' },
    rows: [[595, 40.0, 14.89, 48.1, 15.76, 22.0], [600, 40.3, 14.91, 48.4, 15.8, 22.2], [605, 40.5, 14.94, 48.7, 15.83, 22.4], [610, 40.8, 14.96, 49.0, 15.86, 22.6], [615, 41.1, 14.98, 49.3, 15.89, 22.8], [620, 41.4, 14.99, 49.6, 15.91, 23.0]] },
  { idp: 'ja-jam66d45', brand: 'JA Solar', family: 'JAM66D45 /LB (bifacial)', name: w => `JAM66D45-${w}/LB`, range: 'utility',
    tcPmaxPct: -0.29, tcVocPct: -0.25, tcIscPct: 0.045, maxSystemV: 1500, fuseA: 35, sizeMm: '2382×1134×30', kg: 33.1,
    source: { url: 'https://shop.krannich-solar.com/en-de/index.php/product-downloads/0164012/JAM66D45-630-LB-SU-36/Datasheet-EN.pdf', note: 'only the 615 and 620 W rows read cleanly; efficiency not read' },
    rows: [[615, 39.96, 15.39, 48.3, 16.1, null], [620, 40.21, 15.42, 48.5, 16.13, null]] },

  { idp: 'jinko-54hl4r', brand: 'Jinko', family: 'Tiger Neo 54HL4R-(V)', name: w => `JKM${w}N-54HL4R-(V)`, range: 'residential',
    tcPmaxPct: -0.29, tcVocPct: -0.25, tcIscPct: 0.045, maxSystemV: null, fuseA: null, sizeMm: '1762×1134×30', kg: 22, incomplete: true,
    source: { url: 'https://www.vicoexport.com/wp-content/uploads/2023/11/JKM425-450N-54HL4R-V-F2C1-Vico_Export_Solar_Energy.pdf', note: 'temperature coefficient labels did not read on this copy (values in Jinko order Pmax, Voc, Isc); max system voltage and fuse not read' },
    rows: [[425, 32.18, 13.21, 38.75, 13.66, 21.27], [430, 32.38, 13.28, 38.95, 13.73, 21.52], [435, 32.59, 13.35, 39.16, 13.8, 21.77], [440, 32.81, 13.41, 39.38, 13.86, 22.02], [445, 33.02, 13.48, 39.59, 13.93, 22.27], [450, 33.21, 13.55, 39.78, 14.0, 22.52]] },
  { idp: 'longi-lr5-54hth', brand: 'LONGi', family: 'Hi-MO 6 LR5-54HTH', name: w => `LR5-54HTH-${w}M`, range: 'residential',
    tcPmaxPct: -0.29, tcVocPct: -0.23, tcIscPct: 0.05, maxSystemV: 1500, fuseA: 25, sizeMm: '1722×1134×30', kg: 20.8,
    source: { url: 'https://gycxsolar.com/wp-content/uploads/2023/12/L_Gi_LE_PM_T_PMD_059_F130_LR_5_54_HTH_420_440_M_V1_30_30_and_15_Frame_Explorer_V19_96aefb02d4.pdf' },
    rows: [[420, 32.44, 12.95, 38.73, 14.0, 21.5], [425, 32.64, 13.03, 38.93, 14.07, 21.8], [430, 32.84, 13.1, 39.13, 14.15, 22.0], [435, 33.04, 13.17, 39.33, 14.22, 22.3], [440, 33.24, 13.24, 39.53, 14.3, 22.5]] },
  { idp: 'cs-cs6r-t', brand: 'Canadian Solar', family: 'TOPHiKu6 CS6R-T', name: w => `CS6R-${w}T`, range: 'residential',
    tcPmaxPct: -0.29, tcVocPct: -0.25, tcIscPct: 0.05, maxSystemV: 1000, fuseA: 25, sizeMm: '1722×1134×30', kg: 21.3,
    source: { url: 'https://cdn.enfsolar.com/z/pp/2024/11/ejh89b70h6911u/cs-datasheet-tophiku6-cs6r-t-v2-1-en-uni-9177.pdf', note: 'sold as 1000 V or 1500 V versions; 1000 V used here to be safe' },
    rows: [[425, 31.8, 13.37, 38.8, 13.78, 21.8], [430, 32.0, 13.44, 39.0, 13.86, 22.0], [435, 32.2, 13.51, 39.2, 13.94, 22.3], [440, 32.4, 13.59, 39.4, 14.01, 22.5], [445, 32.6, 13.66, 39.6, 14.09, 22.8], [450, 32.8, 13.72, 39.8, 14.16, 23.0]] },
  { idp: 'trina-neg9r28', brand: 'Trina', family: 'Vertex S+ TSM-NEG9R.28', name: w => `TSM-${w}NEG9R.28`, range: 'residential',
    tcPmaxPct: -0.30, tcVocPct: -0.24, tcIscPct: 0.04, maxSystemV: 1500, fuseA: 20, sizeMm: '1762×1134×30', kg: 21.0,
    source: { url: 'https://pages.trinasolar.com/rs/567-KJK-096/images/NEG9R.28_EN_2023_MEA region.pdf' },
    rows: [[425, 42.9, 9.92, 50.9, 10.56, 21.3], [430, 43.2, 9.96, 51.4, 10.59, 21.5], [435, 43.6, 9.99, 51.8, 10.64, 21.8], [440, 44.0, 10.01, 52.2, 10.67, 22.0], [445, 44.3, 10.05, 52.6, 10.71, 22.3], [450, 44.6, 10.09, 52.9, 10.74, 22.5]] },
  { idp: 'ja-jam54d41', brand: 'JA Solar', family: 'JAM54D41 /LB (bifacial)', name: w => `JAM54D41-${w}/LB`, range: 'residential',
    tcPmaxPct: -0.29, tcVocPct: -0.25, tcIscPct: 0.045, maxSystemV: 1500, fuseA: 30, sizeMm: '1762×1134×30', kg: 22,
    source: { url: 'https://portal.segen.co.uk/reseller/docs/JAM54D41%20430-455%20LB%20Global_EN_20250303A.pdf', note: '450 and 455 W rows left out: their Voc looks misprinted' },
    rows: [[430, 32.12, 13.39, 38.5, 14.14, 21.5], [435, 32.29, 13.47, 38.7, 14.23, 21.8], [440, 32.47, 13.55, 38.9, 14.31, 22.0], [445, 32.65, 13.63, 39.1, 14.4, 22.3]] }
];

export const PANELS: PanelModel[] = FAMILIES.flatMap(({ idp, name, rows, ...f }) =>
  rows.map(([watts, vmp, imp, voc, isc, effPct]) => ({ ...f, id: `${idp}-${watts}`, model: name(watts), watts, vmp, imp, voc, isc, effPct })));

export const DEFAULT_PANEL_ID = 'jinko-66hl4m-bdv-620';

export interface StringInputs {
  panel: PanelModel; inverter: InverterModel; inverterCount: number;
  /** modules in series per string, and strings in total */
  series: number; strings: number;
  /** coldest ambient (cells at sunrise sit at about ambient) and hottest cell temperature, °C */
  tColdC: number; tCellHotC: number;
}
export type CheckLevel = 'fail' | 'warn' | 'ok' | 'unknown';
export interface StringCheck { key: string; level: CheckLevel; label: string; value: number | null; limit: number | null; unit: string }

/** Voltage and current of one string at the temperature extremes. Vmp follows the Pmax coefficient (datasheets rarely give a Vmp one). */
export function stringElectrical(p: PanelModel, series: number, tColdC: number, tCellHotC: number) {
  const k = (tc: number, t: number) => 1 + (tc / 100) * (t - 25);
  return {
    vocCold: p.voc * k(p.tcVocPct, tColdC) * series,
    vmpHot: p.vmp * k(p.tcPmaxPct, tCellHotC) * series,
    vmpCold: p.vmp * k(p.tcPmaxPct, tColdC) * series,
    vmpStc: p.vmp * series,
    iscHot: p.isc * k(p.tcIscPct, tCellHotC)
  };
}

/** Allowed modules per string for this panel and inverter. */
export function seriesRange(p: PanelModel, inv: InverterModel, tColdC: number, tCellHotC: number) {
  const one = stringElectrical(p, 1, tColdC, tCellHotC);
  const vmax = Math.min(inv.maxDcV ?? Infinity, p.maxSystemV ?? Infinity);
  const max = Math.min(Math.floor(vmax / one.vocCold + 1e-9), inv.mpptMaxV != null ? Math.floor(inv.mpptMaxV / one.vmpCold + 1e-9) : Infinity);
  const min = inv.mpptMinV != null ? Math.ceil(inv.mpptMinV / one.vmpHot - 1e-9) : 1;
  return { min: Math.max(1, min), max: Number.isFinite(max) ? max : null };
}

/** Strings per MPPT current limit (operating current, or short-circuit when that is the tighter limit). */
export function maxStringsPerMppt(p: PanelModel, inv: InverterModel, tCellHotC: number) {
  const iscHot = stringElectrical(p, 1, 25, tCellHotC).iscHot;
  const a = inv.iscMpptA != null ? Math.floor(inv.iscMpptA / iscHot + 1e-9) : Infinity;
  // Imp above the tracker's working current only clips output (flagged as a warning), so one string is still allowed;
  // the short-circuit current is the hard limit.
  const b = inv.maxImpptA != null ? Math.max(1, Math.floor(inv.maxImpptA / p.imp + 1e-9)) : Infinity;
  const n = Math.min(a, b);
  return Number.isFinite(n) ? Math.max(0, n) : null;
}

/**
 * Layout close to the module count from hourly match: the series length in the allowed range that
 * wastes fewest modules, strings spread over the MPPTs. Returns null when no layout fits.
 */
export function suggestLayout(modules: number, p: PanelModel, inv: InverterModel, inverterCount: number, tColdC: number, tCellHotC: number) {
  const r = seriesRange(p, inv, tColdC, tCellHotC);
  if (r.max == null || r.max < r.min) return null;
  const mppts = (inv.mppts ?? 1) * inverterCount;
  const perMppt = maxStringsPerMppt(p, inv, tCellHotC);
  let best: { series: number; strings: number; modules: number; diff: number } | null = null;
  for (let s = r.max; s >= r.min; s--) {
    const t = Math.max(1, Math.round(modules / s));
    if (perMppt != null && Math.ceil(t / mppts) > perMppt) continue;
    if (inv.maxPvKwPerMppt != null && Math.ceil(t / mppts) * s * p.watts > inv.maxPvKwPerMppt * 1000 + 1e-6) continue;
    const diff = Math.abs(t * s - modules);
    if (!best || diff < best.diff) best = { series: s, strings: t, modules: t * s, diff };
  }
  return best;
}

export function stringChecks(x: StringInputs) {
  const { panel: p, inverter: inv, inverterCount: n, series, strings, tColdC, tCellHotC } = x;
  const e = stringElectrical(p, series, tColdC, tCellHotC);
  const mppts = (inv.mppts ?? 1) * n;
  const perMppt = Math.ceil(strings / mppts);
  const kwp = (series * strings * p.watts) / 1000;
  const c: StringCheck[] = [];
  const add = (key: string, label: string, value: number, limit: number | null, ok: (v: number, l: number) => boolean, bad: CheckLevel, unit: string) =>
    c.push({ key, label, value, limit, unit, level: limit == null ? 'unknown' : ok(value, limit) ? 'ok' : bad });
  add('voc-inv', 'Open-circuit voltage on the coldest morning', e.vocCold, inv.maxDcV, (v, l) => v <= l, 'fail', 'V');
  if (p.maxSystemV != null) add('voc-mod', 'Open-circuit voltage vs the panel\'s maximum system voltage', e.vocCold, p.maxSystemV, (v, l) => v <= l, 'fail', 'V');
  add('vmp-hot', 'Working voltage on the hottest day', e.vmpHot, inv.mpptMinV, (v, l) => v >= l, 'fail', 'V');
  add('vmp-cold', 'Working voltage on the coldest morning', e.vmpCold, inv.mpptMaxV, (v, l) => v <= l, 'warn', 'V');
  add('isc', 'Short-circuit current per MPPT', e.iscHot * perMppt, inv.iscMpptA, (v, l) => v <= l, 'fail', 'A');
  add('imp', 'Working current per MPPT', p.imp * perMppt, inv.maxImpptA, (v, l) => v <= l, 'warn', 'A');
  if (inv.maxPvKwPerMppt != null) add('kw-mppt', 'PV power per MPPT', (perMppt * series * p.watts) / 1000, inv.maxPvKwPerMppt, (v, l) => v <= l + 1e-9, 'fail', 'kWp');
  add('kwp', 'Array size vs the PV input', kwp, inv.maxPvKw != null ? inv.maxPvKw * n : null, (v, l) => v <= l + 1e-9, 'fail', 'kWp');
  /** three or more strings in parallel can push more than the fuse rating back into one string */
  const fusesNeeded = p.fuseA != null && perMppt >= 3 && (perMppt - 1) * e.iscHot > p.fuseA;
  return { ...e, mppts, perMppt, kwp, modules: series * strings, checks: c, fusesNeeded, uneven: strings % mppts !== 0 };
}
