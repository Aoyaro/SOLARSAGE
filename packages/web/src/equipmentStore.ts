import { BATTERIES, INVERTERS, CHARGE_CONTROLLERS, type BatteryModel, type InverterModel } from '@solarsage/engine';

/** Custom equipment the engineer typed in, kept on this device (shared by all projects). */
const KEY = 'solarsage.customEquipment';
interface Custom { batteries: BatteryModel[]; inverters: InverterModel[] }

export function loadCustom(): Custom {
  try { const v = JSON.parse(localStorage.getItem(KEY) ?? 'null'); if (v && Array.isArray(v.batteries) && Array.isArray(v.inverters)) return v; } catch { /* blocked */ }
  return { batteries: [], inverters: [] };
}
export function saveCustom(c: Custom) { try { localStorage.setItem(KEY, JSON.stringify(c)); } catch { /* storage full or blocked */ } }

export const allBatteries = (): BatteryModel[] => [...BATTERIES, ...loadCustom().batteries];
export const allInverters = (): InverterModel[] => [...INVERTERS, ...loadCustom().inverters];
export const findBattery = (id: string | null | undefined) => (id ? allBatteries().find(m => m.id === id) ?? null : null);
export const findController = (id: string | null | undefined) => (id ? CHARGE_CONTROLLERS.find(m => m.id === id) ?? null : null);
export const findInverter = (id: string | null | undefined) => (id ? allInverters().find(m => m.id === id) ?? null : null);

/* Datasheet files (PDF or photo) are kept in IndexedDB: they are too big for localStorage. */
function db(): Promise<IDBDatabase> {
  return new Promise((res, rej) => {
    const r = indexedDB.open('solarsage', 1);
    r.onupgradeneeded = () => r.result.createObjectStore('datasheets');
    r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error);
  });
}
export async function putDatasheet(id: string, file: File) {
  const d = await db();
  await new Promise<void>((res, rej) => { const t = d.transaction('datasheets', 'readwrite'); t.objectStore('datasheets').put(file, id); t.oncomplete = () => res(); t.onerror = () => rej(t.error); });
}
export async function getDatasheet(id: string): Promise<File | null> {
  const d = await db();
  return new Promise((res, rej) => { const r = d.transaction('datasheets').objectStore('datasheets').get(id); r.onsuccess = () => res((r.result as File) ?? null); r.onerror = () => rej(r.error); });
}

/** Text of a PDF datasheet (empty for a scanned PDF). pdf.js is loaded only when needed. */
export async function pdfText(file: File): Promise<string> {
  const pdfjs = await import('pdfjs-dist');
  pdfjs.GlobalWorkerOptions.workerSrc = new URL('pdfjs-dist/build/pdf.worker.min.mjs', import.meta.url).toString();
  const doc = await pdfjs.getDocument({ data: new Uint8Array(await file.arrayBuffer()) }).promise;
  const parts: string[] = [];
  for (let i = 1; i <= Math.min(doc.numPages, 6); i++) {
    const c = await (await doc.getPage(i)).getTextContent();
    parts.push(c.items.map(it => ('str' in it ? it.str : '')).join(' '));
  }
  return parts.join('\n');
}

export { guessBattery, guessInverter } from './datasheetGuess';
