/** Project data model (matches the Muse saved-project format) and import/export. */
import { ScheduleLine, Hourly } from './load';
import { Generation } from './match';
import { BATTERY_DEFAULTS } from './battery';

export interface LoggerDay {
  date: string; hourlyKwh: Hourly; hoursCovered?: number; totalKwh?: number;
  /** highest interval demand that day, kW (average over one logger interval) and its start time HH:MM */
  peakKw?: number; peakAt?: string;
}
export interface LoadSource {
  kind: string; // 'fluke-fel' | future: 'pel' | 'megger' | 'hit'
  fileName?: string; projectFileName?: string; instrument?: string; description?: string;
  startIso?: string; endIso?: string; timezoneName?: string; utcOffsetHours?: number;
  intervalSec?: number; sourceStream?: string;
  days: LoggerDay[] | unknown[]; daysLogged?: number; totalKwh?: number; avgKwhPerDay?: number;
  averageDay: Hourly; peakDayDate?: string; peakDayKwh?: number; peakKw?: number;
  selectedDay: string; // 'average' | 'peak' | ISO date
}

export interface Project {
  id?: number | string;
  name: string; siteName: string; lat: number; lon: number; tilt: number; bearing: number;
  mounting: 'roof' | 'ground' | string; lossPct: number; refKwp: number; trialKwp: number;
  designDay: 'worst' | 'annual'; designMonth: number | null;
  generation: Generation | null;
  loadMode: 'hourly' | 'schedule' | 'logger'; hourlyLoad: Hourly; schedule: ScheduleLine[]; loadSource: LoadSource | null;
  batteryUnitKwh: number; batterySystemVoltage: number; batteryDodPct: number; batteryInvEffPct: number; batteryMarginPct: number;
  batteryAutonomyDays: number; batteryCRate: number; batteryStartSocPct: number; overnightCheckEnabled: boolean;
  /** units the engineer chose to install; null = the recommended number */
  batteryUnitsChosen?: number | null;
  /** optional C-rate checks: limits charging and checks discharge against peaks (off unless switched on) */
  batteryCRateCheck?: boolean;
  /** equipment library picks (Amos, 13 Dec 2026); null = generic values typed in the settings */
  batteryModelId?: string | null; inverterModelId?: string | null;
  /** inverters in parallel; null = the recommended number */
  inverterCount?: number | null;
  /** MPPT charge controllers for inverter/chargers (Victron); null = recommended */
  controllerModelId?: string | null; controllerCount?: number | null;
  /** step 8: your unit prices by line key, and lines you added */
  boqPrices?: Record<string, number>; boqExtras?: { id: string; item: string; qty: number; unitPrice: number; vat: 'exempt' | 'inclusive' | 'plus16' }[];
  /** step 7 (13 Dec 2026): panel pick, string layout (null = not chosen yet), design temperatures in °C */
  panelId?: string | null; stringSeries?: number | null; stringCount?: number | null; tColdC?: number; tCellHotC?: number;
  inverterMarginPct: number; inverterPhase: 'single' | 'three' | string; inverterPvRatio: number; inverterSurgeKw: number | null; inverterUnitKw: number | null;
  moduleManufacturer: string; moduleWatts: number | null;
  boqInverterId: string | null; boqInverterQty: number | null; boqBatteryId: string | null; boqBatteryQty: number | null;
  boqMountingType: string | null; boqControlBoxes: number;
  updatedAt: string;
  /** Proposal: the client and the quotation details. */
  client?: { name?: string; contact?: string; phone?: string; email?: string; address?: string };
  quote?: { number?: string; date?: string; validDays?: number; scope?: string; paymentTerms?: string; warranty?: string; notes?: string; leadTime?: string; hideSavings?: boolean };
  /** System type: hybrid/off-grid (battery) or grid-tie (no battery). Missing means hybrid. */
  systemType?: 'hybrid' | 'grid-tie';
  /** Grid-tie: DC/AC ratio for the inverter, export rule and the spill limit for the recommended array. */
  gtDcAc?: number; gtExport?: 'zero' | 'net'; gtSpillPct?: number;
  /** Implementation: tasks, materials and commissioning. */
  impl?: import('./implementation').Implementation;
  /** Workflow stage, set by the server (company projects only). */
  stage?: string;
  /** Itemised system losses (%), combined into lossPct. Missing means lossPct is typed directly. */
  lossItems?: import('./losses').LossItems | null;
  /** Near obstacles (trees, buildings) merged with the terrain horizon for PVGIS. */
  obstacles?: import('./losses').Obstacle[];
  /** Financial inputs (tariff, diesel, escalation...). Missing fields use defaultFinance(). */
  fin?: Partial<import('./finance').FinanceInputs>;
  /** Site survey answers (Ecobora school kitchen form). */
  survey?: import('./survey').KitchenSurvey | null;
  /** PVGIS annual loss totals for the loss breakdown. */
  lossReport?: import('./losses').LossReport | null;
}

/** Kenya defaults for a new project: tilt 12°, north-facing, 14% loss, 80% starting charge. */
export function newProject(name = 'New project'): Project {
  const b = BATTERY_DEFAULTS;
  return {
    name, siteName: '', lat: -1.2921, lon: 36.8219, tilt: 12, bearing: 0, mounting: 'roof', lossPct: 14, refKwp: 10, trialKwp: 10,
    designDay: 'worst', designMonth: null, generation: null,
    loadMode: 'schedule', hourlyLoad: new Array(24).fill(0), schedule: [], loadSource: null,
    batteryUnitKwh: b.unitKwh, batterySystemVoltage: b.systemVoltage, batteryDodPct: b.dodPct, batteryInvEffPct: b.invEffPct, batteryMarginPct: b.marginPct,
    batteryAutonomyDays: b.autonomyDays, batteryCRate: b.cRate, batteryStartSocPct: b.startSocPct, overnightCheckEnabled: true,
    inverterMarginPct: 20, inverterPhase: 'three', inverterPvRatio: 1.3, inverterSurgeKw: null, inverterUnitKw: null,
    moduleManufacturer: 'jinko', moduleWatts: 620,
    boqInverterId: null, boqInverterQty: null, boqBatteryId: null, boqBatteryQty: null, boqMountingType: null, boqControlBoxes: 0,
    updatedAt: new Date().toISOString()
  };
}

export const NAIROBI_OFFSET_HOURS = 3;

/**
 * Re-express logger data in Nairobi time (GMT+3, Amos 12 Dec 2026). Muse decoded the HEAD OFFICE
 * Fluke file at UTC+1, so every hour sits 2 h early. Per-day series are shifted along the whole
 * logged timeline (hours before logging started become 0); the average day is rotated, which is
 * exact for an average over whole days. The original offset is kept so the change is visible.
 */
export function loggerToNairobi(src: LoadSource): LoadSource {
  const from = src.utcOffsetHours;
  if (from == null || from === NAIROBI_OFFSET_HOURS) return src;
  const k = NAIROBI_OFFSET_HOURS - from;
  const rot = (a: Hourly) => a.map((_, h) => a[(((h - k) % 24) + 24) % 24]);
  const days = (src.days as LoggerDay[]).filter(d => d && Array.isArray(d.hourlyKwh));
  const flat = days.flatMap(d => d.hourlyKwh);
  // which hours of the timeline were logged: a partial first day is covered at its end, any other partial day at its start
  const covered = days.flatMap((d, i) => {
    const c = d.hoursCovered ?? 24;
    return d.hourlyKwh.map((_, h) => (c >= 24 ? true : i === 0 ? h >= 24 - c : h < c));
  });
  const shifted = days.map((d, i) => {
    const hourlyKwh = d.hourlyKwh.map((_, h) => flat[i * 24 + h - k] ?? 0);
    const hoursCovered = d.hourlyKwh.filter((_, h) => covered[i * 24 + h - k] ?? false).length;
    return { ...d, hourlyKwh, hoursCovered, totalKwh: hourlyKwh.reduce((a, b) => a + b, 0) };
  });
  const move = (iso?: string) => {
    const m = iso?.match(/^(\d{4})-(\d{2})-(\d{2})[ T](\d{2}):(\d{2})/);
    if (!m) return iso;
    const t = new Date(Date.UTC(+m[1], +m[2] - 1, +m[3], +m[4] + k, +m[5]));
    const p2 = (n: number) => String(n).padStart(2, '0');
    return `${t.getUTCFullYear()}-${p2(t.getUTCMonth() + 1)}-${p2(t.getUTCDate())} ${p2(t.getUTCHours())}:${p2(t.getUTCMinutes())}`;
  };
  const peak = shifted.reduce((b, d) => (d.totalKwh! > b.totalKwh! ? d : b), shifted[0]);
  return {
    ...src, utcOffsetHours: NAIROBI_OFFSET_HOURS, averageDay: rot(src.averageDay), days: shifted, startIso: move(src.startIso), endIso: move(src.endIso), timezoneName: 'Africa/Nairobi',
    peakDayDate: peak?.date ?? src.peakDayDate, peakDayKwh: peak?.totalKwh ?? src.peakDayKwh,
    ...({ originalUtcOffsetHours: from } as object)
  };
}

/**
 * Import a Muse export. Saved values are kept exactly as saved (an old project with a 50%
 * starting charge stays at 50%); only fields missing from the file get new-project defaults.
 */
export function importMuseExport(json: unknown, opts: { toNairobiTime?: boolean } = { toNairobiTime: true }): { projects: Project[]; warnings: string[] } {
  const data = json as { projects?: unknown[] };
  if (!data || !Array.isArray(data.projects)) throw new Error('Not a project export: no "projects" list');
  const warnings: string[] = [];
  const projects = data.projects.map((raw, i) => {
    const p = raw as Partial<Project>;
    if (!p.name) throw new Error(`Project ${i + 1} has no name`);
    const out: Project = { ...newProject(p.name), ...p } as Project;
    if (out.generation && !out.generation.monthlyDays) warnings.push(`${out.name}: generation hourly data not in file, re-fetch from PVGIS (${out.generation.inputLat}, ${out.generation.inputLon})`);
    if (out.loadSource && opts.toNairobiTime !== false && out.loadSource.utcOffsetHours != null && out.loadSource.utcOffsetHours !== NAIROBI_OFFSET_HOURS) {
      const from = out.loadSource.utcOffsetHours;
      out.loadSource = loggerToNairobi(out.loadSource);
      warnings.push(`${out.name}: logger data was decoded at UTC${from >= 0 ? '+' : ''}${from}; moved to Nairobi time (GMT+3), so every hour shifts ${NAIROBI_OFFSET_HOURS - from} h later`);
    }
    return out;
  });
  return { projects, warnings };
}

export function exportProjects(projects: Project[]) {
  return { source: 'SolarSage', exportedAt: new Date().toISOString(), projects };
}

/** The 24-hour load the design uses, whichever way it was entered. */
export function projectLoad(p: Project, scheduleToHourly: (s: ScheduleLine[]) => Hourly): Hourly {
  if (p.loadMode === 'schedule') return scheduleToHourly(p.schedule);
  if (p.loadMode === 'logger') {
    const s = p.loadSource;
    if (!s) throw new Error('Logger mode but no logger data');
    if (s.selectedDay === 'average') return s.averageDay;
    const days = s.days as LoggerDay[];
    const want = s.selectedDay === 'peak' ? s.peakDayDate : s.selectedDay;
    const d = days.find(x => typeof x === 'object' && x && (x as LoggerDay).date === want);
    if (!d || !Array.isArray(d.hourlyKwh)) throw new Error(`Logged day ${want} not found`);
    return d.hourlyKwh;
  }
  return p.hourlyLoad;
}
