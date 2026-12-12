/** Project data model (matches the Muse saved-project format) and import/export. */
import { ScheduleLine, Hourly } from './load';
import { Generation } from './match';
import { BATTERY_DEFAULTS } from './battery';

export interface LoggerDay { date: string; hourlyKwh: Hourly; hoursCovered?: number; totalKwh?: number }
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
  inverterMarginPct: number; inverterPhase: 'single' | 'three' | string; inverterPvRatio: number; inverterSurgeKw: number | null; inverterUnitKw: number | null;
  moduleManufacturer: string; moduleWatts: number | null;
  boqInverterId: string | null; boqInverterQty: number | null; boqBatteryId: string | null; boqBatteryQty: number | null;
  boqMountingType: string | null; boqControlBoxes: number;
  updatedAt: string;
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

/**
 * Import a Muse export. Saved values are kept exactly as saved (an old project with a 50%
 * starting charge stays at 50%); only fields missing from the file get new-project defaults.
 */
export function importMuseExport(json: unknown): { projects: Project[]; warnings: string[] } {
  const data = json as { projects?: unknown[] };
  if (!data || !Array.isArray(data.projects)) throw new Error('Not a project export: no "projects" list');
  const warnings: string[] = [];
  const projects = data.projects.map((raw, i) => {
    const p = raw as Partial<Project>;
    if (!p.name) throw new Error(`Project ${i + 1} has no name`);
    const out: Project = { ...newProject(p.name), ...p } as Project;
    if (out.generation && !out.generation.monthlyDays) warnings.push(`${out.name}: generation hourly data not in file, re-fetch from PVGIS (${out.generation.inputLat}, ${out.generation.inputLon})`);
    if (out.loadMode === 'logger' && out.loadSource?.utcOffsetHours != null && out.loadSource.timezoneName === 'Africa/Nairobi' && out.loadSource.utcOffsetHours !== 3)
      warnings.push(`${out.name}: logger says Africa/Nairobi but UTC offset ${out.loadSource.utcOffsetHours} h; check the hourly profile is not shifted`);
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
