/**
 * Step 8: priced bill of quantities. RETAIL prices only (Amos): GX retail column (not reseller),
 * Livoltek EPC Price L2 (not distributor L1). VAT as each pricelist states it per item; no blanket 16%.
 * A model with no price on file gets no price: the engineer types one, never a guess.
 */
export type Vat = 'exempt' | 'inclusive' | 'plus16';
export interface PriceEntry { kes: number; sku: string; source: 'GX' | 'Livoltek' | 'Rate'; vat: Vat; note?: string }

export const PRICE_SOURCES = {
  GX: 'GX Kenya price list, retail, valid from 1 Oct 2026',
  Livoltek: 'Livoltek price list, EPC price L2, W4 September 2026',
  Rate: 'SolarSage rate'
} as const;

const gx = (sku: string, kes: number, note?: string): PriceEntry => ({ kes, sku, source: 'GX', vat: 'exempt', note });
const lv = (sku: string, kes: number, note?: string): PriceEntry => ({ kes, sku, source: 'Livoltek', vat: 'exempt', note });

/** Equipment library id -> retail price. */
export const PRICES: Record<string, PriceEntry> = {
  // Sunsynk (GX)
  'ss-5k-sg04lp1-sm2': gx('10-SUNS-0107', 146120), 'ss-5k5-sg01lp1': gx('10-SUNS-0100', 161200),
  'ss-8k-sg01lp1': gx('10-SUNS-0101', 144430, 'Priced below the 5.5 kW in the GX list; confirm with GX'), 'ss-8k-sg05lp1-sm2': gx('10-SUNS-0108', 185640),
  'ss-12k-sg02lp1': gx('10-SUNS-0103', 244270), 'ss-16k-sg01lp1': gx('10-SUNS-0102', 309660),
  'ss-lynks-3k6': gx('10-SUNS-0104', 89570), 'ss-lynks-6k': gx('10-SUNS-0105', 107510), 'ss-lynks-8k': gx('10-SUNS-0106', 126750),
  'ss-12k-sg04lp3': gx('10-SUNS-0200', 259870),
  // Victron (GX)
  'vic-mp2-48-3000': gx('10-VIC-0225', 82420), 'vic-mp2-48-5000': gx('10-VIC-0231', 89050, 'Cheaper than smaller MultiPlus-II models in the GX list; confirm with GX'),
  'vic-mp2-48-8000': gx('10-VIC-0233', 204620), 'vic-mp2-48-10000': gx('10-VIC-0234', 244270), 'vic-mp2-48-15000': gx('10-VIC-0235', 323830),
  'vic-quattro-48-5000': gx('10-VIC-0300', 290680), 'vic-quattro-48-8000': gx('10-VIC-0304', 277030), 'vic-quattro-48-10000': gx('10-VIC-0305', 314470), 'vic-quattro-48-15000': gx('10-VIC-0306', 392470),
  'vic-smartsolar-150-60': gx('10-VIC-0707', 44460), 'vic-smartsolar-150-70': gx('10-VIC-0708', 48490), 'vic-smartsolar-150-100': gx('10-VIC-0711', 65390),
  'vic-smartsolar-250-60': gx('10-VIC-0712', 52520), 'vic-smartsolar-250-70': gx('10-VIC-0713', 60580), 'vic-smartsolar-250-85': gx('10-VIC-0714', 69550), 'vic-smartsolar-250-100': gx('10-VIC-0716', 78780),
  'vic-smartsolar-rs-450-100': gx('10-VIC-0717', 155870), 'vic-smartsolar-rs-450-200': gx('10-VIC-0718', 272870),
  // Freedom Won (GX)
  'fw-lite-home-15-12': gx('10-FRE-0110', 637520), 'fw-lite-home-20-16': gx('10-FRE-0111', 810160), 'fw-lite-home-30-24': gx('10-FRE-0112', 1059240),
  // Livoltek (EPC L2)
  'lv-hyper-5000': lv('HYPER-5000R31003', 90000), 'lv-hp1-12k': lv('HP1-12KS2R11007', 200000), 'lv-hp3-15kt2': lv('HP3-15KT2R12002', 225000), 'lv-hp3-30kt2': lv('HP3-30KT2R13001', 390000),
  'lv-offgrid-3k': lv('6001013150', 32000), 'lv-offgrid-6k2': lv('6001014740', 45000),
  'lv-blf-b51100': lv('BLF-B51100R29001', 85000), 'lv-homcellar-16': lv('HC-16-E1R12001', 220000)
};

/** Panels: flat KES 19 per watt for any make (handover brief). */
export const PANEL_KES_PER_W = 19;

/** GX WOCHN aluminium mounting, KES per Wp, VAT inclusive; the lower rate applies from 100 kWp. */
export const MOUNTING = {
  pitched: { label: 'Pitched roof', small: { kes: 12.06, sku: '10-WOC-0100' }, large: { kes: 10.56, sku: '10-WOC-0101' } },
  flat: { label: 'Flat or tilted roof', small: { kes: 15.08, sku: '10-WOC-0102' }, large: { kes: 13.57, sku: '10-WOC-0103' } },
  ground: { label: 'Ground', small: { kes: 28.65, sku: '10-WOC-0104' }, large: { kes: 27.14, sku: '10-WOC-0105' } }
} as const;
export type MountingType = keyof typeof MOUNTING;

export interface BoqLine {
  key: string; item: string; detail?: string; qty: number; unit: string;
  unitPrice: number | null; total: number | null; vat: Vat;
  source: string; sku?: string; note?: string; overridden?: boolean; editable?: boolean;
}
export interface BoqExtra { id: string; item: string; qty: number; unitPrice: number; vat: Vat }

export interface BoqInput {
  panel: { id: string; label: string; watts: number; count: number } | null;
  inverter: { id: string; label: string; count: number } | null;
  controller: { id: string; label: string; count: number } | null;
  battery: { id: string | null; label: string; count: number } | null;
  mounting: MountingType;
  overrides?: Record<string, number>;
  extras?: BoqExtra[];
}

export function buildBoq(x: BoqInput) {
  const o = x.overrides ?? {};
  const lines: BoqLine[] = [];
  const priced = (key: string, item: string, qty: number, unit: string, id: string | null, detail?: string) => {
    const pe = id ? PRICES[id] : undefined;
    const own = o[key];
    const unitPrice = own ?? pe?.kes ?? null;
    lines.push({ key, item, detail, qty, unit, unitPrice, total: unitPrice != null ? unitPrice * qty : null, vat: pe?.vat ?? 'exempt',
      source: own != null ? 'Your price' : pe ? PRICE_SOURCES[pe.source] : 'No price on file', sku: pe?.sku, note: pe?.note, overridden: own != null, editable: true });
  };
  if (x.panel && x.panel.count > 0) {
    const own = o.panels;
    const unitPrice = own ?? x.panel.watts * PANEL_KES_PER_W;
    lines.push({ key: 'panels', item: x.panel.label, detail: `${x.panel.watts} W`, qty: x.panel.count, unit: 'panel', unitPrice, total: unitPrice * x.panel.count, vat: 'exempt',
      source: own != null ? 'Your price' : `Flat KES ${PANEL_KES_PER_W}/W`, overridden: own != null, editable: true });
  }
  if (x.inverter && x.inverter.count > 0) priced('inverter', x.inverter.label, x.inverter.count, 'unit', x.inverter.id);
  if (x.controller && x.controller.count > 0) priced('controller', x.controller.label, x.controller.count, 'unit', x.controller.id);
  if (x.battery && x.battery.count > 0) priced('battery', x.battery.label, x.battery.count, 'unit', x.battery.id);
  if (x.panel && x.panel.count > 0) {
    const wp = x.panel.count * x.panel.watts;
    const m = MOUNTING[x.mounting], band = wp >= 100000 ? m.large : m.small;
    const own = o.mounting;
    const unitPrice = own ?? band.kes;
    lines.push({ key: 'mounting', item: `WOCHN aluminium mounting, ${m.label.toLowerCase()}`, detail: wp >= 100000 ? '100 kWp and above' : '1–99 kWp', qty: wp, unit: 'Wp', unitPrice,
      total: unitPrice * wp, vat: 'inclusive', source: own != null ? 'Your price' : PRICE_SOURCES.GX, sku: band.sku, overridden: own != null, editable: true });
  }
  for (const e of x.extras ?? []) lines.push({ key: `x-${e.id}`, item: e.item, qty: e.qty, unit: 'item', unitPrice: e.unitPrice, total: e.unitPrice * e.qty, vat: e.vat, source: 'Your line' });

  const sum = (f: (l: BoqLine) => boolean) => lines.filter(f).reduce((a, l) => a + (l.total ?? 0), 0);
  const exempt = sum(l => l.vat === 'exempt'), inclusive = sum(l => l.vat === 'inclusive'), plus16Net = sum(l => l.vat === 'plus16');
  const vatAdded = plus16Net * 0.16;
  const vatInInclusive = inclusive * 16 / 116;
  const unpriced = lines.filter(l => l.total == null);
  return { lines, exempt, inclusive, plus16Net, vatAdded, vatInInclusive, total: exempt + inclusive + plus16Net + vatAdded, unpriced };
}

export function boqCsv(lines: BoqLine[], total: number) {
  const q = (s: string | number | null | undefined) => `"${String(s ?? '').replace(/"/g, '""')}"`;
  const rows = [['Item', 'Detail', 'Qty', 'Unit', 'Unit price KES', 'Total KES', 'VAT', 'Source', 'SKU'].map(q).join(',')];
  for (const l of lines) rows.push([l.item, l.detail, l.qty, l.unit, l.unitPrice, l.total, l.vat === 'exempt' ? 'Exempt' : l.vat === 'inclusive' ? 'Inclusive' : '+16%', l.source, l.sku].map(q).join(','));
  rows.push(['Total', '', '', '', '', total.toFixed(2), '', '', ''].map(q).join(','));
  return rows.join('\r\n');
}
