import { useEffect, useMemo, useRef, useState } from 'react';
import {
  newKitchenSurvey, surveyIssues, surveyWeek, surveyDesignDay, surveyChanged, applySurvey, minHeatMinutes, WEEKDAYS, SURVEY_PHOTOS, SURVEY_LINE,
  type Project, type KitchenSurvey, type SurveySection, type Cooker, type CookSession, type OtherLoad, type Days
} from '@solarsage/engine';
import { Field, Kpi } from './ui';
import { SiteMap } from './SiteMap';
import { EChart, loadDayOption, HOURS } from './charts';

const TABS: [SurveySection | 'review', string][] = [['school', 'School'], ['cookers', 'Cookers'], ['cooking', 'Cooking'], ['loads', 'Other loads'], ['fuel', 'Fuel now'], ['power', 'Power supply'], ['space', 'Roof and space'], ['review', 'Review']];
const COUNTIES = 'Baringo,Bomet,Bungoma,Busia,Elgeyo-Marakwet,Embu,Garissa,Homa Bay,Isiolo,Kajiado,Kakamega,Kericho,Kiambu,Kilifi,Kirinyaga,Kisii,Kisumu,Kitui,Kwale,Laikipia,Lamu,Machakos,Makueni,Mandera,Marsabit,Meru,Migori,Mombasa,Murang\'a,Nairobi,Nakuru,Nandi,Narok,Nyamira,Nyandarua,Nyeri,Samburu,Siaya,Taita-Taveta,Tana River,Tharaka-Nithi,Trans Nzoia,Turkana,Uasin Gishu,Vihiga,Wajir,West Pokot'.split(',');
const DISHES = ['Tea', 'Porridge', 'Githeri', 'Ugali', 'Rice', 'Beans', 'Cabbage', 'Stew', 'Mandazi'];
const LOADS = ['Kitchen lights', 'Security lights', 'Extractor fan', 'Fridge', 'Water pump'];
const ECOBORA_LITRES = [50, 100, 200, 250, 300, 600];
const KES = (v: number) => `KES ${v.toLocaleString('en-KE', { maximumFractionDigits: 0 })}`;
const f1 = (v: number) => v.toLocaleString('en-KE', { minimumFractionDigits: 1, maximumFractionDigits: 1 });
const mins = (m: number) => { const t = Math.ceil(m), h = Math.floor(t / 60), r = t % 60; return h ? `${h} h${r ? ` ${r} min` : ''}` : `${r} min`; };

function Num({ label, unit, v, on, step }: { label: string; unit?: string; v: number | null; on: (v: number | null) => void; step?: string }) {
  return <Field label={label} unit={unit}><input type="number" inputMode="decimal" min="0" step={step ?? 'any'} value={v ?? ''} onChange={e => { const n = parseFloat(e.target.value); on(Number.isFinite(n) ? Math.max(0, n) : null); }} /></Field>;
}
function Text({ label, v, on, type, list, ph }: { label: string; v: string; on: (v: string) => void; type?: string; list?: string; ph?: string }) {
  return <Field label={label}><input type={type ?? 'text'} list={list} placeholder={ph} value={v} onChange={e => on(e.target.value)} /></Field>;
}
/** One-tap answers; tapping the chosen one again clears it. */
function Pick<T extends string>({ label, v, on, opts }: { label: string; v: T | ''; on: (v: T | '') => void; opts: [T, string][] }) {
  return <div className="field pick1" role="group" aria-label={label}><span>{label}</span><div className="opts">{opts.map(([k, t]) => <button type="button" key={k} aria-pressed={v === k} onClick={() => on(v === k ? '' : k)}>{t}</button>)}</div></div>;
}
function DayPick({ v, on }: { v: Days; on: (v: Days) => void }) {
  return <div className="field pick1" role="group" aria-label="Days"><span>Days</span><div className="opts days">{WEEKDAYS.map((d, i) => <button type="button" key={d} aria-label={d} aria-pressed={v[i]} onClick={() => on(v.map((x, j) => (j === i ? !x : x)))}>{d.slice(0, 2)}</button>)}</div></div>;
}
const YES_NO: ['yes' | 'no', string][] = [['yes', 'Yes'], ['no', 'No']];

export function SurveyStep({ p, update, toLoad }: { p: Project; update: (x: Partial<Project>) => void; toLoad: () => void }) {
  const s = p.survey;
  if (!s) return (
    <section className="load"><div className="card survey-start">
      <div className="card-h"><h2>Site survey</h2></div>
      <p>Collect everything the sizing needs in one visit. Answers save on this device as you type, so the form works without a signal.</p>
      <div className="formcard"><div><b>Ecobora Co. Ltd: school kitchen</b><span>Solar electric cooking. Cookers, daily menu, present fuel, power supply and roof.</span></div>
        <button className="pri" onClick={() => {
          const n = newKitchenSurvey(), fresh = newDefaults(p);
          update({ survey: fresh ? n : { ...n, lat: p.lat, lon: p.lon, school: { ...n.school, name: p.client?.name || p.name } } });
        }}>Start survey</button></div>
    </div></section>
  );
  return <Form p={p} s={s} update={update} toLoad={toLoad} />;
}
/** Untouched Nairobi starting point: do not present it as the school's location. */
const newDefaults = (p: Project) => p.lat === -1.2921 && p.lon === 36.8219;

function Form({ p, s, update, toLoad }: { p: Project; s: KitchenSurvey; update: (x: Partial<Project>) => void; toLoad: () => void }) {
  const [tab, setTab] = useState<SurveySection | 'review'>('school');
  const [geo, setGeo] = useState('');
  const set = (x: Partial<KitchenSurvey>) => update({ survey: { ...s, ...x } });
  const issues = useMemo(() => surveyIssues(s), [s]);
  const week = useMemo(() => surveyWeek(s), [s]);
  const d = surveyDesignDay(s, week);
  const chart = useMemo(() => loadDayOption(d.hourly, null, '', 'bars'), [d.hourly.join()]); // eslint-disable-line react-hooks/exhaustive-deps
  const blocks = issues.filter(i => i.blocks), later = issues.filter(i => !i.blocks);
  const left = (t: string) => issues.filter(i => i.section === t).length;
  const idx = TABS.findIndex(t => t[0] === tab);
  const tabs = useRef<HTMLElement>(null);
  useEffect(() => { const n = tabs.current, b = n?.querySelector<HTMLElement>('[aria-current]'); if (n && b) n.scrollLeft = b.offsetLeft - n.offsetLeft - 12; }, [tab]); // keep the open section's tab in sight
  const open = (t: SurveySection | 'review') => { setTab(t); window.scrollTo({ top: 0 }); };
  const school = (x: Partial<KitchenSurvey['school']>) => set({ school: { ...s.school, ...x } });
  const fuel = (x: Partial<KitchenSurvey['fuel']>) => set({ fuel: { ...s.fuel, ...x } });
  const power = (x: Partial<KitchenSurvey['power']>) => set({ power: { ...s.power, ...x } });
  const space = (x: Partial<KitchenSurvey['space']>) => set({ space: { ...s.space, ...x } });
  const cooker = (id: string, x: Partial<Cooker>) => set({ cookers: s.cookers.map(k => (k.id === id ? { ...k, ...x } : k)) });
  const cook = (id: string, x: Partial<CookSession>) => set({ cooking: s.cooking.map(c => (c.id === id ? { ...c, ...x } : c)) });
  const load = (id: string, x: Partial<OtherLoad>) => set({ loads: s.loads.map(l => (l.id === id ? { ...l, ...x } : l)) });
  const usualDays = (): Days => WEEKDAYS.map((_, i) => i < 5 || s.school.type === 'boarding' || s.school.type === 'mixed');
  const addCooker = () => set({ cookers: [...s.cookers, { id: crypto.randomUUID(), name: `Cooker ${s.cookers.length + 1}`, kind: 'boil', litres: null, kw: null, qty: 1, phase: '', status: 'planned' }] });
  const addCook = (dish: string) => set({ cooking: [...s.cooking, { id: crypto.randomUUID(), meal: '', dish, people: null, cookerId: s.cookers.length === 1 ? s.cookers[0].id : '', units: 1, litres: null, start: '', heatMin: null, simmerMin: null, simmerPct: null, days: usualDays() }] });
  const addLoad = (name: string) => set({ loads: [...s.loads, { id: crypto.randomUUID(), name, qty: 1, watts: null, startHour: /security/i.test(name) ? 18 : /fridge/i.test(name) ? 0 : 6, endHour: /security/i.test(name) ? 5 : /fridge/i.test(name) ? 23 : 14, duty: 100, days: new Array(7).fill(true) }] });
  const locate = () => {
    if (!navigator.geolocation) return setGeo('This device does not share its location. Tap the map instead.');
    setGeo('Finding this place…');
    navigator.geolocation.getCurrentPosition(q => { set({ lat: +q.coords.latitude.toFixed(5), lon: +q.coords.longitude.toFixed(5) }); setGeo(`Location set, accurate to about ${Math.round(q.coords.accuracy)} m.`); },
      e => setGeo(`Location not available: ${e.message}. Tap the map or type the coordinates.`), { enableHighAccuracy: true, timeout: 20000 });
  };
  const changed = surveyChanged(s), used = !!s.applied && !changed;
  const kept = p.schedule.filter(l => !l.id.startsWith(SURVEY_LINE)).length;
  const yearly = s.fuel.costPerTerm != null && s.school.termsPerYear ? s.fuel.costPerTerm * s.school.termsPerYear : null;

  return (
    <section className="load survey">
      <div className="survey-h"><div><h2>{s.school.name || 'School kitchen survey'}</h2><span>Ecobora Co. Ltd · solar electric cooking</span></div>
        <span className={`pill ${used ? 'ok' : blocks.length ? '' : 'ready'}`}>{used ? 'Used for sizing' : blocks.length ? `${blocks.length} needed for sizing` : changed ? 'Changed since sizing' : 'Ready for sizing'}</span></div>
      <nav ref={tabs} className="stabs" aria-label="Survey sections">{TABS.map(([k, t]) => {
        const n = k === 'review' ? 0 : left(k), done = k !== 'review' && n === 0;
        return <button key={k} aria-current={tab === k ? 'step' : undefined} onClick={() => open(k)}>{t}{done ? <i className="ok" aria-label="complete">✓</i> : n > 0 && <i aria-label={`${n} to fill`}>{n}</i>}</button>;
      })}</nav>

      <div className="card">
        {tab === 'school' && <>
          <h3>The school</h3>
          <div className="f4">
            <Text label="School name" v={s.school.name} on={v => school({ name: v })} />
            <Text label="County" v={s.school.county} list="counties" on={v => school({ county: v })} />
            <Text label="Town or sub-county" v={s.school.place} on={v => school({ place: v })} />
            <datalist id="counties">{COUNTIES.map(c => <option key={c} value={c} />)}</datalist>
          </div>
          <Pick label="School type" v={s.school.type} on={v => school({ type: v })} opts={[['day', 'Day'], ['boarding', 'Boarding'], ['mixed', 'Day and boarding']]} />
          <div className="f4">
            <Num label="Learners" v={s.school.learners} on={v => school({ learners: v })} step="1" />
            {s.school.type !== 'day' && <Num label="Of these, boarders" v={s.school.boarders} on={v => school({ boarders: v })} step="1" />}
            <Num label="Staff who eat at school" v={s.school.staff} on={v => school({ staff: v })} step="1" />
            <Num label="Terms per year" v={s.school.termsPerYear} on={v => school({ termsPerYear: v })} step="1" />
          </div>
          <h3>Location</h3>
          <SiteMap lat={s.lat ?? NaN} lon={s.lon ?? NaN} onPick={(lat, lon) => set({ lat, lon })} />
          <div className="row"><button onClick={locate}>Use my location</button><span className="hint" role="status">{geo || 'Stand near the kitchen, or tap the map.'}</span></div>
          <div className="f2">
            <Field label="Latitude" unit="°"><input type="number" step="any" value={s.lat ?? ''} onChange={e => { const v = parseFloat(e.target.value); set({ lat: Number.isFinite(v) ? v : null }); }} /></Field>
            <Field label="Longitude" unit="°"><input type="number" step="any" value={s.lon ?? ''} onChange={e => { const v = parseFloat(e.target.value); set({ lon: Number.isFinite(v) ? v : null }); }} /></Field>
          </div>
          <h3>People</h3>
          <div className="f4">
            <Text label="Contact person" v={s.school.contact} on={v => school({ contact: v })} />
            <Text label="Their role" ph="e.g. Principal, bursar" v={s.school.role} on={v => school({ role: v })} />
            <Text label="Phone" type="tel" v={s.school.phone} on={v => school({ phone: v })} />
            <Text label="Email" type="email" v={s.school.email} on={v => school({ email: v })} />
            <Text label="Survey done by" v={s.surveyor} on={v => set({ surveyor: v })} />
            <Text label="Survey date" type="date" v={s.date} on={v => set({ date: v })} />
          </div>
        </>}

        {tab === 'cookers' && <>
          <h3>Electric cookers</h3>
          <p className="hint">List each size once, both the cookers to be installed and any electric ones already there. Take the kW from the nameplate or Ecobora's specification.</p>
          {s.cookers.map((k, i) => <div className="item" key={k.id}>
            <div className="item-h"><b>{k.name || `Cooker ${i + 1}`}</b><button className="link" onClick={() => set({ cookers: s.cookers.filter(x => x.id !== k.id) })}>Remove</button></div>
            <div className="f4">
              <Text label="Name" v={k.name} on={v => cooker(k.id, { name: v })} />
              <Num label="How many" v={k.qty} on={v => cooker(k.id, { qty: Math.round(v ?? 0) })} step="1" />
              <Field label="Size" unit="L"><input type="number" inputMode="decimal" min="0" list="litres" value={k.litres ?? ''} onChange={e => { const v = parseFloat(e.target.value); cooker(k.id, { litres: Number.isFinite(v) ? v : null }); }} /></Field>
              <Num label="Power, each" unit="kW" v={k.kw} on={v => cooker(k.id, { kw: v })} />
            </div>
            <div className="picks">
              <Pick label="Used for" v={k.kind} on={v => v && cooker(k.id, { kind: v })} opts={[['boil', 'Boiling'], ['fry', 'Frying'], ['steam', 'Steaming']]} />
              <Pick label="Connection" v={k.phase} on={v => cooker(k.id, { phase: v })} opts={[['single', 'Single phase'], ['three', 'Three phase']]} />
              <Pick label="Status" v={k.status} on={v => v && cooker(k.id, { status: v })} opts={[['planned', 'To be installed'], ['existing', 'Already there']]} />
            </div>
          </div>)}
          <datalist id="litres">{ECOBORA_LITRES.map(l => <option key={l} value={l} />)}</datalist>
          <button className={s.cookers.length ? '' : 'pri'} onClick={addCooker}>Add cooker</button>
        </>}

        {tab === 'cooking' && <>
          <h3>What is cooked, and when</h3>
          <p className="hint">Add every dish, including tea and porridge. If the menu changes by day, tick only the days each dish is cooked.</p>
          {!s.cookers.length && <div className="check warn"><b>Add the cookers first</b><p>Each dish needs a cooker. <button className="link" onClick={() => open('cookers')}>Go to cookers</button></p></div>}
          {s.cooking.map((c, i) => {
            const k = s.cookers.find(x => x.id === c.cookerId);
            const least = k?.kind === 'boil' && k.kw && c.litres ? minHeatMinutes(c.litres, k.kw) : null;
            return <div className="item" key={c.id}>
              <div className="item-h"><b>{c.dish || `Dish ${i + 1}`}</b><span className="row"><button className="link" onClick={() => set({ cooking: [...s.cooking.slice(0, i + 1), { ...c, id: crypto.randomUUID() }, ...s.cooking.slice(i + 1)] })}>Copy</button><button className="link" onClick={() => set({ cooking: s.cooking.filter(x => x.id !== c.id) })}>Remove</button></span></div>
              <div className="f4">
                <Text label="Dish" v={c.dish} on={v => cook(c.id, { dish: v })} />
                <Field label="Meal"><select value={c.meal} onChange={e => cook(c.id, { meal: e.target.value })}><option value="">Choose</option>{['Breakfast', 'Tea break', 'Lunch', 'Supper'].map(m => <option key={m}>{m}</option>)}</select></Field>
                <Num label="People served" v={c.people} on={v => cook(c.id, { people: v })} step="1" />
                <Field label="Cooker"><select value={c.cookerId} onChange={e => cook(c.id, { cookerId: e.target.value })}><option value="">Choose</option>{s.cookers.map(x => <option key={x.id} value={x.id}>{x.name}</option>)}</select></Field>
                {(k?.qty ?? 1) > 1 && <Num label={`How many of the ${k!.qty}`} v={c.units} on={v => cook(c.id, { units: Math.round(v ?? 0) })} step="1" />}
                <Num label="Filled to, each cooker" unit="L" v={c.litres} on={v => cook(c.id, { litres: v })} />
                <Text label="Switched on at" type="time" v={c.start} on={v => cook(c.id, { start: v })} />
                <Num label="Full power for" unit="min" v={c.heatMin} on={v => cook(c.id, { heatMin: v == null ? null : Math.round(v) })} step="1" />
                <Num label="Then simmers for" unit="min" v={c.simmerMin} on={v => cook(c.id, { simmerMin: v == null ? null : Math.round(v) })} step="1" />
                {!!c.simmerMin && <Field label="Simmering power"><select value={c.simmerPct ?? ''} onChange={e => cook(c.id, { simmerPct: e.target.value ? +e.target.value : null })}><option value="">Choose</option>{[10, 20, 30, 40, 50, 60, 70, 80, 90, 100].map(x => <option key={x} value={x}>{x}% of full</option>)}</select></Field>}
              </div>
              {least != null && <p className={`hint${c.heatMin && c.heatMin < least ? ' warn' : ''}`}>{c.heatMin && c.heatMin < least ? 'Too short: ' : ''}{k!.kw} kW needs at least {mins(least)} to boil {c.litres} litres, and longer in practice.</p>}
              <DayPick v={c.days} on={v => cook(c.id, { days: v })} />
            </div>;
          })}
          <div className="row"><span className="hint">Add a dish:</span>{DISHES.map(x => <button key={x} className="chip" onClick={() => addCook(x)}>+ {x}</button>)}<button className="chip" onClick={() => addCook('')}>+ Other</button></div>
        </>}

        {tab === 'loads' && <>
          <h3>Other equipment on the solar system</h3>
          <p className="hint">Only what the solar system will also power. Leave this empty if it runs the cookers alone.</p>
          {s.loads.map((l, i) => <div className="item" key={l.id}>
            <div className="item-h"><b>{l.name || `Load ${i + 1}`}</b><button className="link" onClick={() => set({ loads: s.loads.filter(x => x.id !== l.id) })}>Remove</button></div>
            <div className="f4">
              <Text label="Name" v={l.name} on={v => load(l.id, { name: v })} />
              <Num label="How many" v={l.qty} on={v => load(l.id, { qty: v })} step="1" />
              <Num label="Power, each" unit="W" v={l.watts} on={v => load(l.id, { watts: v })} />
              <Field label="On from"><select value={l.startHour} onChange={e => load(l.id, { startHour: +e.target.value })}>{HOURS.map((t, h) => <option key={h} value={h}>{t}</option>)}</select></Field>
              <Field label="Last hour on"><select value={l.endHour} onChange={e => load(l.id, { endHour: +e.target.value })}>{HOURS.map((t, h) => <option key={h} value={h}>{t}</option>)}</select></Field>
              <Num label="Share of that time running" unit="%" v={l.duty} on={v => load(l.id, { duty: Math.min(100, v ?? 100) })} />
            </div>
            <DayPick v={l.days} on={v => load(l.id, { days: v })} />
          </div>)}
          <div className="row"><span className="hint">Add:</span>{LOADS.map(x => <button key={x} className="chip" onClick={() => addLoad(x)}>+ {x}</button>)}<button className="chip" onClick={() => addLoad('')}>+ Other</button></div>
        </>}

        {tab === 'fuel' && <>
          <h3>Cooking fuel used now</h3>
          <div className="f4">
            <Field label="Main fuel"><select value={s.fuel.type} onChange={e => fuel({ type: e.target.value })}><option value="">Choose</option>{['Firewood', 'Charcoal', 'LPG', 'Briquettes', 'Biogas', 'KPLC electricity', 'Diesel or kerosene', 'None'].map(x => <option key={x}>{x}</option>)}</select></Field>
            <Num label="Used per term" v={s.fuel.qtyPerTerm} on={v => fuel({ qtyPerTerm: v })} />
            <Field label="Measured in"><select value={s.fuel.unit} onChange={e => fuel({ unit: e.target.value })}><option value="">Choose</option>{['tonnes', 'kg', 'lorries', 'bags', 'cylinders', 'litres', 'kWh'].map(x => <option key={x}>{x}</option>)}</select></Field>
            <Num label="Cost per term" unit="KES" v={s.fuel.costPerTerm} on={v => fuel({ costPerTerm: v })} />
          </div>
          {yearly != null && <p className="hint">About <b>{KES(yearly)}</b> a year over {s.school.termsPerYear} terms.</p>}
          <label className="field"><span>Other fuels, smoke or kitchen problems</span><textarea rows={3} value={s.fuel.notes} onChange={e => fuel({ notes: e.target.value })} /></label>
        </>}

        {tab === 'power' && <>
          <h3>Electricity at the school</h3>
          <div className="picks">
            <Pick label="Connected to KPLC" v={s.power.grid} on={v => power({ grid: v })} opts={YES_NO} />
            {s.power.grid === 'yes' && <Pick label="Supply" v={s.power.phase} on={v => power({ phase: v })} opts={[['single', 'Single phase'], ['three', 'Three phase']]} />}
          </div>
          <div className="f4">
            {s.power.grid === 'yes' && <>
              <Num label="Voltage measured" unit="V" v={s.power.volts} on={v => power({ volts: v })} />
              <Num label="Main breaker" unit="A" v={s.power.mainBreakerA} on={v => power({ mainBreakerA: v })} />
              <Num label="Power cuts per week" unit="h" v={s.power.outageHoursPerWeek} on={v => power({ outageHoursPerWeek: v })} />
              <Num label="Electricity bill per month" unit="KES" v={s.power.billPerMonth} on={v => power({ billPerMonth: v })} />
            </>}
            <Num label="Generator, if any" unit="kVA" v={s.power.generatorKva} on={v => power({ generatorKva: v })} />
            <Num label="Main board to kitchen" unit="m" v={s.power.toKitchenM} on={v => power({ toKitchenM: v })} />
          </div>
          <div className="picks">
            <Pick label="Earthing in place" v={s.power.earthing} on={v => power({ earthing: v })} opts={[['yes', 'Yes'], ['no', 'No'], ['unsure', 'Not sure']]} />
            <Pick label="Solar system wanted" v={s.power.system} on={v => power({ system: v })} opts={[['off-grid', 'Off-grid'], ['hybrid', 'Hybrid: solar, battery and KPLC'], ['grid-tie', 'Solar and KPLC, no battery']]} />
          </div>
          <label className="field"><span>Notes on wiring and supply</span><textarea rows={3} value={s.power.notes} onChange={e => power({ notes: e.target.value })} /></label>
        </>}

        {tab === 'space' && <>
          <h3>Space for the panels</h3>
          <div className="picks"><Pick label="Panels go on" v={s.space.mounting} on={v => space({ mounting: v })} opts={[['roof', 'Roof'], ['ground', 'Ground']]} />
            {s.space.mounting === 'roof' && <Pick label="Roof condition" v={s.space.condition} on={v => space({ condition: v })} opts={[['good', 'Good'], ['repair', 'Needs repair'], ['poor', 'Poor']]} />}</div>
          <div className="f4">
            {s.space.mounting === 'roof' && <Field label="Roof type"><select value={s.space.roofType} onChange={e => space({ roofType: e.target.value })}><option value="">Choose</option>{['Iron sheets (mabati)', 'Tiles', 'Concrete slab', 'Asbestos', 'Thatch', 'Other'].map(x => <option key={x}>{x}</option>)}</select></Field>}
            <Num label="Usable length" unit="m" v={s.space.lengthM} on={v => space({ lengthM: v })} />
            <Num label="Usable width" unit="m" v={s.space.widthM} on={v => space({ widthM: v })} />
            <Num label={s.space.mounting === 'ground' ? 'Panel tilt' : 'Roof slope'} unit="°" v={s.space.pitch} on={v => space({ pitch: v == null ? null : Math.min(90, v) })} />
            <Field label="Faces"><select value={s.space.bearing ?? ''} onChange={e => space({ bearing: e.target.value === '' ? null : +e.target.value })}><option value="">Choose</option>{['North', 'North-east', 'East', 'South-east', 'South', 'South-west', 'West', 'North-west'].map((t, i) => <option key={t} value={i * 45}>{t}</option>)}{s.space.bearing != null && s.space.bearing % 45 !== 0 && <option value={s.space.bearing}>{s.space.bearing}°</option>}</select></Field>
            <Num label="Panels to inverter" unit="m" v={s.space.toInverterM} on={v => space({ toInverterM: v })} />
          </div>
          {s.space.lengthM && s.space.widthM ? <p className="hint">{f1(s.space.lengthM * s.space.widthM)} m² measured.</p> : null}
          <label className="field"><span>Trees or buildings that shade it, and at what time</span><textarea rows={2} value={s.space.shading} onChange={e => space({ shading: e.target.value })} /></label>
          <h3>Kitchen and equipment room</h3>
          <div className="picks">
            <Pick label="Dry, lockable room for inverter and batteries" v={s.space.inverterRoom} on={v => space({ inverterRoom: v })} opts={YES_NO} />
            <Pick label="Running water in the kitchen" v={s.space.water} on={v => space({ water: v })} opts={YES_NO} />
          </div>
          <div className="f4">
            <Num label="Kitchen door width" unit="m" v={s.space.doorM} on={v => space({ doorM: v })} />
            <Num label="Free kitchen floor" unit="m²" v={s.space.floorM2} on={v => space({ floorM2: v })} />
          </div>
          <label className="field"><span>Notes</span><textarea rows={2} value={s.space.notes} onChange={e => space({ notes: e.target.value })} /></label>
          <h3>Photos to take before leaving</h3>
          <p className="hint">Take these with your phone camera and tick them off. The photos stay in your phone's gallery.</p>
          <div className="photos">{SURVEY_PHOTOS.map(([k, t]) => <label key={k} className="toggle"><input type="checkbox" checked={!!s.photos[k]} onChange={e => set({ photos: { ...s.photos, [k]: e.target.checked } })} /> {t}</label>)}</div>
        </>}

        {tab === 'review' && <>
          <div className="kpis">
            <Kpi accent value={f1(d.kwh)} unit="kWh" label={`Energy on ${WEEKDAYS[d.day]}`} />
            <Kpi value={f1(d.peakKw)} unit="kW" label="Highest power drawn at one moment" />
            <Kpi value={s.school.learners?.toLocaleString('en-KE') ?? '–'} label="Learners" />
            <Kpi value={yearly != null ? KES(yearly) : '–'} label="Fuel cost per year now" />
          </div>
          {d.kwh > 0 && <>
            <div className="chart-card"><div className="ch-h"><h3>Energy by hour, {WEEKDAYS[d.day]}</h3></div><EChart option={chart} height={260} label={`Hourly energy on ${WEEKDAYS[d.day]}`} /></div>
            <div className="field pick1" role="group" aria-label="Day to size on"><span>Day to size on</span><div className="opts">
              <button aria-pressed={s.designDay == null} onClick={() => set({ designDay: null })}>Heaviest day</button>
              {week.map(w => <button key={w.day} aria-pressed={s.designDay === w.day} disabled={!w.kwh} onClick={() => set({ designDay: w.day })}>{WEEKDAYS[w.day].slice(0, 3)} · {f1(w.kwh)} kWh</button>)}
            </div></div>
          </>}
          {blocks.length > 0 && <div className="check fail"><b>Needed before sizing</b><ul>{blocks.map((i, n) => <li key={n}><button className="link" onClick={() => open(i.section)}>{i.text}</button></li>)}</ul></div>}
          {later.length > 0 && <div className="check warn"><b>Still to collect or check</b><ul>{later.map((i, n) => <li key={n}><button className="link" onClick={() => open(i.section)}>{i.text}</button></li>)}</ul></div>}
          {used ? <div className="check ok"><b>These answers are in the sizing</b><p>The location, load, mounting and client details are filled in. <button className="link" onClick={toLoad}>See the load</button></p></div>
            : <>
              {changed && <p className="hint warn">The answers changed since they were last used. Use them again to update the sizing.</p>}
              {kept > 0 && <p className="hint">{kept} appliance{kept > 1 ? 's' : ''} already in the load schedule will be kept and added to this load.</p>}
              <button className="pri" disabled={blocks.length > 0} onClick={() => { update(applySurvey(p, s)); }}>{changed ? 'Update the sizing' : 'Use for sizing'}</button>
            </>}
        </>}
      </div>
      <div className="next">{idx > 0 && <button onClick={() => open(TABS[idx - 1][0])}>Back</button>}{idx < TABS.length - 1 && <button className="pri" onClick={() => open(TABS[idx + 1][0])}>Next: {TABS[idx + 1][1].toLowerCase()}</button>}</div>
    </section>
  );
}
