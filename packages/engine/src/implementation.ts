/**
 * Implementation stage: job tasks, materials tracking and the commissioning checklist.
 * Commissioning follows the usual IEC 62446-1 style tests; limits are shown to users as ranges, not formulas.
 */
import { stringElectrical, type PanelModel } from './panels';

export type MaterialStatus = 'needed' | 'ordered' | 'delivered' | 'installed';
export interface ImplTask { id: string; title: string; assignee?: string; due?: string; done?: boolean; doneAt?: string; doneBy?: string }
export interface ImplMaterial { key: string; item: string; qty: number | null; unit: string; status: MaterialStatus; note?: string; fromDesign?: boolean }
export interface StringTest { voc?: number | null; isc?: number | null; irMohm?: number | null; polarity?: boolean | null }
export interface Implementation {
  tasks?: ImplTask[];
  materials?: ImplMaterial[];
  strings?: StringTest[];
  checks?: Record<string, { ok?: boolean | null; value?: string }>;
  commissionedOn?: string; commissionedBy?: string; notes?: string;
}

export const DEFAULT_TASKS = [
  'Deposit received', 'Final site check and layout marked', 'Equipment ordered', 'Equipment delivered to site',
  'Mounting structure installed', 'Panels installed', 'DC cabling and string connections', 'Inverter and battery installed',
  'AC cabling, breakers and changeover', 'Earthing and surge protection', 'Testing and commissioning',
  'Client training and handover', 'Balance payment received'
];
export const defaultTasks = (): ImplTask[] => DEFAULT_TASKS.map((title, i) => ({ id: `t${i + 1}`, title }));

/** Balance-of-system items every install needs; quantities are filled in by the project manager. */
export const BOS_ITEMS: { key: string; item: string; unit: string; when?: 'fuses' | 'controller' }[] = [
  { key: 'bos-dc-cable', item: 'DC solar cable (red and black)', unit: 'm' },
  { key: 'bos-mc4', item: 'MC4 connectors', unit: 'pair' },
  { key: 'bos-fuses', item: 'PV string fuses and holders', unit: 'pcs', when: 'fuses' },
  { key: 'bos-dc-isolator', item: 'DC isolator switch', unit: 'pcs' },
  { key: 'bos-dc-spd', item: 'DC surge protection device', unit: 'pcs' },
  { key: 'bos-bat-cable', item: 'Battery cables and lugs', unit: 'set' },
  { key: 'bos-bat-breaker', item: 'Battery fuse or DC breaker', unit: 'pcs' },
  { key: 'bos-ac-breaker', item: 'AC breakers and distribution box', unit: 'set' },
  { key: 'bos-ac-spd', item: 'AC surge protection device', unit: 'pcs' },
  { key: 'bos-changeover', item: 'Changeover switch', unit: 'pcs' },
  { key: 'bos-earth', item: 'Earth rod, clamp and earth cable', unit: 'set' },
  { key: 'bos-conduit', item: 'Conduit, trunking and cable ties', unit: 'lot' },
  { key: 'bos-labels', item: 'Labels and warning signs', unit: 'set' }
];

export function materialsFrom(lines: { key: string; item: string; qty: number; unit: string }[], opts: { fuses: boolean }): ImplMaterial[] {
  const design: ImplMaterial[] = lines.filter(l => !l.key.startsWith('x-')).map(l => ({ key: l.key, item: l.item, qty: l.qty, unit: l.unit, status: 'needed', fromDesign: true }));
  const extras: ImplMaterial[] = lines.filter(l => l.key.startsWith('x-')).map(l => ({ key: l.key, item: l.item, qty: l.qty, unit: l.unit, status: 'needed' }));
  const bos: ImplMaterial[] = BOS_ITEMS.filter(b => b.when !== 'fuses' || opts.fuses).map(b => ({ key: b.key, item: b.item, qty: null, unit: b.unit, status: 'needed' }));
  return [...design, ...extras, ...bos];
}

/** Keeps the PM's statuses and notes, refreshes quantities from the design, adds new lines, drops design lines no longer in it. */
export function mergeMaterials(saved: ImplMaterial[] | undefined, fresh: ImplMaterial[]): ImplMaterial[] {
  if (!saved) return fresh;
  const byKey = new Map(saved.map(m => [m.key, m]));
  const out = fresh.map(f => { const s = byKey.get(f.key); return s ? { ...f, status: s.status, note: s.note, qty: f.fromDesign ? f.qty : s.qty } : f; });
  const kept = saved.filter(s => !s.fromDesign && !fresh.some(f => f.key === s.key));
  return [...out, ...kept];
}

/** Expected open-circuit voltage window for a string: hot afternoon to cold morning. */
export function vocWindow(panel: PanelModel, series: number, tColdC: number, tCellHotC: number) {
  const cold = stringElectrical(panel, series, tColdC, tCellHotC).vocCold;
  const hot = panel.voc * (1 + (panel.tcVocPct / 100) * (tCellHotC - 25)) * series;
  return { min: hot * 0.97, max: cold * 1.03, stc: panel.voc * series };
}
/** IEC 62446-1 minimum insulation resistance: 1 MΩ above 120 V, 0.5 MΩ below. */
export const irMinMohm = (stringVoc: number) => (stringVoc > 120 ? 1 : 0.5);

export type TestResult = 'pass' | 'fail' | 'pending';
export function stringResult(t: StringTest | undefined, w: { min: number; max: number }, irMin: number): { voc: TestResult; ir: TestResult; polarity: TestResult; all: TestResult } {
  const voc: TestResult = t?.voc == null ? 'pending' : t.voc >= w.min && t.voc <= w.max ? 'pass' : 'fail';
  const ir: TestResult = t?.irMohm == null ? 'pending' : t.irMohm >= irMin ? 'pass' : 'fail';
  const polarity: TestResult = t?.polarity == null ? 'pending' : t.polarity ? 'pass' : 'fail';
  const r = [voc, ir, polarity];
  return { voc, ir, polarity, all: r.includes('fail') ? 'fail' : r.includes('pending') ? 'pending' : 'pass' };
}

export const SYSTEM_CHECKS: { id: string; label: string; value?: string; group: string }[] = [
  { id: 'mount', group: 'Mechanical', label: 'Mounting fixed, roof penetrations sealed, panel clamps torqued' },
  { id: 'cable-route', group: 'Mechanical', label: 'Cables supported, protected from UV and sharp edges' },
  { id: 'dc-isolator', group: 'DC side', label: 'DC isolator fitted and switching correctly' },
  { id: 'dc-spd', group: 'DC side', label: 'DC surge protection fitted' },
  { id: 'fuses', group: 'DC side', label: 'String fuses fitted where needed' },
  { id: 'bat-protect', group: 'Battery', label: 'Battery fuse or breaker fitted, terminals torqued' },
  { id: 'bat-comms', group: 'Battery', label: 'Battery communication (BMS) working with the inverter' },
  { id: 'bat-settings', group: 'Battery', label: 'Battery type, charge current and SoC limits set in the inverter' },
  { id: 'ac-breakers', group: 'AC side', label: 'AC breakers rated for the cables and the inverter' },
  { id: 'ac-spd', group: 'AC side', label: 'AC surge protection fitted' },
  { id: 'ac-voltage', group: 'AC side', label: 'Inverter AC output voltage', value: 'V' },
  { id: 'changeover', group: 'AC side', label: 'Grid or generator changeover tested' },
  { id: 'earth', group: 'Earthing', label: 'Earth resistance', value: 'Ω' },
  { id: 'bonding', group: 'Earthing', label: 'Frames and enclosures bonded to earth' },
  { id: 'labels', group: 'Handover', label: 'Labels and warning signs in place' },
  { id: 'monitoring', group: 'Handover', label: 'Monitoring app set up for the client' },
  { id: 'training', group: 'Handover', label: 'Client shown how to operate and shut down the system' },
  { id: 'docs', group: 'Handover', label: 'Datasheets, warranties and as-built drawing handed over' }
];
