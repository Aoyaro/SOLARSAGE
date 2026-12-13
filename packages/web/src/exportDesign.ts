import { exportProjects, type Project } from '@solarsage/engine';
import { panelBlockers } from './Panels';
import { boqFrom } from './Boq';
import { loadCustom } from './equipmentStore';

const q = (v: unknown) => `"${String(v ?? '').replace(/"/g, '""')}"`;
const r2 = (v: number) => Math.round(v * 100) / 100;
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

function download(name: string, text: string, type: string) {
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([text], { type }));
  a.download = name.replace(/[\\/:*?"<>|]/g, '-');
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}

/** Project file: everything needed to reopen the design, plus your own equipment so the picks still resolve. */
export function saveProjectFile(projects: Project[], name: string) {
  const data = { ...exportProjects(projects), customEquipment: loadCustom() };
  download(`${name}.solarsage.json`, JSON.stringify(data, null, 1), 'application/json');
}

/** Design report as CSV: results only (no formulas), one section after another. */
export function designCsv(p: Project, day: { kw: number[]; label: string } | null) {
  const r = panelBlockers(p, day);
  const rows: unknown[][] = [];
  const sec = (t: string) => { rows.push([]); rows.push([t]); };
  rows.push(['SolarSage PV Studio design report']);
  rows.push(['Project', p.name], ['Site', p.siteName], ['Latitude', p.lat], ['Longitude', p.lon], ['Tilt (deg)', p.tilt], ['Mounting', p.mounting], ['Exported', new Date().toLocaleString('en-KE', { timeZone: 'Africa/Nairobi' })]);
  const d = r.d;
  if (!d || !day) { rows.push(['Design incomplete: load and generation are needed']); return rows.map(x => x.map(q).join(',')).join('\r\n'); }
  sec('Generation');
  rows.push(['Design day', day.label], ['Array (kWp)', p.trialKwp], ['Source', p.generation?.source ?? '']);
  if (p.generation?.monthlyYield) rows.push(['Month', ...MONTHS], ['Yield per day (kWh, as fetched)', ...p.generation.monthlyYield.map(r2)]);
  sec('Hourly match (Nairobi time)');
  rows.push(['Hour', 'Load kWh', 'Solar kWh', 'From battery/grid kWh', 'Surplus kWh']);
  for (let h = 0; h < 24; h++) rows.push([`${String(h).padStart(2, '0')}:00`, r2(d.load[h]), r2(d.m.scaled[h]), r2(d.m.deficit[h]), r2(d.m.surplus[h])]);
  rows.push(['Day', r2(d.m.totals.load), r2(d.m.totals.solar), r2(d.m.totals.deficit), r2(d.m.totals.surplus)]);
  sec('Inverter');
  rows.push(['Peak hourly load (kW)', r2(d.peakKw)], ['Continuous rating needed (kW)', r2(d.inv.continuousKw)]);
  if (d.inverter) rows.push(['Model', `${d.inverter.brand} ${d.inverter.model}`], ['Count', d.invCount], ['Total rating (kW)', r2(d.inverter.ratedKw * d.invCount)]);
  if (d.controller) rows.push(['Charge controllers', `${d.ctrlCount} x ${d.controller.brand} ${d.controller.model}`]);
  if (d.chargeKw != null) rows.push(['Battery charging power (kW)', r2(d.chargeKw)]);
  sec('Battery');
  rows.push(['Model', d.battery ? `${d.battery.brand} ${d.battery.model}` : 'Generic'], ['Unit (kWh)', d.unitKwh], ['Voltage (V)', d.batteryV], ['Units', d.units], ['Recommended units', d.rec], ['Bank (kWh)', r2(d.units * d.unitKwh)], ['Depth of discharge (%)', p.batteryDodPct]);
  sec('Panels and strings');
  if (r.panel) rows.push(['Panel', `${r.panel.brand} ${r.panel.model}`], ['Panels', r.S && r.T && !r.stale ? r.S * r.T : r.fromMatch!.modules]);
  if (r.S && r.T) rows.push(['Strings', r.T], ['Panels in series', r.S]);
  if (r.sc) { rows.push(['Check', 'Value', 'Limit', 'Unit', 'Result']); for (const c of r.sc.checks) rows.push([c.label, c.value != null ? r2(c.value) : '', c.limit ?? '', c.unit, c.level]); }
  rows.push(['Design status', r.blockers.length ? `Not ready: ${r.blockers.join(' | ')}` : 'All checks pass']);
  const b = boqFrom(p, r);
  if (b) {
    sec('Priced bill of quantities (KES, retail)');
    rows.push(['Item', 'Detail', 'Qty', 'Unit', 'Unit price', 'Total', 'VAT', 'Source', 'SKU']);
    for (const l of b.lines) rows.push([l.item, l.detail, l.qty, l.unit, l.unitPrice, l.total != null ? r2(l.total) : 'no price', l.vat === 'exempt' ? 'Exempt' : l.vat === 'inclusive' ? 'Inclusive' : '+16%', l.source, l.sku]);
    if (b.vatAdded > 0) rows.push(['VAT 16% on +16% lines', '', '', '', '', r2(b.vatAdded)]);
    rows.push(['Total', '', '', '', '', r2(b.total)]);
  }
  return rows.map(x => x.map(q).join(',')).join('\r\n');
}
export function downloadDesignCsv(p: Project, day: { kw: number[]; label: string } | null) {
  download(`${p.name || 'project'} design.csv`, '﻿' + designCsv(p, day), 'text/csv');
}
