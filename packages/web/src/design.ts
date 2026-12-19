import {
  hourlyMatch, projectLoad, scheduleToHourly, sizeBattery, unitsWithCRate, loadStats, sizeInverter, recommendInverter, invertersNeeded,
  inverterChargeKw, dailyChargeableKwh, maxUnitsChargeable, voltageMatch, CHARGE_CONTROLLERS, controllersNeeded, controllerAsPvInput,
  gridTieAcKw, gridTieResult, DEFAULT_DC_AC, type Project, type BatteryInputs
} from '@solarsage/engine';
import { allInverters, findBattery, findInverter, findController } from './equipmentStore';

/**
 * The design as it stands, shared by the battery and inverter steps so both show the same numbers.
 * Battery datasheet values replace the typed unit size and voltage; the selected inverter's charge
 * current limits charging (Amos, 12 and 13 Dec 2026).
 */
export function currentDesign(p: Project, day: { kw: number[] } | null) {
  let load: number[] | null = null;
  try { load = projectLoad(p, scheduleToHourly); } catch { load = null; }
  if (!load || !day) return null;
  const ref = p.generation?.inputPeakKwp ?? p.refKwp;
  const m = hourlyMatch(load, day.kw, ref, p.trialKwp);
  if (m.totals.load <= 0) return null;
  const peakKw = loadStats(load).peakKw;

  const battery = findBattery(p.batteryModelId);
  const unitKwh = battery?.kwh ?? p.batteryUnitKwh;
  const batteryV = battery?.nominalV ?? p.batterySystemVoltage;

  // inverter: chosen model, or the recommendation for the continuous rating
  const gridTie = p.systemType === 'grid-tie';
  const dcAc = p.gtDcAc ?? DEFAULT_DC_AC;
  const inv0 = sizeInverter(peakKw, p.inverterMarginPct);
  const inv = gridTie ? { ...inv0, continuousKw: gridTieAcKw(p.trialKwp, dcAc) } : inv0;
  const gt = gridTie ? gridTieResult(load, day.kw, ref, p.trialKwp) : null;
  const phase = p.inverterPhase === 'single' || p.inverterPhase === 'three' ? p.inverterPhase : 'any';
  const pool = allInverters().filter(x => (x.kind === 'grid-tie') === gridTie);
  const recInv = recommendInverter(inv.continuousKw, pool, phase, gridTie ? null : batteryV);
  const picked = findInverter(p.inverterModelId);
  const inverter = (picked && (picked.kind === 'grid-tie') === gridTie ? picked : null) ?? recInv?.m ?? null;
  const invNeeded = inverter ? invertersNeeded(inv.continuousKw, inverter) : null;
  const invCount = p.inverterCount != null && p.inverterCount > 0 ? p.inverterCount : invNeeded?.count ?? 1;
  // Victron-style inverter/chargers take solar through MPPT charge controllers: they set the charging power and the PV input
  const isCharger = inverter?.kind === 'inverter-charger';
  const ctrlRec = isCharger ? [...CHARGE_CONTROLLERS].map(c => ({ c, n: controllersNeeded(p.trialKwp, c) })).sort((a, b) => a.n - b.n || a.n * a.c.pvW48 - b.n * b.c.pvW48)[0] : null;
  const controller = isCharger ? findController(p.controllerModelId) ?? ctrlRec!.c : null;
  const ctrlNeeded = controller ? controllersNeeded(p.trialKwp, controller) : null;
  const ctrlCount = controller ? (p.controllerCount != null && p.controllerCount > 0 ? p.controllerCount : ctrlNeeded!) : 0;
  const chargeKw = controller ? (controller.chargeA * ctrlCount * batteryV) / 1000 : inverter ? inverterChargeKw(inverter, invCount, batteryV) : null;
  /** what the panels are strung into: the inverter's MPPTs, or the charge controllers */
  const pvInput = controller ? controllerAsPvInput(controller, batteryV) : inverter;
  const pvCount = controller ? ctrlCount : invCount;
  const pvLimitSoft = controller ? !controller.pvLimitHard : false;

  const cRate = battery && p.batteryCRateCheck && battery.maxChargeA != null ? (battery.maxChargeA * battery.nominalV / 1000) / battery.kwh : p.batteryCRate;
  const b: BatteryInputs = {
    unitKwh, systemVoltage: batteryV, dodPct: p.batteryDodPct, invEffPct: p.batteryInvEffPct,
    marginPct: p.batteryMarginPct, autonomyDays: p.batteryAutonomyDays, cRate, startSocPct: p.batteryStartSocPct, applyCRate: !!p.batteryCRateCheck,
    maxChargeKw: chargeKw ?? undefined
  };
  const s = sizeBattery(m.totals.deficit, b);
  const cr = p.batteryCRateCheck ? unitsWithCRate(m.deficit, m.surplus, peakKw, b) : null;
  const rec = cr ? cr.units : s.units;
  const units = gridTie ? 0 : p.batteryUnitsChosen != null && p.batteryUnitsChosen >= 0 ? p.batteryUnitsChosen : rec;

  const chargeable = chargeKw != null ? dailyChargeableKwh(m.surplus, p.batteryInvEffPct, chargeKw) : null;
  const maxUnits = chargeable != null ? maxUnitsChargeable(chargeable, unitKwh, p.batteryDodPct) : null;
  const storable = m.surplus.reduce((a, x) => a + x, 0) * p.batteryInvEffPct / 100;
  /** what stops more units being refilled: the inverter's charge rate, or the array's surplus */
  const limitedBy: 'inverter' | 'array' = chargeable != null && chargeable < storable - 1e-6 ? 'inverter' : 'array';
  const vOk = gridTie || !inverter ? true : voltageMatch({ nominalV: batteryV }, inverter);

  return { gridTie, dcAc, gt, isCharger, controller, ctrlRec, ctrlNeeded, ctrlCount, pvInput, pvCount, pvLimitSoft, load, m, ref, peakKw, battery, unitKwh, batteryV, b, s, cr, rec, units, inv, recInv, inverter, invNeeded, invCount, chargeKw, chargeable, maxUnits, vOk, cRate, storable, limitedBy };
}
export type Design = NonNullable<ReturnType<typeof currentDesign>>;
