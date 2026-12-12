/** Step 6: inverter sizing, Amos's formula. Continuous = (peak ÷ 0.8) × (1 + margin). */

export const INVERTER_DERATE = 0.8; // fixed by Amos, not editable

/** Standard hybrid/off-grid sizes, kW. Catalogue models take over once Step 8 data is loaded. */
export const STANDARD_SIZES_KW = [3, 3.6, 5, 6, 8, 10, 12, 15, 16, 20, 25, 30, 40, 50, 60, 80, 100, 125, 150, 200, 250, 500, 1000];

export function sizeInverter(peakKw: number, marginPct = 20, sizes = STANDARD_SIZES_KW) {
  const deratedKw = peakKw / INVERTER_DERATE;
  const continuousKw = deratedKw * (1 + marginPct / 100);
  // round to 1e-9 so 32.4000000001 does not skip past an exact standard size
  const c = Math.round(continuousKw * 1e9) / 1e9;
  const standardKw = sizes.find(s => s >= c) ?? null; // null = larger than any single unit: parallel units needed
  return { peakKw, deratedKw, marginPct, continuousKw, standardKw };
}

/** PV input limit: trial kWp ≤ inverter kW × ratio (1.30). A breach is flagged for the user, never capped. */
export function pvRatioCheck(trialKwp: number, inverterKw: number, ratio = 1.3) {
  const limitKwp = inverterKw * ratio;
  return { trialKwp, limitKwp, ratio: trialKwp / inverterKw, pass: trialKwp <= limitKwp + 1e-9 };
}
