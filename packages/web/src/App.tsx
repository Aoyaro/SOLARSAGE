import { useEffect, useMemo, useRef, useState } from 'react';
import {
  newProject, importMuseExport, validCoords, worstMonth, designDay, bearingToAspect,
  type Project, type Generation
} from '@solarsage/engine';
import { fetchGeneration, generationFromFile, pvgisDirectUrl, PVGIS_BASE } from './pvgisClient';
import { MonthlyBars, DayCurve, MONTHS } from './charts';
import { acmeTestGeneration } from './testData';

const STORE = 'solarsage.projects.v1';
const STEPS = ['Site', 'Generation', 'Load', 'Hourly match', 'Battery', 'Inverter', 'Panels', 'Priced BoQ'];

type Status = { kind: 'idle' } | { kind: 'loading' } | { kind: 'error'; msg: string } | { kind: 'ok' };

function loadStore(): Project[] {
  try { const v = JSON.parse(localStorage.getItem(STORE) ?? 'null'); if (Array.isArray(v) && v.length) return v; } catch { /* empty */ }
  return [{ ...newProject('My first project'), id: crypto.randomUUID() }];
}

/** Do the stored generation's inputs match the site inputs? */
function genMatches(p: Project, g: Generation | null) {
  if (!g || !g.monthlyDays) return false;
  return Math.abs(g.inputLat - p.lat) < 1e-6 && Math.abs(g.inputLon - p.lon) < 1e-6 && g.inputTilt === p.tilt && g.inputLossPct === p.lossPct && g.inputPeakKwp === p.refKwp && g.inputBearing === p.bearing;
}

export default function App() {
  const [projects, setProjects] = useState<Project[]>(loadStore);
  const [curId, setCurId] = useState<string | number>(() => projects[0].id!);
  const p = projects.find(x => x.id === curId) ?? projects[0];
  const [status, setStatus] = useState<Status>({ kind: 'idle' });
  const [notes, setNotes] = useState<string[]>([]);
  const [nonce, setNonce] = useState(0); // Retry
  const fileRef = useRef<HTMLInputElement>(null), pvRef = useRef<HTMLInputElement>(null);

  useEffect(() => { try { localStorage.setItem(STORE, JSON.stringify(projects)); } catch { /* storage full or blocked */ } }, [projects]);

  const update = (patch: Partial<Project>) => setProjects(ps => ps.map(x => (x.id === p.id ? { ...x, ...patch, updatedAt: new Date().toISOString() } : x)));

  // Step 2: fetch generation automatically once the coordinates are valid and the inputs changed.
  const req = { lat: p.lat, lon: p.lon, refKwp: p.refKwp, lossPct: p.lossPct, tilt: p.tilt, bearing: p.bearing };
  const needFetch = validCoords(p.lat, p.lon) && p.generation?.source !== 'test-data' && !genMatches(p, p.generation);
  useEffect(() => {
    if (!needFetch) { if (status.kind === 'loading') setStatus({ kind: 'idle' }); return; }
    const ac = new AbortController();
    const t = setTimeout(async () => {
      setStatus({ kind: 'loading' });
      try {
        const g = await fetchGeneration(req, ac.signal);
        update({ generation: g });
        setStatus({ kind: 'ok' });
      } catch (e) {
        if ((e as Error).name !== 'AbortError') setStatus({ kind: 'error', msg: (e as Error).message });
      }
    }, 700);
    return () => { clearTimeout(t); ac.abort(); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [needFetch, p.id, p.lat, p.lon, p.tilt, p.bearing, p.lossPct, p.refKwp, nonce]);

  const g = p.generation;
  const day = useMemo(() => {
    if (!g?.monthlyDays) return null;
    try { return designDay(g, p.designDay, p.designMonth); } catch { return null; }
  }, [g, p.designDay, p.designMonth]);

  const num = (k: keyof Project) => (e: React.ChangeEvent<HTMLInputElement>) => {
    const v = parseFloat(e.target.value);
    if (isFinite(v)) update({ [k]: v } as Partial<Project>);
  };

  const importFile = async (f: File) => {
    try {
      const { projects: got, warnings } = importMuseExport(JSON.parse(await f.text()));
      const fresh = got.map(x => ({ ...x, id: `muse-${x.id ?? crypto.randomUUID()}` }));
      setProjects(ps => [...ps.filter(x => !fresh.some(n => n.id === x.id)), ...fresh]);
      setCurId(fresh[0].id);
      setNotes([`Imported ${fresh.length} project(s).`, ...warnings]);
    } catch (e) { setNotes([`Import failed: ${(e as Error).message}`]); }
  };

  const useLocation = () => {
    if (!navigator.geolocation) return setNotes(['This device does not share its location.']);
    navigator.geolocation.getCurrentPosition(
      pos => update({ lat: +pos.coords.latitude.toFixed(5), lon: +pos.coords.longitude.toFixed(5) }),
      err => setNotes([`Location not available: ${err.message}`]),
      { enableHighAccuracy: true, timeout: 15000 }
    );
  };

  const wm = g ? worstMonth(g.monthlyYield) : -1;
  const scale = g ? p.trialKwp / g.inputPeakKwp : 1;

  return (
    <>
      <header className="top">
        <div className="brand"><Logo /><b>SolarSage</b><span>Hybrid and off-grid PV sizing</span></div>
        <div className="row">
          <label className="inline">Project
            <select value={String(p.id)} onChange={e => setCurId(projects.find(x => String(x.id) === e.target.value)!.id!)}>
              {projects.map(x => <option key={String(x.id)} value={String(x.id)}>{x.name}</option>)}
            </select>
          </label>
          <button onClick={() => { const n = { ...newProject('New project'), id: crypto.randomUUID() }; setProjects(ps => [...ps, n]); setCurId(n.id); }}>New</button>
          <button onClick={() => fileRef.current?.click()}>Import saved projects</button>
          <input ref={fileRef} type="file" accept=".json,application/json" hidden onChange={e => e.target.files?.[0] && importFile(e.target.files[0])} />
        </div>
      </header>

      <nav className="steps" aria-label="Design steps">
        {STEPS.map((s, i) => <span key={s} className={i < 2 ? 'on' : ''} aria-current={i < 2 ? 'step' : undefined}><i>{i + 1}</i>{s}</span>)}
      </nav>

      {notes.length > 0 && <div className="notes" role="status">{notes.map((n, i) => <p key={i}>{n}</p>)}<button onClick={() => setNotes([])}>Dismiss</button></div>}

      <main className="layout">
        <section className="panel">
          <h2>1. Site</h2>
          <div className="g2">
            <label>Project name<input value={p.name} onChange={e => update({ name: e.target.value })} /></label>
            <label>Site name<input value={p.siteName} onChange={e => update({ siteName: e.target.value })} /></label>
            <label>Latitude (°, south is −)<input type="number" step="0.00001" value={p.lat} onChange={num('lat')} /></label>
            <label>Longitude (°)<input type="number" step="0.00001" value={p.lon} onChange={num('lon')} /></label>
          </div>
          <div className="row"><button onClick={useLocation}>Use this phone's location</button>
            <a className="btn" href={`https://www.openstreetmap.org/?mlat=${p.lat}&mlon=${p.lon}#map=17/${p.lat}/${p.lon}`} target="_blank" rel="noreferrer">Check on map</a></div>
          {!validCoords(p.lat, p.lon) && <p className="warn">Enter the site's GPS coordinates to fetch generation.</p>}
          <div className="g2">
            <label>Mounting<select value={p.mounting} onChange={e => update({ mounting: e.target.value })}><option value="roof">Roof</option><option value="ground">Ground</option></select></label>
            <label>Tilt (°), Kenya 10–15<input type="number" step="1" min="0" max="90" value={p.tilt} onChange={num('tilt')} /></label>
            <label>Bearing (° compass, 0 = north)<input type="number" step="1" min="0" max="359" value={p.bearing} onChange={num('bearing')} /></label>
            <label>System loss (%)<input type="number" step="0.5" value={p.lossPct} onChange={num('lossPct')} /></label>
            <label>Trial array size (kWp)<input type="number" step="0.5" min="0" value={p.trialKwp} onChange={num('trialKwp')} /></label>
            <label>Reference size for PVGIS (kWp)<input type="number" step="1" min="1" value={p.refKwp} onChange={num('refKwp')} /></label>
          </div>
          {p.tilt < 10 || p.tilt > 15 ? <p className="note">Tilt outside the usual 10–15° for Kenya. Below 10° panels self-clean poorly.</p> : null}
          {(p.bearing > 90 && p.bearing < 270 && p.lat < 0) && <p className="note">Array faces away from the equator. South of the equator, north-facing (bearing 0) yields more.</p>}
          <p className="note">PVGIS azimuth sent: {bearingToAspect(p.bearing)}° (0 = south, ±180 = north). Times in Nairobi time, GMT+3.</p>
        </section>

        <section className="panel wide">
          <div className="head">
            <h2>2. Generation</h2>
            <span className={`pill ${status.kind}`}>{g?.source === 'test-data' ? 'TEST DATA' : status.kind === 'loading' ? 'Fetching from PVGIS…' : status.kind === 'error' ? 'Fetch failed' : g?.monthlyDays ? 'PVGIS data stored with project' : 'Waiting for coordinates'}</span>
          </div>

          {status.kind === 'error' && (
            <div className="err" role="alert">
              <p><b>Generation not loaded.</b> {status.msg}</p>
              <div className="row">
                <button className="pri" onClick={() => setNonce(n => n + 1)}>Retry</button>
                <button onClick={() => pvRef.current?.click()}>Upload PVGIS file</button>
                <a className="btn" href={pvgisDirectUrl(req)} target="_blank" rel="noreferrer">Download this site's PVGIS file</a>
              </div>
              <p className="note">No sample data is used in its place. To try the screens without a connection, use the clearly labelled test data below.</p>
            </div>
          )}
          <input ref={pvRef} type="file" accept=".json,application/json" hidden onChange={async e => {
            const f = e.target.files?.[0]; if (!f) return;
            try { update({ generation: await generationFromFile(f, p.bearing) }); setStatus({ kind: 'ok' }); } catch (err) { setStatus({ kind: 'error', msg: (err as Error).message }); }
          }} />

          {g && !g.monthlyDays && status.kind !== 'error' && <p className="note">This project's hourly generation was not in the saved file. It is being re-fetched from PVGIS with the stored inputs.</p>}

          {g?.monthlyDays && day ? (
            <>
              <div className="kpis">
                <div className="kpi key"><b>{(g.monthlyYield.reduce((a, v, m) => a + v * [31, 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31][m], 0) / g.inputPeakKwp).toFixed(0)}</b><span>kWh/kWp a year</span></div>
                <div className="kpi"><b>{MONTHS[wm]}</b><span>worst month, {(g.monthlyYield[wm] / g.inputPeakKwp).toFixed(2)} kWh/kWp/day</span></div>
                <div className="kpi"><b>{(day.kw.reduce((a, b) => a + b, 0) * scale).toFixed(1)}</b><span>kWh on the design day at {p.trialKwp} kWp</span></div>
                <div className="kpi"><b>{(Math.max(...day.kw) * scale).toFixed(1)} kW</b><span>design-day peak at {p.trialKwp} kWp</span></div>
              </div>

              <div className="g2c">
                <div>
                  <h3>Average daily yield by month <small>at {g.inputPeakKwp} kWp reference. Click a month to design on it.</small></h3>
                  <MonthlyBars values={g.monthlyYield} worst={wm} selected={p.designMonth} onSelect={m => update({ designMonth: m === p.designMonth ? null : m })} />
                </div>
                <div>
                  <h3>Design day <small>{day.label}, scaled to {p.trialKwp} kWp</small></h3>
                  <DayCurve series={[{ name: 'gen', kw: day.kw.map(v => v * scale), cls: 'area' }]} />
                  <div className="row seg" role="group" aria-label="Design day rule">
                    <button aria-pressed={p.designMonth == null && p.designDay === 'worst'} onClick={() => update({ designDay: 'worst', designMonth: null })}>Worst month (default)</button>
                    <button aria-pressed={p.designMonth == null && p.designDay === 'annual'} onClick={() => update({ designDay: 'annual', designMonth: null })}>Annual average</button>
                    <select aria-label="Design month" value={p.designMonth ?? ''} onChange={e => update({ designMonth: e.target.value === '' ? null : +e.target.value })}>
                      <option value="">Pick a month…</option>
                      {MONTHS.map((m, i) => <option key={m} value={i}>{m}</option>)}
                    </select>
                  </div>
                </div>
              </div>

              <h3>Source <small>stored with the project</small></h3>
              <table className="meta"><tbody>
                {([
                  ['Source', g.source === 'test-data' ? 'TEST DATA (Acme day 1, 84 kWp), not this site' : 'PVGIS'],
                  ['Location', `${g.inputLat}, ${g.inputLon}${g.elevation != null ? `, ${g.elevation} m` : ''}`],
                  ['Tilt / bearing', `${g.inputTilt}° / ${g.inputBearing}°`],
                  ['System loss', `${g.inputLossPct}%`], ['Reference size', `${g.inputPeakKwp} kWp`],
                  ['Radiation / weather data', `${g.radiationDb ?? '–'} / ${g.meteoDb ?? '–'}`], ['Years', g.years ?? '–'],
                  ['Fetched', new Date(g.fetchedAt).toLocaleString('en-KE', { timeZone: 'Africa/Nairobi' })]
                ] as [string, string][]).map(([k, v]) => <tr key={k}><th>{k}</th><td>{v}</td></tr>)}
              </tbody></table>
            </>
          ) : status.kind !== 'error' && (
            <div className="empty">{status.kind === 'loading' ? <p>Fetching about 16 years of hourly data from PVGIS. This can take up to a minute.</p> : <p>Generation appears here once the site has valid coordinates.</p>}</div>
          )}
          <div className="row"><button className="ghost" onClick={() => { update({ generation: acmeTestGeneration() }); setStatus({ kind: 'ok' }); }}>Load test data (Acme)</button>
            {g?.source === 'test-data' && <button onClick={() => { update({ generation: null }); setStatus({ kind: 'idle' }); }}>Remove test data and fetch PVGIS</button>}</div>
          <p className="note small">Generation service: {PVGIS_BASE}</p>
        </section>
      </main>
    </>
  );
}

function Logo() {
  return (
    <svg width="30" height="30" viewBox="0 0 34 34" aria-hidden="true">
      <circle cx="17" cy="17" r="8" fill="#ffe600" stroke="currentColor" strokeWidth="2" />
      <path d="M17 2v4M17 28v4M2 17h4M28 17h4M6.4 6.4l2.8 2.8M24.8 24.8l2.8 2.8M6.4 27.6l2.8-2.8M24.8 9.2l2.8-2.8" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
    </svg>
  );
}
