/**
 * Site survey: what a technician collects on site, and how it becomes sizing inputs.
 * First form: Ecobora Co. Ltd, solar electric cooking for school kitchens in Kenya. `form` names the
 * questionnaire, so other clients can get their own later.
 *
 * Nothing is assumed for a blank answer: a cooking session without a power rating or a duration is
 * reported as missing and the survey cannot be used for sizing until it is filled in.
 */
import type { ScheduleLine } from './load';
import { scheduleToHourly, sum } from './load';
import type { Project } from './project';

export const WEEKDAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];
export type Days = boolean[]; // 7 values, Monday first

export interface Cooker {
  id: string; name: string;
  /** boil = boiling pan or pressure cooker, holds liquid; the heat-up check only applies to it */
  kind: 'boil' | 'fry' | 'steam';
  litres: number | null; kw: number | null; qty: number; phase: 'single' | 'three' | '';
  status: 'planned' | 'existing';
}
/** One dish cooked once, on the days ticked: full power while heating, then part power while it simmers. */
export interface CookSession {
  id: string; meal: string; dish: string; people: number | null;
  cookerId: string; units: number; litres: number | null;
  start: string; // HH:MM, Nairobi time
  heatMin: number | null; simmerMin: number | null; simmerPct: number | null;
  days: Days;
}
export interface OtherLoad { id: string; name: string; qty: number | null; watts: number | null; startHour: number; endHour: number; duty: number; days: Days }

export interface KitchenSurvey {
  form: 'ecobora-kitchen';
  date: string; surveyor: string;
  school: { name: string; county: string; place: string; type: '' | 'day' | 'boarding' | 'mixed'; learners: number | null; boarders: number | null; staff: number | null; termsPerYear: number | null; contact: string; role: string; phone: string; email: string };
  lat: number | null; lon: number | null;
  cookers: Cooker[]; cooking: CookSession[]; loads: OtherLoad[];
  fuel: { type: string; qtyPerTerm: number | null; unit: string; costPerTerm: number | null; notes: string };
  power: { grid: '' | 'yes' | 'no'; phase: '' | 'single' | 'three'; volts: number | null; mainBreakerA: number | null; outageHoursPerWeek: number | null; billPerMonth: number | null; generatorKva: number | null; toKitchenM: number | null; earthing: '' | 'yes' | 'no' | 'unsure'; system: '' | 'off-grid' | 'hybrid' | 'grid-tie'; notes: string };
  space: { mounting: '' | 'roof' | 'ground'; roofType: string; condition: '' | 'good' | 'repair' | 'poor'; lengthM: number | null; widthM: number | null; pitch: number | null; bearing: number | null; shading: string; toInverterM: number | null; inverterRoom: '' | 'yes' | 'no'; doorM: number | null; floorM2: number | null; water: '' | 'yes' | 'no'; notes: string };
  photos: Record<string, boolean>;
  /** weekday to size on; null = the day that uses the most energy */
  designDay: number | null;
  /** what was last sent to the sizing steps */
  applied?: { at: string; key: string; peakKw: number; day: number } | null;
}

export const SURVEY_PHOTOS: [string, string][] = [
  ['kitchen', 'Kitchen inside, showing where the cookers will stand'], ['pots', 'Present stoves and pots'], ['door', 'Kitchen door'],
  ['roof', 'Roof or ground for the panels, from two sides'], ['shade', 'Trees and buildings that could shade the panels'],
  ['db', 'Distribution board, open, with breaker ratings readable'], ['meter', 'Electricity meter and incoming cable'], ['room', 'Space for the inverter and batteries']
];

const nairobiToday = () => new Date().toLocaleDateString('en-CA', { timeZone: 'Africa/Nairobi' });
export function newKitchenSurvey(): KitchenSurvey {
  return {
    form: 'ecobora-kitchen', date: nairobiToday(), surveyor: '',
    school: { name: '', county: '', place: '', type: '', learners: null, boarders: null, staff: null, termsPerYear: 3, contact: '', role: '', phone: '', email: '' },
    lat: null, lon: null, cookers: [], cooking: [], loads: [],
    fuel: { type: '', qtyPerTerm: null, unit: '', costPerTerm: null, notes: '' },
    power: { grid: '', phase: '', volts: null, mainBreakerA: null, outageHoursPerWeek: null, billPerMonth: null, generatorKva: null, toKitchenM: null, earthing: '', system: '', notes: '' },
    space: { mounting: '', roofType: '', condition: '', lengthM: null, widthM: null, pitch: null, bearing: null, shading: '', toInverterM: null, inverterRoom: '', doorM: null, floorM2: null, water: '', notes: '' },
    photos: {}, designDay: null, applied: null
  };
}

const startMinute = (t: string) => { const m = /^(\d{1,2}):(\d{2})$/.exec(t); return m && +m[1] < 24 && +m[2] < 60 ? +m[1] * 60 + +m[2] : null; };

interface Phase { label: string; start: number; minutes: number; share: number }
function phases(c: CookSession): Phase[] {
  const s = startMinute(c.start);
  if (s == null || !c.heatMin) return [];
  const out: Phase[] = [{ label: 'heating', start: s, minutes: c.heatMin, share: 1 }];
  if (c.simmerMin && c.simmerPct) out.push({ label: 'simmering', start: s + c.heatMin, minutes: c.simmerMin, share: c.simmerPct / 100 });
  return out;
}
const cookerOf = (s: KitchenSurvey, c: CookSession) => s.cookers.find(k => k.id === c.cookerId);

export const SURVEY_LINE = 'survey-';
/**
 * Appliance-schedule lines for one weekday. A session that covers part of an hour gets that share of the
 * hour as its duty, so the hourly energy is right; hours with the same duty share a line.
 */
export function surveySchedule(s: KitchenSurvey, day: number): ScheduleLine[] {
  const lines: ScheduleLine[] = [];
  for (const c of s.cooking) {
    const k = cookerOf(s, c);
    if (!c.days[day] || !k?.kw || c.units <= 0) continue;
    for (const ph of phases(c)) {
      const mins = new Array<number>(24).fill(0);
      for (let i = 0; i < ph.minutes; i++) mins[Math.floor((ph.start + i) / 60) % 24]++;
      for (const m of [...new Set(mins.filter(v => v > 0))].sort((a, b) => b - a)) {
        lines.push({
          id: `${SURVEY_LINE}${c.id}-${ph.label}-${m}`, name: `${c.dish || c.meal || 'Cooking'}, ${ph.label} (${k.name || 'cooker'})`, qty: c.units, watts: Math.round(k.kw * 1000),
          mode: 'ticks', startHour: mins.findIndex(v => v === m), endHour: mins.lastIndexOf(m), hours: mins.map(v => v === m), duty: +((m / 60) * ph.share * 100).toFixed(2)
        });
      }
    }
  }
  for (const l of s.loads) {
    if (!l.days[day] || !l.qty || !l.watts) continue;
    lines.push({ id: `${SURVEY_LINE}${l.id}`, name: l.name || 'Other load', qty: l.qty, watts: l.watts, mode: 'window', startHour: l.startHour, endHour: l.endHour, hours: new Array(24).fill(false), duty: l.duty });
  }
  return lines;
}

/** Highest power drawn at any one minute. Hourly averages hide it when cookers overlap for part of an hour. */
export function surveyPeakKw(s: KitchenSurvey, day: number): number {
  const kw = new Array<number>(1440).fill(0);
  for (const c of s.cooking) {
    const k = cookerOf(s, c);
    if (!c.days[day] || !k?.kw) continue;
    // a simmering cooker cycles its element on and off, so at any moment it can still draw full power
    for (const ph of phases(c)) for (let i = 0; i < Math.min(ph.minutes, 1440); i++) kw[(ph.start + i) % 1440] += k.kw * c.units;
  }
  for (const l of s.loads) {
    if (!l.days[day] || !l.qty || !l.watts) continue;
    for (let h = l.startHour; ; h = (h + 1) % 24) { for (let i = 0; i < 60; i++) kw[h * 60 + i] += (l.qty * l.watts) / 1000; if (h === l.endHour) break; }
  }
  return Math.max(...kw);
}

export interface SurveyDay { day: number; kwh: number; peakKw: number; hourly: number[] }
export function surveyWeek(s: KitchenSurvey): SurveyDay[] {
  return WEEKDAYS.map((_, day) => { const hourly = scheduleToHourly(surveySchedule(s, day)); return { day, hourly, kwh: sum(hourly), peakKw: surveyPeakKw(s, day) }; });
}
/** The weekday the design uses: the chosen one, or the one that uses the most energy. */
export function surveyDesignDay(s: KitchenSurvey, week = surveyWeek(s)): SurveyDay {
  return s.designDay != null ? week[s.designDay] : week.reduce((b, d) => (d.kwh > b.kwh + 1e-9 ? d : b), week[0]);
}

/** Shortest possible time to bring this much water from 20 °C to 95 °C with no heat lost. Real pans take longer. */
export function minHeatMinutes(litres: number, kw: number): number { return ((litres * 4.186 * 75) / 3600 / kw) * 60; }

export type SurveySection = 'school' | 'cookers' | 'cooking' | 'loads' | 'fuel' | 'power' | 'space';
export interface SurveyIssue { section: SurveySection; text: string; /** true: sizing cannot start without it */ blocks: boolean }

export function surveyIssues(s: KitchenSurvey): SurveyIssue[] {
  const out: SurveyIssue[] = [];
  const need = (section: SurveySection, ok: unknown, text: string, blocks = false) => { if (!ok) out.push({ section, text, blocks }); };
  const { school: sc, power: pw, space: sp, fuel: f } = s;
  need('school', sc.name.trim(), 'School name', true);
  need('school', s.lat != null && s.lon != null, 'School location', true);
  need('school', sc.type, 'Day or boarding'); need('school', sc.learners, 'Number of learners');
  need('school', sc.contact && sc.phone, 'Contact person and phone'); need('school', s.surveyor, 'Name of the person doing the survey');
  if (sc.boarders != null && sc.learners != null && sc.boarders > sc.learners) out.push({ section: 'school', text: 'There are more boarders than learners', blocks: false });

  need('cookers', s.cookers.length, 'At least one cooker', true);
  s.cookers.forEach((k, i) => {
    const n = k.name || `Cooker ${i + 1}`;
    need('cookers', k.kw, `${n}: power rating in kW`, true); need('cookers', k.litres, `${n}: size in litres`); need('cookers', k.phase, `${n}: single or three phase`);
  });

  need('cooking', s.cooking.length, 'At least one dish', true);
  s.cooking.forEach((c, i) => {
    const n = c.dish || `Dish ${i + 1}`, k = cookerOf(s, c);
    need('cooking', k, `${n}: which cooker is used`, true);
    need('cooking', startMinute(c.start) != null, `${n}: start time`, true);
    need('cooking', c.heatMin, `${n}: minutes at full power`, true);
    need('cooking', c.simmerMin != null, `${n}: simmering minutes (0 if none)`, true);
    if (c.simmerMin) need('cooking', c.simmerPct, `${n}: simmering power`, true);
    need('cooking', c.days.some(Boolean), `${n}: days it is cooked`, true);
    need('cooking', c.people, `${n}: number of people served`);
    if ((c.heatMin ?? 0) + (c.simmerMin ?? 0) > 1440) out.push({ section: 'cooking', text: `${n}: cooking takes longer than a day`, blocks: true });
    if (!k) return;
    if (c.units > k.qty) out.push({ section: 'cooking', text: `${n}: uses ${c.units} of ${k.name || 'a cooker'}, but there ${k.qty === 1 ? 'is' : 'are'} only ${k.qty}`, blocks: false });
    if (c.litres && k.litres && c.litres > k.litres) out.push({ section: 'cooking', text: `${n}: ${c.litres} litres does not fit a ${k.litres} litre cooker`, blocks: false });
    if (k.kind === 'boil' && c.litres && k.kw && c.heatMin && c.heatMin < minHeatMinutes(c.litres, k.kw)) out.push({ section: 'cooking', text: `${n}: ${c.heatMin} minutes is too short to boil ${c.litres} litres with ${k.kw} kW`, blocks: false });
  });
  for (const k of s.cookers) {
    const clash = WEEKDAYS.findIndex((_, d) => {
      const use = new Array<number>(1440).fill(0);
      for (const c of s.cooking) if (c.cookerId === k.id && c.days[d]) for (const ph of phases(c)) for (let i = 0; i < Math.min(ph.minutes, 1440); i++) use[(ph.start + i) % 1440] += Math.min(c.units, k.qty);
      return Math.max(...use) > k.qty;
    });
    if (clash >= 0) out.push({ section: 'cooking', text: `${k.name || 'A cooker'} is used for two dishes at the same time on ${WEEKDAYS[clash]}`, blocks: false });
  }

  s.loads.forEach((l, i) => need('loads', l.qty && l.watts, `${l.name || `Load ${i + 1}`}: quantity and watts`, true));
  need('fuel', f.type, 'Fuel used now'); if (f.type && f.type !== 'None') need('fuel', f.costPerTerm != null, 'Fuel cost per term');
  need('power', pw.grid, 'Whether the school has KPLC power'); need('power', pw.system, 'Type of solar system wanted');
  if (pw.grid === 'yes') { need('power', pw.phase, 'Supply phase'); need('power', pw.mainBreakerA, 'Main breaker rating'); }
  if (pw.phase === 'single' && s.cookers.some(k => k.phase === 'three')) out.push({ section: 'power', text: 'The supply is single phase but a cooker needs three phase', blocks: false });
  if (pw.grid === 'no' && pw.system === 'grid-tie') out.push({ section: 'power', text: 'Grid-tie needs a KPLC connection', blocks: false });
  need('space', sp.mounting, 'Panels on the roof or on the ground', true);
  need('space', sp.lengthM && sp.widthM, 'Space for panels (length and width)');
  if (sp.mounting === 'roof') { need('space', sp.pitch != null, 'Roof slope'); need('space', sp.bearing != null, 'Direction the roof faces'); need('space', sp.condition, 'Roof condition'); }
  need('space', sp.doorM, 'Kitchen door width'); need('space', sp.floorM2, 'Free kitchen floor space');
  // CLASP "Making the Switch": a 300 litre unit needs 4 m² of floor and a door at least 1 m wide
  if (s.cookers.some(k => k.status === 'planned' && (k.litres ?? 0) >= 300)) {
    if (sp.doorM != null && sp.doorM < 1) out.push({ section: 'space', text: 'The door is under 1 m, too narrow for a cooker of 300 litres or more', blocks: false });
    if (sp.floorM2 != null && sp.floorM2 < 4) out.push({ section: 'space', text: 'Under 4 m² of floor, too little for a cooker of 300 litres or more', blocks: false });
  }
  return out;
}

const surveyKey = (s: KitchenSurvey) => { const { applied: _, ...rest } = s; return JSON.stringify(rest); };
/** True when the answers changed after they were last sent to the sizing steps. */
export const surveyChanged = (s: KitchenSurvey) => !!s.applied && s.applied.key !== surveyKey(s);

/** The project fields the survey fills in. Lines the designer added to the schedule by hand are kept. */
export function applySurvey(p: Project, s: KitchenSurvey): Partial<Project> {
  const stop = surveyIssues(s).filter(i => i.blocks);
  if (stop.length) throw new Error(`The survey is not complete: ${stop[0].text}`);
  const d = surveyDesignDay(s), { school: sc, power: pw, space: sp } = s;
  const phase = s.cookers.some(k => k.phase === 'three') ? 'three' : pw.phase || (s.cookers.every(k => k.phase === 'single') ? 'single' : '');
  const newPhase = !!phase && phase !== p.inverterPhase, systemType = pw.system ? (pw.system === 'grid-tie' ? 'grid-tie' as const : 'hybrid' as const) : undefined;
  const newSystem = !!systemType && systemType !== (p.systemType ?? 'hybrid');
  return {
    name: sc.name.trim(), siteName: [sc.place, sc.county].filter(Boolean).join(', ') || p.siteName, lat: s.lat!, lon: s.lon!, mounting: sp.mounting,
    ...(sp.pitch != null ? { tilt: sp.pitch } : {}), ...(sp.bearing != null ? { bearing: sp.bearing } : {}),
    schedule: [...surveySchedule(s, d.day), ...p.schedule.filter(l => !l.id.startsWith(SURVEY_LINE))], loadMode: 'schedule',
    ...(newPhase ? { inverterPhase: phase } : {}), ...(newSystem ? { systemType } : {}),
    ...(newPhase || newSystem ? { inverterModelId: null, inverterCount: null } : {}), // the old pick may not suit, as when they are changed by hand
    client: { ...p.client, name: sc.name.trim(), ...(sc.contact ? { contact: sc.contact } : {}), ...(sc.phone ? { phone: sc.phone } : {}), ...(sc.email ? { email: sc.email } : {}) },
    survey: { ...s, applied: { at: new Date().toISOString(), key: surveyKey(s), peakKw: d.peakKw, day: d.day } }
  };
}
