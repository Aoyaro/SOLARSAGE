import { KE_BATTERIES, KE_INVERTERS } from './equipment-ke';
import { GT_INVERTERS } from './equipment-gt';
import { HV_BATTERIES, HV_INVERTERS } from './equipment-hv';
export { CHARGE_CONTROLLERS } from './equipment-ke';
/**
 * Equipment library: batteries and inverters with their datasheet values (Amos, 13 Dec 2026:
 * "the user selects a battery ... the software automatically displays its parameter specifications
 * and uses that information for sizing"). Every catalogue value is copied from the maker's datasheet
 * named in `source`. A value the datasheet does not give is null and shown as "not on datasheet";
 * the app never fills it with a guess.
 */

export interface Source { url: string; note?: string }

export interface BatteryModel {
  id: string; brand: string; model: string; chemistry: string;
  /** nominal voltage, V */
  nominalV: number;
  /** energy per unit, kWh */
  kwh: number;
  ah: number | null;
  /** largest depth of discharge the maker allows in daily use, % */
  maxDodPct: number;
  /** continuous charge / discharge current per unit, A */
  maxChargeA: number | null; maxDischargeA: number | null;
  /** most units the maker allows in parallel; null = not on datasheet */
  maxParallel: number | null;
  cycles: string | null; weightKg: number | null;
  /** low-voltage (48 V class) or high-voltage stack */
  bus: 'LV' | 'HV';
  sku?: string; source: Source; custom?: boolean; attachmentId?: string | null;
}

export interface InverterModel {
  id: string; brand: string; model: string;
  /** 'inverter-charger' (Victron MultiPlus/Quattro): no PV input, solar comes through MPPT charge controllers */
  kind: 'hybrid' | 'off-grid' | 'inverter-charger' | 'grid-tie';
  phase: 'single' | 'three';
  /** continuous rated AC output, kW */
  ratedKw: number;
  surge: string | null;
  /** battery voltage window, V */
  batteryVmin: number; batteryVmax: number;
  maxChargeA: number | null; maxDischargeA: number | null;
  /** most PV the inverter accepts, kWp */
  maxPvKw: number | null;
  maxDcV: number | null; mpptMinV: number | null; mpptMaxV: number | null;
  mppts: number | null; maxImpptA: number | null; iscMpptA: number | null;
  /** PV power limit per MPPT, kW, where the datasheet gives one */
  maxPvKwPerMppt?: number | null;
  maxParallel: number | null;
  maxEffPct: number | null;
  sku?: string; source: Source; custom?: boolean; attachmentId?: string | null;
  /** datasheet values still missing: shown as a warning */
  incomplete?: boolean;
}

const SS_8 = 'https://cdn.shopify.com/s/files/1/0710/2519/7366/files/Sunsynk-5kw-8kw-Data-Sheet.pdf';

export const BATTERIES: BatteryModel[] = [
  { id: 'lv-blf-b51100', brand: 'Livoltek', model: 'BLF-B51100 5.12 kWh', chemistry: 'LiFePO4', nominalV: 51.2, kwh: 5.12, ah: 100, maxDodPct: 90,
    maxChargeA: 100, maxDischargeA: 100, maxParallel: 5, cycles: '6000 at 90% DoD', weightKg: 42.6, bus: 'LV', sku: 'BLF-B51100R29001',
    source: { url: 'https://cdn.enfsolar.com/z/pp/2026/3/wh2w48vwjk5ucg/1.pdf', note: 'Usable energy 5.12 kWh listed; 90% DoD used as the daily limit, as on the cycle-life line.' } },
  { id: 'lv-homcellar-16', brand: 'Livoltek', model: 'HomCellar 16 kWh', chemistry: 'LiFePO4', nominalV: 51.2, kwh: 16, ah: 314, maxDodPct: 90,
    maxChargeA: 160, maxDischargeA: 200, maxParallel: 16, cycles: '6000 at 90% DoD', weightKg: 115, bus: 'LV',
    source: { url: 'https://cdn.enfsolar.com/z/pp/2026/3/5yimg0m19xvgq5k2/1.pdf' } },
  { id: 'fw-lite-home-15-12', brand: 'Freedom Won', model: 'LiTE Home 15/12 (52V B)', chemistry: 'LiFePO4', nominalV: 51.2, kwh: 15, ah: null, maxDodPct: 90,
    maxChargeA: 300, maxDischargeA: 300, maxParallel: null, cycles: '>6000 at 80% DoD', weightKg: 134, bus: 'LV', sku: '10-FRE-0110',
    source: { url: 'https://portal.segensolar.co.za/reseller/docs/FW-LiTE-2-Home-15_12-52V-B.pdf', note: 'Maker recommends 80% DoD average daily; 90% is the normal-operation maximum.' } },
  { id: 'fw-lite-home-20-16', brand: 'Freedom Won', model: 'LiTE Home 20/16 (52V B)', chemistry: 'LiFePO4', nominalV: 52, kwh: 20, ah: null, maxDodPct: 90,
    maxChargeA: 400, maxDischargeA: 400, maxParallel: null, cycles: '>5500 at 80% DoD', weightKg: 179, bus: 'LV', sku: '10-FRE-0111',
    source: { url: 'https://cdn.shopify.com/s/files/1/1776/7837/files/Spec-Sheet-LiTE-Home-52V-B-20_16.pdf' } },
  { id: 'fw-lite-home-30-24', brand: 'Freedom Won', model: 'LiTE Home 30/24 (52V)', chemistry: 'LiFePO4', nominalV: 52, kwh: 30, ah: null, maxDodPct: 90,
    maxChargeA: 600, maxDischargeA: 600, maxParallel: null, cycles: '>5500 at 80% DoD', weightKg: 254, bus: 'LV', sku: '10-FRE-0112',
    source: { url: 'https://cdn.shopify.com/s/files/1/1776/7837/files/Spec-Sheet-LiTE-Home-52V-30_24.pdf' } },
  ...KE_BATTERIES,
  ...HV_BATTERIES
];

export const INVERTERS: InverterModel[] = [
  { id: 'ss-5k-sg04lp1-sm2', brand: 'Sunsynk', model: 'Compact 5 kW (SYNK-5K-SG04LP1-SM2)', kind: 'hybrid', phase: 'single', ratedKw: 5, surge: '2 × rated for 10 s',
    batteryVmin: 40, batteryVmax: 60, maxChargeA: 120, maxDischargeA: 120, maxPvKw: 8, maxDcV: 500, mpptMinV: 150, mpptMaxV: 425, mppts: 2, maxImpptA: 18, iscMpptA: 27,
    maxParallel: null, maxEffPct: 97.6, sku: '10-SUNS-0107', source: { url: 'https://sunsynk.freshdesk.com/support/solutions/articles/103000402646-single-phase-5kw-sg04lp1-sm2-compact-datasheet' } },
  { id: 'ss-5k5-sg01lp1', brand: 'Sunsynk', model: '5.5 kW (SUNSYNK-5.5K-SG01/03LP1)', kind: 'hybrid', phase: 'single', ratedKw: 5, surge: '2 × rated for 10 s',
    batteryVmin: 40, batteryVmax: 60, maxChargeA: 120, maxDischargeA: 120, maxPvKw: 6.5, maxDcV: 500, mpptMinV: 125, mpptMaxV: 425, mppts: 2, maxImpptA: 11, iscMpptA: null,
    maxParallel: 3, maxEffPct: 97.6, sku: '10-SUNS-0100', source: { url: SS_8, note: 'The datasheet table gives 5000 W rated output for the 5.5K model; 3 in parallel on single phase, 9 on three phase.' } },
  { id: 'ss-8k-sg01lp1', brand: 'Sunsynk', model: '8 kW (SUNSYNK-8K-SG01LP1)', kind: 'hybrid', phase: 'single', ratedKw: 8, surge: '2 × rated for 10 s',
    batteryVmin: 40, batteryVmax: 60, maxChargeA: 190, maxDischargeA: 190, maxPvKw: 10.4, maxDcV: 500, mpptMinV: 125, mpptMaxV: 425, mppts: 2, maxImpptA: 22, iscMpptA: 28,
    maxParallel: 3, maxEffPct: 97.6, sku: '10-SUNS-0101', source: { url: SS_8, note: 'Isc from the SS-1P-08K-H-LV sheet. 3 in parallel on single phase, 9 on three phase.' } },
  { id: 'ss-8k-sg05lp1-sm2', brand: 'Sunsynk', model: 'Compact 8 kW (SYNK-8K-SG05LP1-SM2)', kind: 'hybrid', phase: 'single', ratedKw: 8, surge: null,
    batteryVmin: 40, batteryVmax: 60, maxChargeA: null, maxDischargeA: null, maxPvKw: 12.8, maxDcV: 500, mpptMinV: 150, mpptMaxV: 425, mppts: 2, maxImpptA: 26, iscMpptA: 34,
    maxParallel: null, maxEffPct: 97.6, sku: '10-SUNS-0108', incomplete: true,
    source: { url: 'https://sunsynk.freshdesk.com/support/solutions/articles/103000402645-single-phase-7-7-6-8kw-sg05lp1-sm2-compact-datasheet', note: 'Battery current is blank for the 8K column on the datasheet.' } },
  { id: 'ss-12k-sg02lp1', brand: 'Sunsynk', model: '12 kW (SUNSYNK-12K-SG02LP1)', kind: 'hybrid', phase: 'single', ratedKw: 12, surge: null,
    batteryVmin: 40, batteryVmax: 60, maxChargeA: 250, maxDischargeA: 250, maxPvKw: 18, maxDcV: 500, mpptMinV: 150, mpptMaxV: 425, mppts: 3, maxImpptA: 32, iscMpptA: 60,
    maxParallel: null, maxEffPct: 97.6, sku: '10-SUNS-0103', source: { url: 'https://sunsynk.freshdesk.com/support/solutions/articles/103000402647-single-phase-10-12kw-sg02lp1-datahsheet' } },
  { id: 'ss-16k-sg01lp1', brand: 'Sunsynk', model: '16 kW (SYNK-16K-SG01LP1)', kind: 'hybrid', phase: 'single', ratedKw: 16, surge: '2 × rated for 10 s',
    batteryVmin: 40, batteryVmax: 60, maxChargeA: 290, maxDischargeA: 290, maxPvKw: 20.8, maxDcV: 500, mpptMinV: 150, mpptMaxV: 425, mppts: 3, maxImpptA: 26, iscMpptA: 44,
    maxParallel: null, maxEffPct: 97.6, sku: '10-SUNS-0102', source: { url: 'https://sunsynk.freshdesk.com/support/solutions/articles/103000402648-single-phase-16kw-sg01lp1-datasheet' } },
  { id: 'ss-lynks-3k6', brand: 'Sunsynk', model: 'Lynks 3.6 kW IP41', kind: 'hybrid', phase: 'single', ratedKw: 3.6, surge: '7.2 kVA peak',
    batteryVmin: 40, batteryVmax: 60, maxChargeA: 60, maxDischargeA: 80, maxPvKw: 5, maxDcV: 500, mpptMinV: 120, mpptMaxV: 450, mppts: 1, maxImpptA: 15, iscMpptA: null,
    maxParallel: null, maxEffPct: 97.6, sku: '10-SUNS-0104', source: { url: 'https://sunsynk.freshdesk.com/support/solutions/articles/103000402652-single-phase-3-6-6-8kw-lynks-ip41-datasheet' } },
  { id: 'ss-lynks-6k', brand: 'Sunsynk', model: 'Lynks 6 kW IP41', kind: 'hybrid', phase: 'single', ratedKw: 6, surge: '12 kVA peak',
    batteryVmin: 40, batteryVmax: 60, maxChargeA: 120, maxDischargeA: 130, maxPvKw: 8, maxDcV: 500, mpptMinV: 120, mpptMaxV: 450, mppts: 2, maxImpptA: 15, iscMpptA: null,
    maxParallel: null, maxEffPct: 97.6, sku: '10-SUNS-0105', source: { url: 'https://sunsynk.freshdesk.com/support/solutions/articles/103000402652-single-phase-3-6-6-8kw-lynks-ip41-datasheet' } },
  { id: 'ss-lynks-8k', brand: 'Sunsynk', model: 'Lynks 8 kW IP41', kind: 'hybrid', phase: 'single', ratedKw: 8, surge: '16 kVA peak',
    batteryVmin: 40, batteryVmax: 60, maxChargeA: 150, maxDischargeA: 180, maxPvKw: 10, maxDcV: 500, mpptMinV: 120, mpptMaxV: 450, mppts: 2, maxImpptA: 23, iscMpptA: null,
    maxParallel: null, maxEffPct: 97.6, sku: '10-SUNS-0106', source: { url: 'https://sunsynk.freshdesk.com/support/solutions/articles/103000402652-single-phase-3-6-6-8kw-lynks-ip41-datasheet' } },
  { id: 'ss-12k-sg04lp3', brand: 'Sunsynk', model: '12 kW three phase (SUNSYNK-12K-SG04LP3)', kind: 'hybrid', phase: 'three', ratedKw: 12, surge: '24 kW for 10 s',
    batteryVmin: 40, batteryVmax: 60, maxChargeA: 240, maxDischargeA: 240, maxPvKw: 15.6, maxDcV: 800, mpptMinV: 200, mpptMaxV: 650, mppts: 2, maxImpptA: 26, iscMpptA: 34,
    maxParallel: null, maxEffPct: null, sku: '10-SUNS-0200', source: { url: 'https://cdn.shopify.com/s/files/1/0521/6006/9799/files/sunsynk_12kw_datasheet.pdf', note: 'MPPT currents are 26 A + 13 A; the larger input is shown.' } },
  { id: 'lv-hyper-5000', brand: 'Livoltek', model: 'Hyper 5000', kind: 'hybrid', phase: 'single', ratedKw: 5, surge: '1.1 × rated for 60 s, 1.5 × for 1 s',
    batteryVmin: 40, batteryVmax: 60, maxChargeA: 100, maxDischargeA: 100, maxPvKw: 7.5, maxDcV: 600, mpptMinV: 125, mpptMaxV: 550, mppts: 2, maxImpptA: 14, iscMpptA: 17.5,
    maxParallel: null, maxEffPct: null, sku: 'HYPER-5000R31003', source: { url: 'https://www.solartradesales.co.uk/Cache/Downloads/Hybrid-InverterSingle-Phase.pdf' } },
  { id: 'lv-hp1-12k', brand: 'Livoltek', model: 'HP1-12K', kind: 'hybrid', phase: 'single', ratedKw: 12, surge: null,
    batteryVmin: 40, batteryVmax: 60, maxChargeA: null, maxDischargeA: null, maxPvKw: null, maxDcV: null, mpptMinV: null, mpptMaxV: null, mppts: null, maxImpptA: null, iscMpptA: null,
    maxParallel: 3, maxEffPct: null, sku: 'HP1-12KS2R11007', incomplete: true,
    source: { url: '', note: 'Datasheet not found yet. Rating and 3-unit parallel from the Livoltek pricelist (Sept 2026). Please send the datasheet.' } },
  { id: 'lv-hp3-15kt2', brand: 'Livoltek', model: 'HP3-15KT2 (high-voltage battery)', kind: 'hybrid', phase: 'three', ratedKw: 15, surge: null,
    batteryVmin: 100, batteryVmax: 700, maxChargeA: 50, maxDischargeA: 50, maxPvKw: 30, maxDcV: 1000, mpptMinV: 150, mpptMaxV: 950, mppts: null, maxImpptA: null, iscMpptA: null,
    maxParallel: null, maxEffPct: null, sku: 'HP3-15KT2R12002', incomplete: true,
    source: { url: 'https://storage.mtender.gov.md/get/12f4fdc7-39b4-453c-94dd-048de522fa02-1787097554549', note: 'MPPT count and currents are not clearly given per model on this sheet.' } },
  { id: 'lv-hp3-30kt2', brand: 'Livoltek', model: 'HP3-30KT2 (high-voltage battery)', kind: 'hybrid', phase: 'three', ratedKw: 30, surge: null,
    batteryVmin: 100, batteryVmax: 700, maxChargeA: 50, maxDischargeA: 50, maxPvKw: 60, maxDcV: 1000, mpptMinV: 150, mpptMaxV: 950, mppts: null, maxImpptA: null, iscMpptA: null,
    maxParallel: null, maxEffPct: null, sku: 'HP3-30KT2R13001', incomplete: true,
    source: { url: 'https://storage.mtender.gov.md/get/12f4fdc7-39b4-453c-94dd-048de522fa02-1787097554549', note: 'MPPT count and currents are not clearly given per model on this sheet.' } },
  { id: 'lv-offgrid-3k', brand: 'Livoltek', model: 'Off-grid 3 kW 24 V low frequency', kind: 'off-grid', phase: 'single', ratedKw: 3, surge: null,
    batteryVmin: 20, batteryVmax: 30, maxChargeA: null, maxDischargeA: null, maxPvKw: null, maxDcV: null, mpptMinV: null, mpptMaxV: null, mppts: null, maxImpptA: null, iscMpptA: null,
    maxParallel: null, maxEffPct: null, sku: '6001013150', incomplete: true,
    source: { url: '', note: 'OFF-GRID, not hybrid. Datasheet not found yet; 24 V from the Livoltek pricelist. Please send the datasheet.' } },
  { id: 'lv-offgrid-6k2', brand: 'Livoltek', model: 'Off-grid 6.2 kW 48 V high frequency', kind: 'off-grid', phase: 'single', ratedKw: 6.2, surge: null,
    batteryVmin: 40, batteryVmax: 60, maxChargeA: null, maxDischargeA: null, maxPvKw: null, maxDcV: null, mpptMinV: null, mpptMaxV: null, mppts: null, maxImpptA: null, iscMpptA: null,
    maxParallel: null, maxEffPct: null, sku: '6001014740', incomplete: true,
    source: { url: '', note: 'OFF-GRID, not hybrid. Datasheet not found yet; 48 V from the Livoltek pricelist. Please send the datasheet.' } },
  ...KE_INVERTERS,
  ...HV_INVERTERS,
  ...GT_INVERTERS
];

/** Battery voltage fits the inverter's battery window. */
export function voltageMatch(bat: Pick<BatteryModel, 'nominalV'>, inv: Pick<InverterModel, 'batteryVmin' | 'batteryVmax'>) {
  return bat.nominalV >= inv.batteryVmin && bat.nominalV <= inv.batteryVmax;
}

/** Charging power the inverter(s) can put into the bank, kW (charge current × battery voltage). null if not on datasheet. */
export function inverterChargeKw(inv: Pick<InverterModel, 'maxChargeA'>, count: number, batteryV: number) {
  return inv.maxChargeA == null ? null : (inv.maxChargeA * batteryV * count) / 1000;
}

/**
 * Most energy the inverter can put into the bank on the design day: each surplus hour gives
 * min(surplus × efficiency, inverter charge kW). Bank size does not raise it.
 */
export function dailyChargeableKwh(surplus: number[], effPct: number, chargeKw: number | null) {
  const eff = effPct / 100;
  return surplus.reduce((a, s) => a + Math.min(s * eff, chargeKw ?? Infinity), 0);
}

/**
 * Most units the inverter can refill each day: the energy it can put back covers each unit's swing
 * from the DoD floor to full. Units above this are never fully charged. (Amos, 13 Dec 2026: "the
 * maximum number of batteries should be dependent on the inverter size"; flagged, not blocked.)
 */
export function maxUnitsChargeable(chargeableKwh: number, unitKwh: number, dodPct: number) {
  const swing = unitKwh * dodPct / 100;
  return swing > 0 ? Math.floor(chargeableKwh / swing + 1e-9) : 0;
}

/** Fewest inverters of a model that cover the continuous rating; null if parallel limit is too low. */
export function invertersNeeded(continuousKw: number, inv: Pick<InverterModel, 'ratedKw' | 'maxParallel'>) {
  const n = Math.max(1, Math.ceil(continuousKw / inv.ratedKw - 1e-9));
  return { count: n, withinParallel: inv.maxParallel == null || n <= inv.maxParallel };
}

/** Pick the inverter that covers the continuous rating with the fewest units, then the smallest total kW. */
export function recommendInverter(continuousKw: number, list: InverterModel[], phase: string, batteryV: number | null) {
  const ok = list.filter(m => (phase === 'any' || m.phase === phase) && (batteryV == null || voltageMatch({ nominalV: batteryV }, m)));
  const scored = ok.map(m => ({ m, ...invertersNeeded(continuousKw, m) })).filter(x => x.withinParallel);
  const chg = (m: InverterModel) => (m.kind === 'inverter-charger' ? 1 : 0);
  scored.sort((a, b) => a.count - b.count || chg(a.m) - chg(b.m) || a.count * a.m.ratedKw - b.count * b.m.ratedKw || (a.m.incomplete ? 1 : 0) - (b.m.incomplete ? 1 : 0));
  return scored[0] ?? null;
}

/** MPPT solar charge controller (DC-coupled to the battery), used with inverter/chargers such as Victron. */
export interface ChargeControllerModel {
  id: string; brand: string; model: string;
  /** absolute maximum PV open-circuit voltage, V */
  maxPvV: number;
  /** highest working PV voltage, V */
  mpptMaxV: number;
  /** lowest working PV voltage: a fixed value, or this many volts above the battery */
  mpptMinV?: number; mpptMinAboveBatteryV: number | null;
  trackers: number; maxImpptA: number | null; iscA: number | null;
  /** PV power limit per tracker, W */
  pvWPerTracker?: number;
  /** battery charge current, A */
  chargeA: number;
  /** PV power per controller at a 48 V battery, W */
  pvW48: number;
  /** true: the PV power is a hard limit; false: a nominal figure the array may exceed (the controller limits its output) */
  pvLimitHard: boolean;
  source: Source; custom?: boolean;
}

/** The controllers seen as one PV input, so the string checks treat them like an inverter's MPPTs. */
export function controllerAsPvInput(c: ChargeControllerModel, batteryV: number): InverterModel {
  return { id: c.id, brand: c.brand, model: c.model, kind: 'hybrid', phase: 'single', ratedKw: 0, surge: null, batteryVmin: 0, batteryVmax: 1000,
    maxChargeA: c.chargeA, maxDischargeA: null, maxPvKw: c.pvW48 / 1000, maxDcV: c.maxPvV,
    mpptMinV: c.mpptMinV ?? batteryV + (c.mpptMinAboveBatteryV ?? 0), mpptMaxV: c.mpptMaxV, mppts: c.trackers, maxImpptA: c.maxImpptA, iscMpptA: c.iscA, maxPvKwPerMppt: c.pvWPerTracker != null ? c.pvWPerTracker / 1000 : null,
    maxParallel: null, maxEffPct: null, source: c.source };
}
export function controllersNeeded(arrayKwp: number, c: ChargeControllerModel) {
  return Math.max(1, Math.ceil(arrayKwp * 1000 / c.pvW48 - 1e-9));
}
