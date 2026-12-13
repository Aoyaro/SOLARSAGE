import type { BatteryModel, InverterModel } from '@solarsage/engine';

const num = (s: string | undefined) => (s == null ? undefined : parseFloat(s.replace(',', '.')));
/** First number after a label, e.g. "Max. charge current 190A" -> 190. */
function after(text: string, labels: RegExp, unit: string): number | undefined {
  const m = text.match(new RegExp(labels.source + `[^0-9]{0,40}?(?<v>[0-9]+(?:[.,][0-9]+)?)\\s*${unit}`, 'i'));
  return num(m?.groups?.v);
}

/** Best-effort values found in datasheet text. Every value is shown for the engineer to confirm. */
export function guessBattery(t: string): Partial<BatteryModel> {
  return {
    nominalV: after(t, /nominal\s*voltage/, 'V'),
    kwh: after(t, /(nominal|rated|total)?\s*(energy|capacity)/, 'kWh'),
    ah: after(t, /(nominal|rated)?\s*capacity/, 'Ah'),
    maxChargeA: after(t, /(max\.?|maximum|continuous)\s*(continuous\s*)?charg\w*\s*current/, 'A'),
    maxDischargeA: after(t, /(max\.?|maximum|continuous)\s*(continuous\s*)?discharg\w*\s*current/, 'A'),
    maxDodPct: after(t, /(DoD|depth\s*of\s*discharge)/, '%'),
    maxParallel: after(t, /parallel/, '(?:pcs|units)?')
  };
}
export function guessInverter(t: string): Partial<InverterModel> {
  const w = (labels: RegExp) => { const kw = after(t, labels, 'kW'); if (kw != null) return kw; const W = after(t, labels, 'W'); return W != null ? W / 1000 : undefined; };
  return {
    ratedKw: w(/(rated|nominal)\s*(ac\s*)?(output\s*)?power/),
    maxChargeA: after(t, /max\.?\s*(battery\s*)?charg\w*\s*current/, 'A'),
    maxDischargeA: after(t, /max\.?\s*(battery\s*)?discharg\w*\s*current/, 'A'),
    maxPvKw: w(/max\.?\s*(pv|dc)\s*input\s*power/),
    maxDcV: after(t, /max\.?\s*(pv|dc)\s*input\s*voltage/, 'V'),
    maxImpptA: after(t, /max\.?\s*(pv|operating\s*pv)?\s*input\s*current/, 'A'),
    iscMpptA: after(t, /(isc|short[- ]circuit\s*current)/, 'A')
  };
}
