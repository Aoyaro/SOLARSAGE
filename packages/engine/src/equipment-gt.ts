/**
 * Grid-tie (on-grid string) inverters. Every value from the maker's spec page or datasheet linked in `source`;
 * a value that could not be read unambiguously is null and the model is marked incomplete.
 * Recommended max PV power is used as maxPvKw.
 */
import type { InverterModel } from './equipment';

const gt = (x: Omit<InverterModel, 'kind' | 'batteryVmin' | 'batteryVmax' | 'maxChargeA' | 'maxDischargeA' | 'surge' | 'maxParallel'>): InverterModel =>
  ({ kind: 'grid-tie', batteryVmin: 0, batteryVmax: 0, maxChargeA: null, maxDischargeA: null, surge: null, maxParallel: null, ...x });

const HW_L1 = 'https://solar.huawei.com/en/products/SUN2000-3-4-5-6KTL-L1/specs/';
const HW_M1 = 'https://solar.huawei.com/en/products/sun2000-3-4-5-6-8-10ktl-m1/specs/';
const HW_M3 = 'https://support.huawei.com/enterprise/en/doc/EDOC1100164794/8ab3b4d4/technical-specifications';
const HW_50 = 'https://solar.huawei.com/ie/products/sun2000-50ktl-m3/specs/';
const GW_MOD = 'https://b2b.offgridtec.com/media/product_attachements/Growatt_MOD%2010-15KTL3-X_Datenblatt.pdf';
const SOLIS_S6 = 'https://solisinverters.com/uploads/file/Solis_datasheet_S6-GR1P(2,5-6)K-S_PHL_V2,0_202410.pdf';

export const GT_INVERTERS: InverterModel[] = [
  ...([[3, 4.5, 98.3], [4, 6, 98.4], [5, 7.5, 98.4], [6, 9, 98.4]] as const).map(([kw, pv, eff]) => gt({
    id: `hw-sun2000-${kw}ktl-l1`, brand: 'Huawei', model: `SUN2000-${kw}KTL-L1`, phase: 'single', ratedKw: kw, maxPvKw: pv,
    maxDcV: 600, mpptMinV: 90, mpptMaxV: 560, mppts: 2, maxImpptA: 12.5, iscMpptA: 18, maxEffPct: eff,
    source: { url: HW_L1, note: 'Battery-ready (Huawei LUNA2000 high-voltage battery); used here as grid-tie.' } })),
  ...([[3, 4.5, 98.2], [4, 6, 98.3], [5, 7.5, 98.4], [6, 9, 98.6], [8, 12, 98.6], [10, 15, 98.6]] as const).map(([kw, pv, eff]) => gt({
    id: `hw-sun2000-${kw}ktl-m1`, brand: 'Huawei', model: `SUN2000-${kw}KTL-M1`, phase: 'three', ratedKw: kw, maxPvKw: pv,
    maxDcV: 1100, mpptMinV: 140, mpptMaxV: 980, mppts: 2, maxImpptA: 13.5, iscMpptA: 19.5, maxEffPct: eff,
    source: { url: HW_M1, note: 'Short-circuit current 19.5 A as listed (per tracker, one input each).' } })),
  ...([[30, 45], [40, 60]] as const).map(([kw, pv]) => gt({
    id: `hw-sun2000-${kw}ktl-m3`, brand: 'Huawei', model: `SUN2000-${kw}KTL-M3`, phase: 'three', ratedKw: kw, maxPvKw: pv,
    maxDcV: 1100, mpptMinV: 200, mpptMaxV: 1000, mppts: 4, maxImpptA: 27, iscMpptA: 40, maxEffPct: null,
    source: { url: HW_M3, note: 'Operating MPPT range 200–1000 V; full-load range is narrower and depends on grid voltage. Efficiency per model not clearly given.' } })),
  gt({ id: 'hw-sun2000-50ktl-m3', brand: 'Huawei', model: 'SUN2000-50KTL-M3', phase: 'three', ratedKw: 50, maxPvKw: null,
    maxDcV: 1100, mpptMinV: 200, mpptMaxV: 1000, mppts: 4, maxImpptA: 30, iscMpptA: 40, maxEffPct: 98.5, incomplete: true,
    source: { url: HW_50, note: 'Recommended max PV power not on the spec page.' } }),
  ...([[10, 15], [11, 16.5], [12, 18], [13, 19.5], [15, 22.5]] as const).map(([kw, pv]) => gt({
    id: `gw-mod-${kw}ktl3-x`, brand: 'Growatt', model: `MOD ${kw}KTL3-X`, phase: 'three', ratedKw: kw, maxPvKw: pv,
    maxDcV: 1100, mpptMinV: 140, mpptMaxV: 1000, mppts: 2, maxImpptA: null, iscMpptA: null, maxEffPct: 98.6, incomplete: true,
    source: { url: GW_MOD, note: 'MPPT currents (13 A or 16 A) could not be matched to models in the datasheet.' } })),
  ...([[2.5, 3.75], [3, 4.5], [3.6, 5.4], [4, 6], [4.6, 6.9], [5, 7.5], [6, 9]] as const).map(([kw, pv]) => gt({
    id: `solis-s6-gr1p${String(kw).replace('.', '')}k`, brand: 'Solis', model: `S6-GR1P${kw}K-S`, phase: 'single', ratedKw: kw, maxPvKw: pv,
    maxDcV: 550, mpptMinV: null, mpptMaxV: 550, mppts: 2, maxImpptA: 16, iscMpptA: 22, maxEffPct: null, incomplete: true,
    source: { url: SOLIS_S6, note: 'Datasheet gives two MPPT ranges (50–550 V and 90–550 V) without saying which models; lower limit left blank.' } })),
];
