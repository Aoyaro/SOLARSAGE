/**
 * High-voltage batteries and HV hybrid inverters (Amos, 19 Dec 2026: finish the library, HV batteries,
 * ATESS, Deye HV). An HV "unit" is a complete tower (modules in series); towers go in parallel.
 * Values from the linked datasheets; values the copy did not give cleanly are null and the model is
 * marked incomplete. Nothing is filled in by guess.
 */
import type { BatteryModel, InverterModel } from './equipment';

const LFP = 'LiFePO4';
const BYD_HVS = 'https://bydbatterybox.com/uploads/downloads/241212_Datasheet_Battery-Box HVS_V1.4_EN-675a34b4e7bfb.pdf';
const BYD_HVM = 'https://www.bydbatterybox.com/uploads/downloads/241212_Datasheet_Battery-Box HVM_V1.4_EN-675a34784afeb.pdf';
const PY_H2 = 'https://basic-solar.de/wp-content/uploads/2024/11/Force-H2.pdf';
const DY_TOWER = 'https://cdn.enfsolar.com/z/pp/2023/10/b0wx7ph20f5/Data-Sheet-Dyness-Battery-HV-3.55kW.pdf';
const DEYE_HP3 = 'https://www.deyeinverter.com/deyeinverter/2026/09/12/BDatasheetSUN-5-25K-SG01HP3-EU-AM220260911en.pdf';
const ATESS_HPS = 'https://cdn.shopify.com/s/files/1/1776/7837/files/Datasheet_Atess_HPS_30-150-CT.pdf';

export const HV_BATTERIES: BatteryModel[] = [
  ...([[2, 5.12, 204.8, 91, '160–240'], [3, 7.68, 307.2, 129, '240–360'], [4, 10.24, 409.6, 167, '320–480'], [5, 12.8, 512, 205, '400–600']] as const).map(([n, kwh, v, kg, range]) => ({
    id: `byd-hvs-${kwh}`, brand: 'BYD', model: `Battery-Box Premium HVS ${(Math.round(kwh * 10) / 10).toFixed(1)} (${n} modules)`,
    chemistry: LFP, nominalV: v, kwh, ah: null, maxDodPct: 100, maxChargeA: null, maxDischargeA: 25, maxParallel: 3, cycles: null, weightKg: kg, bus: 'HV' as const,
    source: { url: BYD_HVS, note: `${kwh} kWh usable (100% DoD). Operating ${range} V. 25 A max output, 50 A for 3 s; charge current not on the datasheet. Up to 3 towers (38.4 kWh maximum).` }
  })),
  ...([[3, 8.28, 153.6, '120–177'], [4, 11.04, 204.8, '160–236'], [5, 13.8, 256, '200–295'], [6, 16.56, 307.2, '240–354'], [7, 19.32, 358.4, '280–413'], [8, 22.08, 409.6, '320–472']] as const).map(([n, kwh, v, range]) => ({
    id: `byd-hvm-${n}`, brand: 'BYD', model: `Battery-Box Premium HVM ${(Math.round(kwh * 10) / 10).toFixed(1)} (${n} modules)`,
    chemistry: LFP, nominalV: v, kwh, ah: null, maxDodPct: 100, maxChargeA: null, maxDischargeA: 50, maxParallel: 3, cycles: null, weightKg: null, bus: 'HV' as const,
    source: { url: BYD_HVM, note: `${kwh} kWh usable (100% DoD). Operating ${range} V. 50 A max output, 75 A for 3 s; charge current not on the datasheet. Weight given as a range. Up to 3 towers (66.2 kWh maximum).` }
  })),
  ...([[2, 7.1, 192, 82], [3, 10.65, 288, 117.5], [4, 14.21, 384, 152], [5, 17.76, 480, 188.5]] as const).map(([n, kwh, v, kg]) => ({
    id: `py-force-h2-${n}`, brand: 'Pylontech', model: `Force H2 ${kwh} kWh (${n} modules)`,
    chemistry: LFP, nominalV: v, kwh, ah: null, maxDodPct: 95, maxChargeA: null, maxDischargeA: null, maxParallel: 6, cycles: '>8000 at 25 °C', weightKg: kg, bus: 'HV' as const,
    source: { url: PY_H2, note: 'FH9637M modules, 96 V, 3.55 kWh each. Charge and discharge currents did not read cleanly on this copy.' }
  })),
  ...([[2, 7.1, 192, 105], [3, 10.66, 288, 146], [4, 14.2, 384, 187], [5, 17.76, 480, 228], [6, 21.31, 576, 269]] as const).map(([n, kwh, v, kg]) => ({
    id: `dyness-tower-t${Math.round(kwh)}`, brand: 'Dyness', model: `Tower T${Math.round(kwh)} ${kwh} kWh (${n} modules)`,
    chemistry: LFP, nominalV: v, kwh, ah: 37, maxDodPct: 80, maxChargeA: null, maxDischargeA: null, maxParallel: null, cycles: '>6000', weightKg: kg, bus: 'HV' as const,
    source: { url: DY_TOWER, note: `HV9637 modules, 37 Ah, in series. Continuous charge and discharge ${(kwh * 0.6).toFixed(2)} kW (0.6C); current in amps not listed. Cycle life rated at 80% DoD; no other daily limit given.` }
  })),
];

const hv = (o: Omit<InverterModel, 'kind' | 'phase'>): InverterModel => ({ kind: 'hybrid', phase: 'three', ...o });

export const HV_INVERTERS: InverterModel[] = [
  ...[5, 6, 8, 10, 12, 15, 20, 25].map(kw => hv({
    id: `deye-${kw}k-sg01hp3`, brand: 'Deye', model: `SUN-${kw}K-SG01HP3-EU-AM2 (HV)`, ratedKw: kw, surge: '1.5 × rated for 10 s',
    batteryVmin: 160, batteryVmax: 700, maxChargeA: null, maxDischargeA: null, maxPvKw: null,
    maxDcV: 1000, mpptMinV: 150, mpptMaxV: 850, mppts: 2, maxImpptA: null, iscMpptA: null, maxParallel: 10, maxEffPct: 97.6, incomplete: true,
    source: { url: DEYE_HP3, note: 'HV battery 160–700 V. Battery current (30 or 50 A depending on the datasheet issue), PV power and currents per MPPT did not read cleanly per model.' }
  })),
  ...([[30, 100, 93, 45], [50, 150, 156, 75], [100, 300, 313, 150], [120, 350, 374, 180], [150, 450, 467, 225]] as const).map(([kw, ch, dis, pv]) => hv({
    id: `atess-hps${kw}`, brand: 'ATESS', model: `HPS${kw}`, ratedKw: kw, surge: '110% for 10 min, 120% for 1 min',
    batteryVmin: 352, batteryVmax: 600, maxChargeA: ch, maxDischargeA: dis, maxPvKw: pv,
    maxDcV: 1000, mpptMinV: 480, mpptMaxV: 800, mppts: null, maxImpptA: null, iscMpptA: null, maxParallel: 4, maxEffPct: null, incomplete: true,
    source: { url: ATESS_HPS, note: 'Three-phase with built-in transformer. MPPT count, PV current and efficiency not on this datasheet.' }
  })),
];
