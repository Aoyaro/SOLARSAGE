import type { Generation } from '@solarsage/engine';

/** Explicit test data only: day 1 of the Acme workbook's 84 kWp profile, used for every month. Never a fallback. */
const ACME_DAY_KW = [0, 0, 0, 0, 0, 0, 0, 0.4391, 11.7419, 28.9784, 43.3976, 51.0751, 53.9359, 52.5183, 46.6623, 35.6348, 19.2874, 3.3904, 0, 0, 0, 0, 0, 0];

export function acmeTestGeneration(): Generation {
  const y = ACME_DAY_KW.reduce((s, v) => s + v, 0);
  return {
    source: 'test-data', inputLat: NaN, inputLon: NaN, inputTilt: NaN, inputBearing: NaN, inputLossPct: NaN, inputPeakKwp: 84,
    fetchedAt: new Date().toISOString(), monthlyDays: Array.from({ length: 12 }, () => ACME_DAY_KW.slice()), annualDay: ACME_DAY_KW.slice(),
    monthlyYield: new Array(12).fill(y), worstMonth: 0
  };
}
