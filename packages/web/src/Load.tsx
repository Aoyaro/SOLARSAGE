import { useMemo, useRef, useState } from 'react';
import {
  scheduleToHourly, runningHours, loadStats, projectLoad, parseHourlyPaste, parseCsv, guessCsvColumns, csvToIntervals, loggerFromIntervals,
  type Project, type ScheduleLine, type LoggerDay, type CsvTable, type ReadingUnit, type LoadSource
} from '@solarsage/engine';
import { EChart, loadDayOption, dailyTotalsOption, loggedHeatmapOption, dayLabel, HOURS } from './charts';
import { Kpi, OwnerOnly, isOwner } from './ui';

type Mode = Project['loadMode'];
const MODES: [Mode, string, string][] = [
  ['schedule', 'Appliance schedule', 'List what runs and when'],
  ['hourly', 'Hourly values', 'Type or paste 24 kWh values'],
  ['logger', 'Logger file', 'Fluke, PEL, Megger, HIT or CSV']
];
const PRESETS: Omit<ScheduleLine, 'id' | 'hours'>[] = [
  { name: 'LED lights', qty: 10, watts: 12, mode: 'window', startHour: 18, endHour: 22, duty: 100 },
  { name: 'Security lights', qty: 4, watts: 30, mode: 'window', startHour: 18, endHour: 5, duty: 100 },
  { name: 'Fridge', qty: 1, watts: 150, mode: 'window', startHour: 0, endHour: 23, duty: 50 },
  { name: 'Water pump', qty: 1, watts: 750, mode: 'window', startHour: 9, endHour: 11, duty: 100 },
  { name: 'Computer', qty: 3, watts: 120, mode: 'window', startHour: 8, endHour: 17, duty: 100 },
  { name: 'Air conditioner', qty: 1, watts: 1500, mode: 'window', startHour: 12, endHour: 16, duty: 60 }
];
const INSTRUMENTS = ['Chauvin Arnoux PEL', 'Megger', 'HIT Instruments', 'Fluke (CSV export)', 'Other logger'];
const hh = (h: number) => `${String(h).padStart(2, '0')}:00`;
const fmt = (v: number, d = 2) => v.toLocaleString('en-KE', { minimumFractionDigits: d, maximumFractionDigits: d });

interface CsvDraft { fileName: string; table: CsvTable; timeCol: number; valueCol: number; unit: ReadingUnit; dayFirst: boolean; instrument: string }

export function LoadStep({ p, update, solar, solarName }: { p: Project; update: (x: Partial<Project>) => void; solar: number[] | null; solarName: string }) {
  const [view, setView] = useState<Mode>(p.loadMode);
  const [err, setErr] = useState<string | null>(null);
  const [busy, setBusy] = useState<string | null>(null);
  const [csv, setCsv] = useState<CsvDraft | null>(null);
  const [paste, setPaste] = useState<string | null>(null);
  const [notes, setNotes] = useState<string[]>([]);
  const [style, setStyle] = useState<'bars' | 'curve'>(() => (localStorage.getItem('solarsage.loadStyle') === 'curve' ? 'curve' : 'bars'));
  const pickStyle = (x: 'bars' | 'curve') => { setStyle(x); try { localStorage.setItem('solarsage.loadStyle', x); } catch { /* blocked */ } };
  const fileRef = useRef<HTMLInputElement>(null);

  const { load, loadErr } = useMemo(() => {
    try { return { load: projectLoad({ ...p, loadMode: view }, scheduleToHourly), loadErr: null }; } catch (e) { return { load: new Array(24).fill(0), loadErr: (e as Error).message }; }
  }, [p, view]);
  const st = loadStats(load);
  const inUse = p.loadMode === view;
  const label = (m: Mode) => MODES.find(x => x[0] === m)![1].toLowerCase();
  const night = [18, 19, 20, 21, 22, 23, 0, 1, 2, 3, 4, 5].reduce((a, h) => a + load[h], 0);
  const chart = useMemo(() => loadDayOption(load, solar, solarName, style), [load, solar, solarName, style]);
  const src = p.loadSource;

  const setLines = (schedule: ScheduleLine[]) => update({ schedule, loadMode: 'schedule' });
  const line = (i: number, patch: Partial<ScheduleLine>) => setLines(p.schedule.map((l, j) => (j === i ? { ...l, ...patch } : l)));
  const add = (x?: Omit<ScheduleLine, 'id' | 'hours'>) => {
    const base = x ?? { name: '', qty: 1, watts: 100, mode: 'window' as const, startHour: 8, endHour: 17, duty: 100 };
    setLines([...p.schedule, { ...base, id: crypto.randomUUID(), hours: new Array(24).fill(false) }]);
  };

  const upload = async (f: File) => {
    setErr(null); setNotes([]); setCsv(null);
    try {
      const head = new Uint8Array(await f.slice(0, 8).arrayBuffer());
      const { isOleFile } = await import('@solarsage/engine/src/fluke');
      if (isOleFile(head)) {
        setBusy(`Reading ${f.name} (${(f.size / 1e6).toFixed(1)} MB) on this device…`);
        const { readFlukeFel } = await import('@solarsage/engine/src/fluke');
        const r = await readFlukeFel(await f.arrayBuffer(), f.name);
        update({ loadMode: 'logger', loadSource: r.source });
        setNotes(r.notes);
      } else {
        if (/\.(xlsx|xls)$/i.test(f.name)) throw new Error('Excel workbooks are not read yet. In Excel, use File › Save As › CSV, then upload the CSV.');
        const table = parseCsv(await f.text());
        const g = guessCsvColumns(table);
        const name = f.name.toLowerCase();
        const instrument = /pel/.test(name) ? INSTRUMENTS[0] : /megger|mpq|mdp/.test(name) ? INSTRUMENTS[1] : /hit/.test(name) ? INSTRUMENTS[2] : /fluke/.test(name) ? INSTRUMENTS[3] : INSTRUMENTS[4];
        setCsv({ fileName: f.name, table, ...g, dayFirst: true, instrument });
      }
    } catch (e) { setErr((e as Error).message); }
    finally { setBusy(null); }
  };

  const csvPreview = useMemo(() => {
    if (!csv) return null;
    try {
      const r = csvToIntervals(csv.table, csv);
      const s = loggerFromIntervals(r.rows, { kind: 'csv', fileName: csv.fileName, instrument: csv.instrument, sourceStream: `${csv.table.header[csv.valueCol]} (${csv.unit}${r.cumulative ? ', meter register: differences used' : ''})` });
      return { s, r, err: null };
    } catch (e) { return { s: null, r: null, err: (e as Error).message }; }
  }, [csv]);

  return (
    <section className="load">
      <div className="card">
        <div className="card-h"><h2>Load <small>Energy used in each hour of the design day, Nairobi time</small></h2><span className="tag">Step 3</span></div>

        <div className="modes" role="tablist" aria-label="How the load is entered">
          {MODES.map(([m, t, s]) => (
            <button key={m} role="tab" aria-selected={view === m} onClick={() => setView(m)}><b>{t}{p.loadMode === m && <i className="inuse">In use</i>}</b><span>{s}</span></button>
          ))}
        </div>

        {!inUse && (
          <div className="notes inline"><p>The design uses the <b>{label(p.loadMode)}</b> load. You are looking at the {label(view)} load.</p>
            {!loadErr && st.totalKwh > 0 && <button className="pri sm" onClick={() => update({ loadMode: view })}>Use this load instead</button>}</div>
        )}
        {loadErr && (view === 'logger' && !src ? <p className="hint">Upload a logger file below to see the load.</p> : <div className="alert">{loadErr}</div>)}

        <div className="kpis">
          <Kpi accent value={fmt(st.totalKwh, 1)} unit="kWh" label="Energy per day" />
          <Kpi value={fmt(st.totalKwh > 0 ? st.peakKw : 0, 2)} unit="kW" label={`Peak hourly demand, ${hh(st.peakHour)}`} />
          <Kpi value={fmt(st.averageKw, 2)} unit="kW" label={`Average demand, load factor ${fmt(st.loadFactor * 100, 0)}%`} />
          <Kpi value={fmt(night, 1)} unit="kWh" label={`At night (18:00–06:00), ${st.totalKwh > 0 ? fmt((night / st.totalKwh) * 100, 0) : 0}% of the day`} />
        </div>

        <div className="chart-card">
          <div className="ch-h"><h3>24-hour load{solar ? ' against solar' : ''}</h3><span className="hint">{solar ? `Solar: ${solarName}. Shaded hours are night (18:00–06:00).` : 'Load generation in step 2 to compare it with solar.'}</span></div>
          <div className="seg" role="group" aria-label="Chart style">
            <button aria-pressed={style === 'bars'} onClick={() => pickStyle('bars')}>Bars</button>
            <button aria-pressed={style === 'curve'} onClick={() => pickStyle('curve')}>Curve</button>
          </div>
          <EChart option={chart} height={300} label="Hourly load chart" />
        </div>
        {view === 'logger' && src?.peakKw != null && (
          <p className="hint">Highest {src.intervalSec ? `${Math.round(src.intervalSec / 60) || src.intervalSec + ' s'}-minute` : 'interval'} demand in the logged data: <b>{fmt(src.peakKw, 1)} kW</b>. Hourly values smooth out short peaks like this, which matter for the inverter surge check.</p>
        )}
      </div>

      {view === 'schedule' && (
        <div className="card">
          <div className="card-h"><h2>Appliance schedule</h2><span className="hint">Windows include both the start and end hour.<OwnerOnly> Hourly kWh = Σ qty × watts × duty ÷ 1000, for each hour the appliance runs.</OwnerOnly></span></div>
          {p.schedule.length === 0 && <div className="empty sm"><p>No appliances yet. Add one, or start from a common item below.</p></div>}
          <div className="lines">
            {p.schedule.map((l, i) => {
              const run = runningHours(l), hrs = run.filter(Boolean).length;
              const kwh = (l.qty * l.watts * (l.duty / 100) * hrs) / 1000;
              return (
                <div className="line" key={l.id}>
                  <div className="lf">
                    <label className="field grow"><span>Appliance</span><input value={l.name} placeholder="e.g. Borehole pump" onChange={e => line(i, { name: e.target.value })} /></label>
                    <label className="field n"><span>Qty</span><input type="number" min="0" value={l.qty} onChange={e => line(i, { qty: Math.max(0, +e.target.value || 0) })} /></label>
                    <label className="field n"><span>Watts each</span><input type="number" min="0" value={l.watts} onChange={e => line(i, { watts: Math.max(0, +e.target.value || 0) })} /></label>
                    <label className="field n"><span>Duty %</span><input type="number" min="0" max="100" value={l.duty} onChange={e => line(i, { duty: Math.min(100, Math.max(0, +e.target.value || 0)) })} /></label>
                    <label className="field n"><span>Runs</span>
                      <select value={l.mode} onChange={e => line(i, e.target.value === 'ticks' ? { mode: 'ticks', hours: runningHours(l) } : { mode: 'window' })}>
                        <option value="window">From–to</option><option value="ticks">Pick hours</option>
                      </select>
                    </label>
                    {l.mode === 'window' && <>
                      <label className="field n"><span>From</span><select value={l.startHour} onChange={e => line(i, { startHour: +e.target.value })}>{HOURS.map((t, h) => <option key={t} value={h}>{t}</option>)}</select></label>
                      <label className="field n"><span>To (included)</span><select value={l.endHour} onChange={e => line(i, { endHour: +e.target.value })}>{HOURS.map((t, h) => <option key={t} value={h}>{t}</option>)}</select></label>
                    </>}
                    <div className="lkwh"><b>{fmt(kwh, 2)}</b><span>kWh/day · {hrs} h</span></div>
                    <button className="sm del" aria-label={`Remove ${l.name || 'appliance'}`} onClick={() => setLines(p.schedule.filter((_, j) => j !== i))}>Remove</button>
                  </div>
                  <div className={l.mode === 'ticks' ? 'ticks edit' : 'ticks'} aria-label="Hours running">
                    {run.map((on, h) => (
                      <button key={h} className={on ? 'on' : ''} aria-pressed={on} title={hh(h)} disabled={l.mode !== 'ticks'}
                        onClick={() => { const hours = run.slice(); hours[h] = !hours[h]; line(i, { hours }); }}>{h}</button>
                    ))}
                  </div>
                </div>
              );
            })}
          </div>
          <div className="row">
            <button className="pri" onClick={() => add()}>Add appliance</button>
            <span className="hint">Common items:</span>
            {PRESETS.map(x => <button key={x.name} className="chip" onClick={() => add(x)}>+ {x.name}</button>)}
          </div>
        </div>
      )}

      {view === 'hourly' && (
        <div className="card">
          <div className="card-h"><h2>Hourly values</h2><span className="hint">kWh used in each hour, 00:00 to 23:00. Peak is worked out from these, never typed.</span></div>
          <div className="hours">
            {p.hourlyLoad.map((v, h) => (
              <label key={h} className="field"><span>{hh(h)}</span>
                <input type="number" min="0" step="0.01" value={v} onChange={e => { const a = p.hourlyLoad.slice(); a[h] = Math.max(0, +e.target.value || 0); update({ hourlyLoad: a, loadMode: 'hourly' }); }} /></label>
            ))}
          </div>
          <div className="row">
            <button onClick={() => setPaste(paste == null ? '' : null)}>{paste == null ? 'Paste 24 values' : 'Close paste'}</button>
            {(p.schedule.length > 0 || src) && <button onClick={() => {
              const from = projectLoad({ ...p, loadMode: src ? 'logger' : 'schedule' }, scheduleToHourly);
              update({ hourlyLoad: from.map(v => +v.toFixed(3)), loadMode: 'hourly' });
            }}>Copy from the {src ? 'logger' : 'appliance'} load</button>}
          </div>
          {paste != null && (
            <div className="paste">
              <textarea rows={5} value={paste} placeholder="Paste a column or row of 24 numbers from Excel" onChange={e => setPaste(e.target.value)} />
              <button className="pri" onClick={() => { try { update({ hourlyLoad: parseHourlyPaste(paste), loadMode: 'hourly' }); setPaste(null); setErr(null); } catch (e) { setErr((e as Error).message); } }}>Use these values</button>
              {err && <p className="hint warn">{err}</p>}
            </div>
          )}
        </div>
      )}

      {view === 'logger' && (
        <div className="card">
          <div className="card-h"><h2>Logger file</h2><button className="pri" onClick={() => fileRef.current?.click()}>{src ? 'Upload another file' : 'Upload logger file'}</button></div>
          <input ref={fileRef} type="file" hidden accept=".fel,.xls,.csv,.txt,.xlsx" onChange={e => { const f = e.target.files?.[0]; e.target.value = ''; if (f) upload(f); }} />
          <p className="hint">Fluke Energy Analyze project files (.fel, also when renamed .xls) are read directly. For PEL, Megger, HIT and other loggers, export the recording as CSV. The file is read on this device and is not uploaded anywhere.</p>
          {busy && <div className="loading"><div className="sun" aria-hidden="true" /><p><b>{busy}</b><br />Large Fluke files take a few seconds.</p></div>}
          {err && <div className="alert" role="alert"><b>The file could not be read.</b> {err}</div>}
          {notes.map(n => <p key={n} className="hint warn">{n}</p>)}

          {csv && (
            <div className="csvmap">
              <h3>Check the columns in {csv.fileName}</h3>
              <div className="lf">
                <label className="field"><span>Instrument</span><select value={csv.instrument} onChange={e => setCsv({ ...csv, instrument: e.target.value })}>{INSTRUMENTS.map(x => <option key={x}>{x}</option>)}</select></label>
                <label className="field"><span>Time column</span><select value={csv.timeCol} onChange={e => setCsv({ ...csv, timeCol: +e.target.value })}>{csv.table.header.map((h, c) => <option key={c} value={c}>{h || `Column ${c + 1}`}</option>)}</select></label>
                <label className="field"><span>Reading column</span><select value={csv.valueCol} onChange={e => setCsv({ ...csv, valueCol: +e.target.value })}>{csv.table.header.map((h, c) => <option key={c} value={c}>{h || `Column ${c + 1}`}</option>)}</select></label>
                <label className="field"><span>The reading is</span><select value={csv.unit} onChange={e => setCsv({ ...csv, unit: e.target.value as ReadingUnit })}>
                  <option value="W">Average power, W</option><option value="kW">Average power, kW</option><option value="Wh">Energy per interval, Wh</option><option value="kWh">Energy per interval, kWh</option></select></label>
                <label className="field"><span>Dates are written</span><select value={csv.dayFirst ? 'd' : 'm'} onChange={e => setCsv({ ...csv, dayFirst: e.target.value === 'd' })}><option value="d">Day first (31/12/2026)</option><option value="m">Month first (12/31/2026)</option></select></label>
              </div>
              <div className="tbl"><table><thead><tr>{csv.table.header.map((h, c) => <th key={c} className={c === csv.timeCol || c === csv.valueCol ? 'pick' : ''}>{h}</th>)}</tr></thead>
                <tbody>{csv.table.rows.slice(0, 4).map((r, i) => <tr key={i}>{r.map((v, c) => <td key={c} className={c === csv.timeCol || c === csv.valueCol ? 'pick' : ''}>{v}</td>)}</tr>)}</tbody></table></div>
              {csvPreview?.s ? (
                <p className="hint">{csv.table.rows.length.toLocaleString()} rows, every {fmt((csvPreview.r!.intervalSec) / 60, 0)} min, {csvPreview.s.daysLogged} days, {fmt(csvPreview.s.totalKwh!, 2)} kWh in total{csvPreview.r!.cumulative ? '. The reading only ever rises, so it is treated as a meter register and the differences are used' : ''}{csvPreview.r!.skipped ? `. ${csvPreview.r!.skipped} rows without a valid time or reading were skipped` : ''}. Times are taken as Nairobi time.</p>
              ) : <p className="hint warn">{csvPreview?.err}</p>}
              <div className="row">
                <button className="pri" disabled={!csvPreview?.s} onClick={() => { update({ loadMode: 'logger', loadSource: csvPreview!.s as LoadSource }); setCsv(null); }}>Use this data</button>
                <button onClick={() => setCsv(null)}>Cancel</button>
              </div>
            </div>
          )}

          {src && !csv && <LoggerSummary src={src} onPick={d => update({ loadSource: { ...src, selectedDay: d }, loadMode: 'logger' })} />}
          {!src && !csv && !busy && <div className="empty sm"><p>No logger data in this project yet.</p></div>}
        </div>
      )}
    </section>
  );
}

function LoggerSummary({ src, onPick }: { src: LoadSource; onPick: (d: string) => void }) {
  const days = (src.days as LoggerDay[]).filter(d => d && Array.isArray(d.hourlyKwh));
  const sel = src.selectedDay === 'peak' ? src.peakDayDate ?? null : src.selectedDay === 'average' ? null : src.selectedDay;
  const hasInterval = days.some(d => d.peakKw != null);
  const iv = src.intervalSec ? (src.intervalSec >= 60 ? `${Math.round(src.intervalSec / 60)}-min` : `${src.intervalSec}-s`) : 'interval';
  const peaks = days.map(d => {
    const hp = Math.max(...d.hourlyKwh), hAt = `${String(d.hourlyKwh.indexOf(hp)).padStart(2, '0')}:00`;
    return { date: d.date, total: d.totalKwh ?? d.hourlyKwh.reduce((a, b) => a + b, 0), hours: d.hoursCovered ?? 24, hourly: hp, hourlyAt: hAt, interval: d.peakKw, intervalAt: d.peakAt };
  });
  const totals = useMemo(() => dailyTotalsOption(peaks.map(x => ({ ...x, peak: hasInterval ? x.interval ?? 0 : x.hourly, peakAt: hasInterval ? x.intervalAt ?? '' : x.hourlyAt })), sel, src.avgKwhPerDay ?? 0,
    hasInterval ? `Peak ${iv} demand` : 'Peak hourly demand'), [src]);
  const heat = useMemo(() => loggedHeatmapOption(days.map(d => ({ date: d.date, kwh: d.hourlyKwh }))), [src]);
  const partial = days.filter(d => (d.hoursCovered ?? 24) < 24);
  const orig = (src as { originalUtcOffsetHours?: number }).originalUtcOffsetHours;
  const rows: [string, string][] = [
    ['Instrument', src.instrument ?? '–'], ['Description', src.description ?? '–'], ['File', src.fileName ?? '–'],
    ['Logged', `${src.startIso ?? '?'} to ${src.endIso ?? '?'} (${src.timezoneName ?? 'Nairobi'})`],
    ['Days logged', `${src.daysLogged ?? days.length}${partial.length ? `, of which ${partial.length} partial` : ''}`],
    ['Interval', src.intervalSec ? `${src.intervalSec >= 60 ? `${src.intervalSec / 60} min` : `${src.intervalSec} s`}` : '–'],
    ['Total energy', `${fmt(src.totalKwh ?? 0)} kWh`], ['Average day', `${fmt(src.avgKwhPerDay ?? 0)} kWh${isOwner() ? ` (total ÷ ${src.daysLogged ?? days.length} days, partial days included)` : ''}`],
    ['Peak day', src.peakDayDate ? `${dayLabel(src.peakDayDate)}, ${fmt(src.peakDayKwh ?? 0)} kWh` : '–'],
    ...(isOwner() ? [['Data used', src.sourceStream ?? '–'] as [string, string]] : [])
  ];
  return (
    <>
      <div className="seg" role="group" aria-label="Design day">
        <span className="hint">Design on:</span>
        <button aria-pressed={src.selectedDay === 'average'} onClick={() => onPick('average')}>Average day, {fmt(src.avgKwhPerDay ?? 0, 1)} kWh</button>
        <button aria-pressed={src.selectedDay === 'peak'} onClick={() => onPick('peak')}>Peak day, {fmt(src.peakDayKwh ?? 0, 1)} kWh</button>
        <select aria-label="A logged day" value={src.selectedDay !== 'average' && src.selectedDay !== 'peak' ? src.selectedDay : ''} onChange={e => e.target.value && onPick(e.target.value)}>
          <option value="">A logged day…</option>{days.map(d => <option key={d.date} value={d.date}>{dayLabel(d.date)} · {fmt(d.totalKwh ?? 0, 1)} kWh{(d.hoursCovered ?? 24) < 24 ? ` (${d.hoursCovered} h)` : ''}</option>)}
        </select>
      </div>
      {orig != null && <p className="hint warn">This recording was decoded at UTC{orig >= 0 ? '+' : ''}{orig} in the Muse app. It has been moved to Nairobi time, so each hour sits {3 - orig} h later than Muse showed.</p>}
      <div className="two">
        <div className="chart-card">
          <div className="ch-h"><h3>Energy and peak demand per day</h3><span className="hint">Tap a day to design on it. Pale bars are partial days.</span></div>
          <EChart option={totals} height={300} onClick={(e: any) => onPick(days[e.dataIndex].date)} label="Energy per logged day" />
        </div>
        <div className="chart-card">
          <div className="ch-h"><h3>Every logged hour</h3><span className="hint">kWh in each hour</span></div>
          <EChart option={heat} height={Math.max(220, 70 + days.length * 26)} label="Heatmap of logged hours" />
        </div>
      </div>
      <div className="tbl peaks"><table>
        <thead><tr><th>Day</th><th>Energy</th><th>Peak hourly demand</th>{hasInterval && <th>Peak {iv} demand</th>}<th>Hours logged</th></tr></thead>
        <tbody>{peaks.map(x => {
          const top = hasInterval ? x.interval === Math.max(...peaks.map(y => y.interval ?? 0)) : x.hourly === Math.max(...peaks.map(y => y.hourly));
          return (
            <tr key={x.date} className={sel === x.date ? 'sel' : ''} onClick={() => onPick(x.date)}>
              <td>{dayLabel(x.date)}</td><td>{fmt(x.total)} kWh</td>
              <td>{fmt(x.hourly)} kW at {x.hourlyAt}</td>
              {hasInterval && <td className={top ? 'top' : ''}>{x.interval != null ? `${fmt(x.interval)} kW at ${x.intervalAt}` : '–'}</td>}
              <td>{x.hours < 24 ? `${x.hours} h (partial)` : '24 h'}</td>
            </tr>
          );
        })}</tbody>
      </table></div>
      {!hasInterval && <p className="hint">This project only kept hourly values, so the peaks above are hourly averages. Upload the logger file again to see the {iv} peak for each day.</p>}
      <details className="src" open>
        <summary>Recording details</summary>
        <dl>{rows.map(([k, v]) => <div key={k}><dt>{k}</dt><dd>{v}</dd></div>)}</dl>
      </details>
    </>
  );
}
