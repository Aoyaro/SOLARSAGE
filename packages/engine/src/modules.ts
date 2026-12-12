/** Step 7: panel selection. Verified 620 W datasheets from the handover brief. */

export type Maker = 'jinko' | 'longi' | 'canadian' | 'trina' | 'ja';

export interface ModuleSpec { maker: Maker; model: string; watts: number; vmp?: number; imp?: number; voc?: number; isc?: number; effPct?: number; sizeMm?: string; kg?: number }

export const MAKERS: Record<Maker, string> = { jinko: 'Jinko', longi: 'LONGi', canadian: 'Canadian Solar', trina: 'Trina', ja: 'JA Solar' };

export const VERIFIED_620: ModuleSpec[] = [
  { maker: 'jinko', model: 'Tiger Neo JKM620N-66HL4M-BDV', watts: 620, vmp: 40.74, imp: 15.22, voc: 49.08, isc: 16.08, effPct: 22.95, sizeMm: '2382×1134×30', kg: 32.4 },
  { maker: 'longi', model: 'Hi-MO 7 LR8-66HGD-620M', watts: 620, vmp: 40.91, imp: 15.16, voc: 48.78, isc: 16.05, effPct: 23.0, sizeMm: '2382×1134×30', kg: 33.5 },
  { maker: 'canadian', model: 'TOPBiHiKu6 CS6.2-66TB-620', watts: 620, vmp: 41.2, imp: 15.06, voc: 48.4, isc: 16.08, effPct: 23.0, sizeMm: '2382×1134×30', kg: 32.8 },
  { maker: 'trina', model: 'Vertex N TSM-NEG19RC.20 620W', watts: 620, vmp: 41.4, imp: 15.0, voc: 49.6, isc: 15.91, effPct: 23.0, sizeMm: '2382×1134×30', kg: 33.0 },
  { maker: 'ja', model: 'JAM66D45 620/LB', watts: 620, vmp: 40.21, voc: 48.5, sizeMm: '2382×1134', kg: 33.1 }
];

const range = (a: number, b: number, step: number) => Array.from({ length: Math.floor((b - a) / step) + 1 }, (_, i) => a + i * step);

/** Wattage bins: utility 595–630 (5 W), residential 420–450 (5 W), lower 280–410 (10 W, added 12 Dec 2026). */
export const WATT_BINS = { utility: range(595, 630, 5), residential: range(420, 450, 5), lower: range(280, 410, 10) };
export const DEFAULT_WATTS = 620;

export function moduleCount(trialKwp: number, watts: number) {
  const modules = Math.ceil((trialKwp * 1000) / watts - 1e-9);
  return { modules, installedKwp: (modules * watts) / 1000 };
}
