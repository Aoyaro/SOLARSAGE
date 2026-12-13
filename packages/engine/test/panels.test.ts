import { describe, it, expect } from 'vitest';
import { PANELS, INVERTERS, CHARGE_CONTROLLERS, controllerAsPvInput, stringElectrical, seriesRange, maxStringsPerMppt, suggestLayout, stringChecks, moduleCount } from '../src';

const pan = (id: string) => PANELS.find(p => p.id === id)!;
const inv = (id: string) => INVERTERS.find(m => m.id === id)!;

describe('panel library and stringing', () => {
  it('ids unique; every row is consistent (Vmp × Imp within 1% of the rating)', () => {
    expect(new Set(PANELS.map(p => p.id)).size).toBe(PANELS.length);
    for (const p of PANELS) expect(Math.abs(p.vmp * p.imp - p.watts) / p.watts, p.id).toBeLessThan(0.01);
    for (const p of PANELS) expect(p.voc).toBeGreaterThan(p.vmp);
  });
  it('620 W rows match the handover brief', () => {
    expect(pan('jinko-66hl4m-bdv-620')).toMatchObject({ vmp: 40.74, imp: 15.22, voc: 49.08, isc: 16.08 });
    expect(pan('longi-lr8-66hgd-620')).toMatchObject({ vmp: 40.91, imp: 15.16, voc: 48.78, isc: 16.05 });
    expect(pan('cs-cs62-66tb-620')).toMatchObject({ vmp: 41.2, imp: 15.06, voc: 48.4, isc: 16.08 });
    expect(pan('ja-jam66d45-620')).toMatchObject({ vmp: 40.21, voc: 48.5 });
  });
  it('string voltages at the temperature extremes, by hand', () => {
    // Jinko 620, 10 in series, 5 °C morning, 70 °C cell
    const e = stringElectrical(pan('jinko-66hl4m-bdv-620'), 10, 5, 70);
    expect(e.vocCold).toBeCloseTo(49.08 * (1 + 0.0025 * 20) * 10, 6); // 515.34
    expect(e.vmpHot).toBeCloseTo(40.74 * (1 - 0.0029 * 45) * 10, 6); // 354.56
    expect(e.iscHot).toBeCloseTo(16.08 * (1 + 0.00045 * 45), 6);
  });
  it('Sunsynk 12 kW three phase (800 V, MPPT 200–650 V) takes 5 to 15 Jinko 620s in series', () => {
    const r = seriesRange(pan('jinko-66hl4m-bdv-620'), inv('ss-12k-sg04lp3'), 5, 70);
    expect(r.min).toBe(Math.ceil(200 / (40.74 * (1 - 0.0029 * 45))));
    expect(r.max).toBe(Math.min(Math.floor(800 / (49.08 * 1.05)), Math.floor(650 / (40.74 * (1 + 0.0029 * 20)))));
    expect(maxStringsPerMppt(pan('jinko-66hl4m-bdv-620'), inv('ss-12k-sg04lp3'), 70)).toBe(1); // 26 A operating limit / 15.22 A
  });
  it('HEAD OFFICE 20 kWp of 620s: 33 modules -> layout and checks', () => {
    const { modules } = moduleCount(20, 620);
    expect(modules).toBe(33);
    const L = suggestLayout(modules, pan('jinko-66hl4m-bdv-620'), inv('ss-12k-sg04lp3'), 1, 5, 70)!;
    expect(L.strings).toBeLessThanOrEqual(2); // 2 MPPTs, one string each
    const c = stringChecks({ panel: pan('jinko-66hl4m-bdv-620'), inverter: inv('ss-12k-sg04lp3'), inverterCount: 1, series: L.series, strings: L.strings, tColdC: 5, tCellHotC: 70 });
    expect(c.checks.find(k => k.key === 'voc-inv')!.level).toBe('ok');
    // 15.6 kWp PV limit: 2 × 15 × 620 = 18.6 kWp is over
    expect(c.checks.find(k => k.key === 'kwp')!.level).toBe('fail');
  });
  it('too many in series fails the cold Voc check', () => {
    const c = stringChecks({ panel: pan('jinko-66hl4m-bdv-620'), inverter: inv('lv-hyper-5000'), inverterCount: 1, series: 12, strings: 1, tColdC: 5, tCellHotC: 70 });
    expect(c.checks.find(k => k.key === 'voc-inv')!.level).toBe('fail'); // 618 V > 600 V
  });
  it('Victron RS 450/200: 4 kW per tracker limits the string length', () => {
    const pv = controllerAsPvInput(CHARGE_CONTROLLERS.find(c => c.id === 'vic-smartsolar-rs-450-200')!, 51.2);
    const L = suggestLayout(32, pan('jinko-66hl4m-bdv-620'), pv, 2, 5, 70)!;
    expect(L.series * 620).toBeLessThanOrEqual(4000);
    const c = stringChecks({ panel: pan('jinko-66hl4m-bdv-620'), inverter: pv, inverterCount: 2, series: 8, strings: 4, tColdC: 5, tCellHotC: 70 });
    expect(c.checks.find(k => k.key === 'kw-mppt')!.level).toBe('fail'); // 8 × 620 = 4.96 kW > 4 kW
  });
});
