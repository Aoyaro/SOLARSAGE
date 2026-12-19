/**
 * Shading and losses.
 *
 * - System loss can be itemised (soiling, cables, mismatch, ...). The items combine multiplicatively:
 *   total = 1 - product(1 - item), which is the single "system loss" PVGIS takes.
 * - Near obstacles (a building, a tree, a water tank) are entered as a compass range and the angle
 *   above the horizontal seen from the array. They are merged with the PVGIS terrain horizon (taking
 *   the higher of the two in each direction) and sent to PVGIS as its user horizon.
 * - The loss breakdown comes from PVGIS's own annual totals (PVcalc): in-plane irradiation with and
 *   without the horizon, reflection (AOI), spectral, temperature/low irradiance, then system losses.
 */

export interface LossItem { key: string; name: string; def: number; hint: string }

export const LOSS_ITEMS: LossItem[] = [
  { key: 'soiling', name: 'Soiling (dust, bird droppings)', def: 2, hint: '2–5% in dusty areas without regular cleaning' },
  { key: 'dcCable', name: 'DC cable', def: 1.5, hint: 'Voltage drop in string and array cables' },
  { key: 'mismatch', name: 'Module mismatch', def: 1.5, hint: 'Spread in module power within a string' },
  { key: 'inverter', name: 'Inverter conversion', def: 3, hint: '100% minus the inverter weighted efficiency' },
  { key: 'acCable', name: 'AC cable and transformer', def: 1, hint: 'Inverter to the point of use' },
  { key: 'degradation', name: 'Ageing (LID, first-year degradation)', def: 2, hint: 'Typical first-year loss on the datasheet warranty' },
  { key: 'availability', name: 'Downtime', def: 1, hint: 'Faults, maintenance, grid outages for grid-tie' },
  { key: 'other', name: 'Other', def: 0, hint: 'Anything not listed' },
];

export type LossItems = Record<string, number>;

export const defaultLossItems = (): LossItems => Object.fromEntries(LOSS_ITEMS.map(i => [i.key, i.def]));

/** Combined system loss in %, to 0.1. */
export function combinedLossPct(items: LossItems): number {
  const keep = LOSS_ITEMS.reduce((k, i) => k * (1 - (Number(items[i.key]) || 0) / 100), 1);
  return Math.round((1 - keep) * 1000) / 10;
}

export interface Obstacle { name: string; from: number; to: number; elev: number }

/** Number of directions in the horizon profile sent to PVGIS (every 7.5°, from north, clockwise). */
export const HORIZON_STEPS = 48;

const norm = (d: number) => ((d % 360) + 360) % 360;

/** True when compass direction d lies inside from→to going clockwise (wraps past north). */
export function inRange(d: number, from: number, to: number): boolean {
  const a = norm(from), b = norm(to), x = norm(d);
  return a <= b ? x >= a && x <= b : x >= a || x <= b;
}

export function validObstacle(o: Obstacle): boolean {
  return [o.from, o.to, o.elev].every(Number.isFinite) && o.elev > 0 && o.elev < 90;
}

/** Highest obstacle angle at each of n directions from north clockwise. */
export function obstacleHorizon(obstacles: Obstacle[], n = HORIZON_STEPS): number[] {
  const ok = obstacles.filter(validObstacle);
  return Array.from({ length: n }, (_, i) => Math.max(0, ...ok.filter(o => inRange((i * 360) / n, o.from, o.to)).map(o => o.elev)));
}

/**
 * Terrain horizon from PVGIS printhorizon: outputs.horizon_profile = [{ A, H_hor }] with A measured
 * from south (0 = south, -90 = east, 90 = west). Returns the height at n directions from north
 * clockwise, by linear interpolation.
 */
export function terrainHorizon(profile: { A: number; H_hor: number }[], n = HORIZON_STEPS): number[] {
  const pts = profile.map(p => ({ az: norm(p.A + 180), h: p.H_hor })).sort((a, b) => a.az - b.az);
  if (!pts.length) return new Array(n).fill(0);
  return Array.from({ length: n }, (_, i) => {
    const d = (i * 360) / n;
    const lo = [...pts].reverse().find(q => q.az <= d) ?? pts[pts.length - 1];
    const hi = pts.find(q => q.az >= d) ?? pts[0];
    if (lo.az === hi.az) return lo.h;
    const span = norm(hi.az - lo.az), off = norm(d - lo.az);
    return Math.round((lo.h + ((hi.h - lo.h) * off) / span) * 10) / 10;
  });
}

/** Terrain and obstacles together: the higher of the two in each direction. */
export function mergeHorizon(terrain: number[], obstacles: Obstacle[]): number[] {
  const ob = obstacleHorizon(obstacles, terrain.length);
  return terrain.map((h, i) => Math.max(h, ob[i]));
}

/** Short stable key for the obstacles, stored with the generation so a change triggers a refetch. */
export function shadingKey(obstacles: Obstacle[] | undefined): string {
  return (obstacles ?? []).filter(validObstacle).map(o => `${norm(o.from)}:${norm(o.to)}:${o.elev}`).join(';');
}

/** PVGIS PVcalc annual totals, as returned by our server (losses mode). */
export interface LossReport {
  kwp: number; lossPct: number; shading: string; lat: number; lon: number; tilt: number; bearing: number;
  /** annual in-plane irradiation kWh/m², without and with the horizon (terrain + obstacles) */
  hOpen: number; hShaded: number;
  /** PVGIS percentages (negative = loss) */
  lAoi: number; lSpec: number; lTg: number;
  /** annual AC energy kWh at kwp */
  eY: number;
  terrain: number[]; horizon: number[];
  fetchedAt: string;
}

export interface WaterfallStep { name: string; pct: number; kwh: number; after: number }

/**
 * Annual energy from nominal (in-plane irradiation x kWp, no horizon) down to PVGIS's yearly energy,
 * one step per loss. A last "Rounding" step appears only if the steps miss PVGIS's total by over 0.5%.
 */
export function lossWaterfall(r: LossReport, items: LossItems | null): { start: number; steps: WaterfallStep[]; end: number } {
  const start = r.hOpen * r.kwp;
  const steps: WaterfallStep[] = [];
  let e = start;
  const add = (name: string, factor: number) => {
    const after = e * factor;
    steps.push({ name, pct: (factor - 1) * 100, kwh: after - e, after });
    e = after;
  };
  add('Horizon and shading', r.hOpen > 0 ? r.hShaded / r.hOpen : 1);
  add('Reflection (angle of incidence)', 1 + r.lAoi / 100);
  add('Spectral', 1 + r.lSpec / 100);
  add('Temperature and low light', 1 + r.lTg / 100);
  if (items) for (const i of LOSS_ITEMS) { const v = Number(items[i.key]) || 0; if (v) add(i.name, 1 - v / 100); }
  else add('System losses', 1 - r.lossPct / 100);
  if (Math.abs(e - r.eY) > 0.005 * r.eY) { steps.push({ name: 'Rounding', pct: (r.eY / e - 1) * 100, kwh: r.eY - e, after: r.eY }); e = r.eY; }
  return { start, steps, end: r.eY };
}
