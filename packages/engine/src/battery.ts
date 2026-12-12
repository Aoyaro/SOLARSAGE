/** Step 5: battery sizing, Amos's rule, with every step exposed. */
import { Hourly, sum } from './load';

export interface BatteryInputs {
  unitKwh: number; // 5.12
  systemVoltage: number; // 48
  dodPct: number; // 90
  invEffPct: number; // 95
  marginPct: number; // optional, 0-10% (Amos 12 Dec 2026; Muse used 25%)
  autonomyDays: number; // 1
  cRate: number; // 0.5
  startSocPct: number; // 80 for new projects
  /** inverter/charger charge rating, kW (set from the inverter step); charging is also capped at bank × C-rate */
  maxChargeKw?: number;
  /** apply the C-rate limit to charging (optional feature, Amos 12 Dec 2026); default on in the engine */
  applyCRate?: boolean;
}

export const BATTERY_DEFAULTS: BatteryInputs = {
  unitKwh: 5.12, systemVoltage: 48, dodPct: 90, invEffPct: 95, marginPct: 0, autonomyDays: 1, cRate: 0.5, startSocPct: 80
};

export interface BatterySizing {
  drawnKwh: number; // energy drawn from the battery per day (deficit total)
  neededKwh: number; // drawn ÷ inverter efficiency
  usableKwh: number; // needed × (1 + margin)
  installedKwh: number; // usable ÷ DoD
  units: number; // CEILING(installed ÷ unit)
  bankKwh: number; // units × unit
  bankAh: number; // at system voltage
  maxDischargeKw: number; // bank × C-rate
}

export function sizeBattery(drawnKwh: number, b: BatteryInputs): BatterySizing {
  const neededKwh = drawnKwh / (b.invEffPct / 100);
  const usableKwh = neededKwh * (1 + b.marginPct / 100);
  const installedKwh = usableKwh / (b.dodPct / 100);
  // tolerance stops float noise (e.g. 7.0000000001) adding a unit
  const units = Math.ceil(installedKwh / b.unitKwh - 1e-9);
  const bankKwh = units * b.unitKwh;
  return { drawnKwh, neededKwh, usableKwh, installedKwh, units, bankKwh, bankAh: (bankKwh * 1000) / b.systemVoltage, maxDischargeKw: bankKwh * b.cRate };
}

export interface SocStep { hour: number; startKwh: number; charged: number; discharged: number; unmet: number; endKwh: number; socPct: number; /** surplus that could not be stored because of the charge-rate cap, kWh */ capped: number }

/**
 * State-of-charge walk through the design day. Surplus × inverter efficiency charges the bank up to full,
 * deficit ÷ inverter efficiency is drawn down to the DoD floor (min SoC = 100% − DoD);
 * anything below the floor is unmet load.
 */
export function socWalk(deficit: Hourly, surplus: Hourly, bankKwh: number, b: BatteryInputs): { steps: SocStep[]; unmetKwh: number; minSocPct: number; cappedKwh: number; chargeLimitKw: number } {
  const floor = bankKwh * (1 - b.dodPct / 100), eff = b.invEffPct / 100;
  // charging is capped at bank × C-rate per hour, and at the inverter's charge rating when known (Amos, 12 Dec 2026)
  const limit = Math.min(b.applyCRate === false ? Infinity : bankKwh * b.cRate, b.maxChargeKw ?? Infinity);
  let e = bankKwh * (b.startSocPct / 100), unmetKwh = 0, minSoc = 100, cappedKwh = 0;
  const steps: SocStep[] = [];
  for (let h = 0; h < 24; h++) {
    const start = e;
    // charging also loses (Amos, 12 Dec 2026): surplus × efficiency is stored, up to full
    const charged = Math.min(surplus[h] * eff, bankKwh - e, limit);
    // surplus lost to the rate cap only (a full bank is not counted)
    const capped = Math.max(0, Math.min(surplus[h] * eff, bankKwh - e) - limit) / eff;
    cappedKwh += capped;
    e += charged;
    const want = deficit[h] / eff;
    const avail = Math.max(0, e - floor);
    const draw = Math.min(want, avail);
    e -= draw;
    const unmet = (want - draw) * eff; // in load kWh
    unmetKwh += unmet;
    const socPct = bankKwh > 0 ? (e / bankKwh) * 100 : 0;
    minSoc = Math.min(minSoc, socPct);
    steps.push({ hour: h, startKwh: start, charged, discharged: draw, unmet, endKwh: e, socPct, capped });
  }
  return { steps, unmetKwh, minSocPct: minSoc, cappedKwh, chargeLimitKw: limit };
}

/**
 * Overnight stretch 18:00–06:00. Needed = deficit over those hours. Available = energy in
 * the bank at 18:00 (from the SoC walk) above the DoD floor, × inverter efficiency.
 * Pamela: needed 22.99 kWh; 40.96 kWh at 18:00 → (40.96 − 4.096) × 0.95 = 35.02 kWh.
 */
export function overnightCheck(deficit: Hourly, bankKwhAt18: number, bankKwh: number, b: BatteryInputs) {
  const hours = [18, 19, 20, 21, 22, 23, 0, 1, 2, 3, 4, 5];
  const neededKwh = sum(hours.map(h => deficit[h]));
  const floor = bankKwh * (1 - b.dodPct / 100);
  const availableKwh = Math.max(0, bankKwhAt18 - floor) * (b.invEffPct / 100);
  return { neededKwh, bankKwhAt18, availableKwh, pass: availableKwh >= neededKwh };
}

/** Battery discharge vs peak load: highlighted, never auto-corrected. */
export function dischargeCheck(bankKwh: number, cRate: number, peakKw: number) {
  const maxKw = bankKwh * cRate;
  return { maxKw, peakKw, pass: maxKw >= peakKw };
}

/**
 * Steady daily cycle (Amos, 12 Dec 2026: "starting charge should be carried over from the previous
 * day"). The design day is repeated with each day starting at the charge the previous one ended
 * with, until midnight charge stops changing. Starts from a full bank; returns that day's walk.
 */
export function steadyStateWalk(deficit: Hourly, surplus: Hourly, bankKwh: number, b: BatteryInputs) {
  let start = 100, walk = socWalk(deficit, surplus, bankKwh, { ...b, startSocPct: start }), days = 1;
  while (days < 200) {
    const end = walk.steps[23].socPct;
    if (Math.abs(end - start) < 1e-7) break;
    start = end;
    walk = socWalk(deficit, surplus, bankKwh, { ...b, startSocPct: start });
    days++;
  }
  return { ...walk, startSocPct: start, daysToSettle: days };
}

/**
 * Can solar refill what the battery gives out? Over a repeated design day the bank must take in
 * at least what it gives: surplus × eff (stored) ≥ deficit ÷ eff (drawn). If not, the bank runs
 * down whatever its size, and a bigger bank does not help; the array (or another source) must grow.
 */
export function refillCheck(deficit: Hourly, surplus: Hourly, b: BatteryInputs) {
  const eff = b.invEffPct / 100;
  const storableKwh = sum(surplus) * eff, drawnKwh = sum(deficit) / eff;
  return { storableKwh, drawnKwh, pass: storableKwh >= drawnKwh - 1e-9 };
}

/** Smallest array (kWp, 0.1 steps) whose design-day surplus can refill the battery; null if none up to maxKwp. */
export function minKwpForRefill(load: Hourly, gen: Hourly, refKwp: number, b: BatteryInputs, maxKwp = 10000): number | null {
  const eff = b.invEffPct / 100;
  const ok = (k: number) => {
    let s = 0, d = 0;
    for (let h = 0; h < 24; h++) { const g = (gen[h] * k) / refKwp; s += Math.max(0, g - load[h]); d += Math.max(0, load[h] - g); }
    return s * eff >= d / eff;
  };
  if (!ok(maxKwp)) return null;
  let lo = 0, hi = maxKwp;
  for (let i = 0; i < 60; i++) { const mid = (lo + hi) / 2; if (ok(mid)) hi = mid; else lo = mid; }
  return Math.ceil(hi * 10) / 10;
}

/**
 * Discharge-stretch check (replaces the fixed 18:00–06:00 window, Amos 12 Dec 2026). The stretch runs
 * from the first hour after the last solar surplus to the last hour before surplus returns, wrapping past
 * midnight: the whole time the battery carries the load without being recharged. With several such
 * stretches the one with the largest deficit is used.
 * Needed = deficit over the stretch. Available = (bank energy when it starts − DoD floor) × efficiency.
 */
export function dischargeStretchCheck(deficit: Hourly, surplus: Hourly, walkSteps: SocStep[], bankKwh: number, b: BatteryInputs) {
  const floor = bankKwh * (1 - b.dodPct / 100), eff = b.invEffPct / 100;
  const sunny = surplus.map(v => v > 1e-9);
  let best = { start: 0, hours: 24, needed: deficit.reduce((a, v) => a + v, 0) };
  if (sunny.some(Boolean)) {
    best = { start: 0, hours: 0, needed: -1 };
    for (let h = 0; h < 24; h++) {
      if (!(sunny[(h + 23) % 24] && !sunny[h])) continue; // a stretch starts right after a surplus hour
      let n = 0, need = 0;
      while (n < 24 && !sunny[(h + n) % 24]) { need += deficit[(h + n) % 24]; n++; }
      if (need > best.needed) best = { start: h, hours: n, needed: need };
    }
  }
  const startKwh = walkSteps[best.start].startKwh;
  const availableKwh = Math.max(0, startKwh - floor) * eff;
  const endHour = (best.start + best.hours) % 24; // first hour after the stretch
  return { startHour: best.start, endHour, hours: best.hours, neededKwh: best.needed, startKwh, availableKwh, pass: availableKwh >= best.needed - 1e-9 };
}

/**
 * Units when the C-rate check is on (Amos, 12 Dec 2026: "the recommended units may change").
 * The recommendation is the largest of:
 *  - energy units: Amos's chain (deficit ÷ eff × margin ÷ DoD ÷ unit, rounded up)
 *  - discharge units: bank × C must cover the peak hourly load → CEILING(peak ÷ (unit × C))
 *  - charging units: the fewest units, from the energy units up, whose capped charging still meets
 *    the whole design day (no unmet load) on the repeated day
 */
export function unitsWithCRate(deficit: Hourly, surplus: Hourly, peakKw: number, b: BatteryInputs) {
  const energy = sizeBattery(sum(deficit), b).units;
  const discharge = b.cRate > 0 ? Math.ceil(peakKw / (b.unitKwh * b.cRate) - 1e-9) : energy;
  let charging: number | null = null;
  for (let u = Math.max(1, energy); u <= Math.max(1, energy) * 4 + 4; u++) {
    const w = steadyStateWalk(deficit, surplus, u * b.unitKwh, { ...b, applyCRate: true });
    if (w.unmetKwh <= 1e-6) { charging = u; break; }
  }
  const units = Math.max(energy, discharge, charging ?? energy);
  const reason = units === energy ? 'energy' : units === discharge && discharge >= (charging ?? 0) ? 'discharge' : 'charging';
  return { energy, discharge, charging, units, reason };
}
