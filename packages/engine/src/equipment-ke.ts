/**
 * Brands sold in Kenya (Amos, 13 Dec 2026): Dyness, BYD, Pylontech, Pytes, Soluna, LVTOPSUN batteries;
 * Deye, Solis, Dyness and Victron inverters. Values from the linked datasheets. Where a datasheet copy
 * was hard to read the value is null and the model is marked incomplete; nothing is filled in by guess.
 */
import type { BatteryModel, InverterModel, ChargeControllerModel } from './equipment';

const LFP = 'LiFePO4';
export const KE_BATTERIES: BatteryModel[] = [
  { id: 'py-us2000c', brand: 'Pylontech', model: 'US2000C 2.4 kWh', chemistry: LFP, nominalV: 48, kwh: 2.4, ah: null, maxDodPct: 95, maxChargeA: 25, maxDischargeA: 25, maxParallel: 16,
    cycles: '>8000 at 25 °C', weightKg: 22.5, bus: 'LV', source: { url: 'https://portal.segen.co.uk/reseller/docs/2023-Residential-BESS-PY230529-EN.pdf', note: 'Usable 2.28 kWh (95%). 16 modules per string; more through a hub.' } },
  { id: 'py-us3000c', brand: 'Pylontech', model: 'US3000C 3.55 kWh', chemistry: LFP, nominalV: 48, kwh: 3.55, ah: null, maxDodPct: 95, maxChargeA: 37, maxDischargeA: 37, maxParallel: 16,
    cycles: '>8000 at 25 °C', weightKg: 32, bus: 'LV', source: { url: 'https://portal.segen.co.uk/reseller/docs/2023-Residential-BESS-PY230529-EN.pdf', note: 'Usable 3.37 kWh (95%). 16 modules per string; more through a hub.' } },
  { id: 'py-us5000', brand: 'Pylontech', model: 'US5000 4.8 kWh', chemistry: LFP, nominalV: 48, kwh: 4.8, ah: null, maxDodPct: 95, maxChargeA: 100, maxDischargeA: 100, maxParallel: 16,
    cycles: '>8000 at 25 °C', weightKg: 39.7, bus: 'LV', source: { url: 'https://portal.segen.co.uk/reseller/docs/2023-Residential-BESS-PY230529-EN.pdf', note: 'Usable 4.56 kWh (95%). Recommended current 80 A, maximum 100 A. 16 modules per string.' } },
  { id: 'dy-b51100', brand: 'Dyness', model: 'B51100 5.12 kWh', chemistry: LFP, nominalV: 51.2, kwh: 5.12, ah: 100, maxDodPct: 90, maxChargeA: 75, maxDischargeA: 75, maxParallel: 40,
    cycles: '≥6000 at 90% DoD', weightKg: 44, bus: 'LV', source: { url: 'https://apac.dyness.com/Public/Uploads/uploadfile/files/20241022/DynessB51100datasheetEN.pdf', note: 'Recommended current 50 A; maximum continuous 75 A.' } },
  { id: 'dy-powerbox-pro', brand: 'Dyness', model: 'Powerbox Pro 10.24 kWh', chemistry: LFP, nominalV: 51.2, kwh: 10.24, ah: 200, maxDodPct: 90, maxChargeA: 100, maxDischargeA: 100, maxParallel: 5,
    cycles: '≥6000 at 90% DoD', weightKg: 103, bus: 'LV', source: { url: 'https://mea.dyness.com/Public/Uploads/uploadfile/files/20241023/DynessPowerboxProdatasheetEN.pdf', note: 'Usable 9.728 kWh. 100 A is the recommended current; no separate maximum given.' } },
  { id: 'byd-lvl-15', brand: 'BYD', model: 'Battery-Box Premium LVL 15.4', chemistry: LFP, nominalV: 51.2, kwh: 15.36, ah: null, maxDodPct: 100, maxChargeA: null, maxDischargeA: 250, maxParallel: 64,
    cycles: null, weightKg: 168, bus: 'LV', source: { url: 'https://bydbatterybox.com/uploads/downloads/230830_BYD_Battery-Box_Premium_LVL_(2021)_Datasheet_V2.2_EN-64ef0fcfdd07c.pdf', note: '15.36 kWh is the usable energy. Charge current not on the datasheet; 250 A continuous output.' } },
  { id: 'pytes-ebox-48100r', brand: 'Pytes', model: 'E-BOX 48100R 5.12 kWh', chemistry: LFP, nominalV: 51.2, kwh: 5.12, ah: 100, maxDodPct: 90, maxChargeA: null, maxDischargeA: null, maxParallel: 8,
    cycles: '≥6000 at 90% DoD', weightKg: 51, bus: 'LV', source: { url: 'https://cdn.shopify.com/s/files/1/0618/7067/0015/files/Pytes_48100R_Datasheet.pdf', note: 'Current ratings did not read clearly on this copy (50 A standard is likely). Weight 112.5 lb.' } },
  { id: 'soluna-10k-lv', brand: 'Soluna', model: '10K Pack LV 10 kWh', chemistry: LFP, nominalV: 51.2, kwh: 10, ah: 200, maxDodPct: 90, maxChargeA: 100, maxDischargeA: 200, maxParallel: 12,
    cycles: '≥6000', weightKg: 100, bus: 'LV', source: { url: 'https://soluna.co/wp-content/uploads/2024/12/10k-Pack-LV.pdf', note: 'Text says up to 12 in parallel; the table says 1 to 120. 12 used.' } },
  { id: 'lvtopsun-10kwh', brand: 'LVTOPSUN', model: 'Power Wall LVTS-10KWH200AH', chemistry: LFP, nominalV: 51.2, kwh: 10.24, ah: 200, maxDodPct: 80, maxChargeA: 100, maxDischargeA: 100, maxParallel: null,
    cycles: '6000 at 80% DoD', weightKg: 96, bus: 'LV', source: { url: 'https://r3solarcell.co.th/wp-content/uploads/2024/11/1_LVTS51.2v200ah.pdf', note: 'DoD not stated; cycles are rated at 80%, so 80% is the limit used. Parallel count not stated.' } }
];

const DEYE_LP1 = 'https://www.deyeinverter.com/deyeinverter/2023/06/27/datasheet_sun-(3-6)k-sg04lp1_230626_en.pdf';
const DEYE_LP3 = 'https://www.deyeinverter.com/deyeinverter/2023/12/11/datasheet_sun-5-12k-sg04lp3_231211_en.pdf';
const DEYE_8K = 'https://www.deyeinverter.com/deyeinverter/2026/09/15/BDatasheetSUN-76-8KK-SG01LP1-EU20260911en.pdf';
const SOLIS = 'https://solisinverters.com/uploads/file/Solis_datasheet_S6-EH1P%283-8%29K-L-PLUS_Global_V2%2C0_202406.pdf';
const DYNE = 'https://e-supply.co.za/wp-content/uploads/2024/09/DYNE-5.0_6.0_8.0L-1P-A1P-datasheet-A-min.pdf';
const MP2 = 'https://www.victronenergy.com/upload/documents/Datasheet-MultiPlus-II-inverter-charger-EN-.pdf';
const QUATTRO = 'https://www.victronenergy.com/upload/documents/Datasheet-Quattro-3kVA-15kVA-EN.pdf';

const lv = { batteryVmin: 40, batteryVmax: 60 };
const hy = (o: Omit<InverterModel, 'kind' | 'batteryVmin' | 'batteryVmax'>): InverterModel => ({ kind: 'hybrid', ...lv, ...o });
/** Victron inverter/chargers: no PV input; solar comes in through MPPT charge controllers on the battery. */
const vic = (id: string, model: string, kw: number, peak: number, chargeA: number, maxParallel: number | null, url: string, note: string): InverterModel => ({
  id, brand: 'Victron', model, kind: 'inverter-charger', phase: 'single', ratedKw: kw, surge: `${peak / 1000} kW peak`, batteryVmin: 38, batteryVmax: url === QUATTRO ? 60 : 66,
  maxChargeA: chargeA, maxDischargeA: null, maxPvKw: null, maxDcV: null, mpptMinV: null, mpptMaxV: null, mppts: 0, maxImpptA: null, iscMpptA: null,
  maxParallel, maxEffPct: null, source: { url, note: `Rated output is the continuous figure at 25 °C. Charge current is the AC charger's. ${note}` } });

export const KE_INVERTERS: InverterModel[] = [
  hy({ id: 'deye-3k6-sg04lp1', brand: 'Deye', model: 'SUN-3.6K-SG04LP1', phase: 'single', ratedKw: 3.6, surge: '2 × rated for 10 s', maxChargeA: 70, maxDischargeA: 70, maxPvKw: 4.68,
    maxDcV: 500, mpptMinV: 150, mpptMaxV: 425, mppts: 2, maxImpptA: null, iscMpptA: null, maxParallel: 16, maxEffPct: 97.6, incomplete: true,
    source: { url: DEYE_LP1, note: 'Per-model columns read out of order on this copy; current per MPPT not assigned' } }),
  hy({ id: 'deye-5k-sg04lp1', brand: 'Deye', model: 'SUN-5K-SG04LP1', phase: 'single', ratedKw: 5, surge: '2 × rated for 10 s', maxChargeA: 120, maxDischargeA: 120, maxPvKw: 6.5,
    maxDcV: 500, mpptMinV: 150, mpptMaxV: 425, mppts: 2, maxImpptA: null, iscMpptA: null, maxParallel: 16, maxEffPct: 97.6, incomplete: true,
    source: { url: DEYE_LP1, note: 'Per-model columns read out of order on this copy; current per MPPT not assigned' } }),
  hy({ id: 'deye-6k-sg04lp1', brand: 'Deye', model: 'SUN-6K-SG04LP1', phase: 'single', ratedKw: 6, surge: '2 × rated for 10 s', maxChargeA: 135, maxDischargeA: 135, maxPvKw: 7.8,
    maxDcV: 500, mpptMinV: 150, mpptMaxV: 425, mppts: 2, maxImpptA: null, iscMpptA: null, maxParallel: 16, maxEffPct: 97.6, incomplete: true,
    source: { url: DEYE_LP1, note: 'Per-model columns read out of order on this copy; current per MPPT not assigned' } }),
  hy({ id: 'deye-7k6-sg01lp1', brand: 'Deye', model: 'SUN-7.6K-SG01LP1', phase: 'single', ratedKw: 7.6, surge: '2 × rated for 10 s', maxChargeA: 190, maxDischargeA: 190, maxPvKw: 9.88,
    maxDcV: 500, mpptMinV: 150, mpptMaxV: 425, mppts: 2, maxImpptA: 22, iscMpptA: 28, maxParallel: 16, maxEffPct: 97.6, source: { url: DEYE_8K } }),
  hy({ id: 'deye-8k-sg01lp1', brand: 'Deye', model: 'SUN-8K-SG01LP1', phase: 'single', ratedKw: 8, surge: '2 × rated for 10 s', maxChargeA: 190, maxDischargeA: 190, maxPvKw: 10.4,
    maxDcV: 500, mpptMinV: 150, mpptMaxV: 425, mppts: 2, maxImpptA: 22, iscMpptA: 28, maxParallel: 16, maxEffPct: 97.6, source: { url: DEYE_8K } }),
  ...([[5, 120, 6.5], [6, 150, 7.8], [8, 190, 10.4], [10, 210, 13], [12, 240, 15.6]] as const).map(([kw, a, pv]) => hy({
    id: `deye-${kw}k-sg04lp3`, brand: 'Deye', model: `SUN-${kw}K-SG04LP3`, phase: 'three', ratedKw: kw, surge: '2 × rated for 10 s', maxChargeA: a, maxDischargeA: a, maxPvKw: pv,
    maxDcV: 800, mpptMinV: 200, mpptMaxV: 650, mppts: 2, maxImpptA: null, iscMpptA: null, maxParallel: 10, maxEffPct: 97.6, incomplete: true,
    source: { url: DEYE_LP3, note: 'Charge currents 120/150/190/210/240 A read in model order; current per MPPT not assigned on this copy' } })),
  ...([[3, 70, 4.8], [3.6, 80, 5.76], [4.6, 105, 7.36], [5, 112, 8], [6, 135, 9.6], [8, 190, 12.8]] as const).map(([kw, a, pv]) => hy({
    id: `solis-eh1p${kw}k-l-plus`, brand: 'Solis', model: `S6-EH1P${kw}K-L-PLUS`, phase: 'single', ratedKw: kw, surge: null, maxChargeA: a, maxDischargeA: a, maxPvKw: pv,
    maxDcV: 500, mpptMinV: 90, mpptMaxV: 435, mppts: 2, maxImpptA: 16, iscMpptA: 20, maxParallel: null, maxEffPct: 96.2, source: { url: SOLIS } })),
  ...([[5, 135, 8, 7], [6, 135, 9.6, 6], [8, 190, 12.8, 6]] as const).map(([kw, a, pv, par]) => hy({
    id: `dyness-dyne-${kw}l-1p`, brand: 'Dyness', model: `DYNE-${kw}.0L-1P`, phase: 'single', ratedKw: kw, surge: null, maxChargeA: a, maxDischargeA: a, maxPvKw: pv,
    maxDcV: 600, mpptMinV: 90, mpptMaxV: 520, mppts: 2, maxImpptA: null, iscMpptA: null, maxParallel: par, maxEffPct: 97.5, incomplete: true,
    source: { url: DYNE, note: 'Rated power and PV power read by model order; current per MPPT not assigned. Parallel from "36 kW (5/6 kW), 48 kW (8 kW)"' } })),
  vic('vic-mp2-48-3000', 'MultiPlus-II 48/3000/35-32', 2.4, 5500, 35, 6, MP2, 'Up to 6 in parallel; three units for three phase.'),
  vic('vic-mp2-48-5000', 'MultiPlus-II 48/5000/70-50', 4, 9000, 70, 6, MP2, 'Up to 6 in parallel; three units for three phase.'),
  vic('vic-mp2-48-8000', 'MultiPlus-II 48/8000/110-100', 6.4, 15000, 110, null, MP2, 'Parallel only with an external AC transfer switch.'),
  vic('vic-mp2-48-10000', 'MultiPlus-II 48/10000/140-100', 8, 18000, 140, null, MP2, 'Parallel only with an external AC transfer switch.'),
  vic('vic-mp2-48-15000', 'MultiPlus-II 48/15000/200-100', 12, 27000, 200, null, MP2, 'Parallel only with an external AC transfer switch.'),
  vic('vic-quattro-48-5000', 'Quattro 48/5000', 4, 10000, 70, null, QUATTRO, 'Three units for three phase; up to 4 sets of three 15 kVA units in parallel.'),
  vic('vic-quattro-48-8000', 'Quattro 48/8000', 6.4, 16000, 110, null, QUATTRO, 'Three units for three phase.'),
  vic('vic-quattro-48-10000', 'Quattro 48/10000', 8, 20000, 140, null, QUATTRO, 'Three units for three phase.'),
  vic('vic-quattro-48-15000', 'Quattro 48/15000', 12, 25000, 200, null, QUATTRO, 'Three units for three phase; up to 4 sets of three in parallel.')
];

const MPPT_A = 'https://victronenergy.com/media/pg/Manual_SmartSolar_MPPT_150-60_up_to_250-70/en/technical-specifications.html';
const MPPT_B = 'https://www.victronenergy.com/media/pg/Manual_SmartSolar_MPPT_150-70_up_to_250-100_VE.Can/en/technical-specifications.html';
const MPPT_RS = 'https://www.victronenergy.com/media/pg/SmartSolar_MPPT_RS/en/technical-specifications.html';
const vmppt = (v: 150 | 250, a: number, w: number, isc: number | null, url: string): ChargeControllerModel => ({
  id: `vic-smartsolar-${v}-${a}`, brand: 'Victron', model: `SmartSolar MPPT ${v}/${a}`, maxPvV: v, mpptMaxV: v - 5, mpptMinAboveBatteryV: 5, trackers: 1,
  maxImpptA: null, iscA: isc, chargeA: a, pvW48: w, pvLimitHard: false,
  source: { url, note: `PV must be 5 V above the battery to start. ${v} V is the absolute maximum on the coldest morning; ${v - 5} V start-up and operating maximum. Nominal PV power ${w} W at 48 V (more panels are allowed; the controller limits its output).` } });
export const CHARGE_CONTROLLERS: ChargeControllerModel[] = [
  vmppt(150, 60, 3440, 50, MPPT_A), vmppt(150, 70, 4000, 50, MPPT_A), vmppt(150, 100, 5800, null, MPPT_B),
  vmppt(250, 60, 3440, 60, MPPT_A), vmppt(250, 70, 4000, 70, MPPT_A), vmppt(250, 85, 4900, 70, MPPT_B), vmppt(250, 100, 5800, null, MPPT_B),
  { id: 'vic-smartsolar-rs-450-100', brand: 'Victron', model: 'SmartSolar MPPT RS 450/100', maxPvV: 450, mpptMaxV: 450, mpptMinAboveBatteryV: null, mpptMinV: 65, trackers: 2,
    maxImpptA: 16, iscA: 20, pvWPerTracker: 4000, chargeA: 100, pvW48: 5760, pvLimitHard: true, source: { url: MPPT_RS, note: '2 trackers, 4000 W each, 5760 W in total; MPPT 65–450 V.' } },
  { id: 'vic-smartsolar-rs-450-200', brand: 'Victron', model: 'SmartSolar MPPT RS 450/200', maxPvV: 450, mpptMaxV: 450, mpptMinAboveBatteryV: null, mpptMinV: 65, trackers: 4,
    maxImpptA: 16, iscA: 20, pvWPerTracker: 4000, chargeA: 200, pvW48: 11520, pvLimitHard: true, source: { url: MPPT_RS, note: '4 trackers, 4000 W each, 11520 W in total; MPPT 65–450 V.' } }
];
