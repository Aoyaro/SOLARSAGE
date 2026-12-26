import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { newProject, importMuseExport, validCoords, worstMonth, designDay, shadingKey, type Project, type Generation } from '@solarsage/engine';
import { LossesCard } from './Losses';
import { offlineGeneration } from './offline';
import { fetchGeneration, generationFromFile, pvgisDirectUrl } from './pvgisClient';
import { EChart, monthlyOption, heatmapOption, dayOption, MONTHS } from './charts';
import { SiteMap } from './SiteMap';
import { acmeTestGeneration } from './testData';
import { LoadStep } from './Load';
import { SurveyStep } from './Survey';
import { MatchStep } from './Match';
import { BatteryStep } from './Battery';
import { InverterStep } from './Inverter';
import { PanelStep, panelBlockers } from './Panels';
import { BoqStep } from './Boq';
import { saveProjectFile, downloadDesignCsv } from './exportDesign';
import { loadCustom, saveCustom } from './equipmentStore';
import { Field, Kpi } from './ui';
import { supabase, fetchOwner, myCompanies, accessFor, pullProjects, pushProjects, mergeProjects, hasRole, EDITORS, STAGE_NAMES, type Company, type Stage, type User } from './cloud';
import { CompanySetup, TeamPage, Board, StageBar } from './Workflow';
import { ProposalStep } from './Proposal';
import { BuildStep } from './Build';
import { SavingsStep } from './Savings';
import { AccountPanel, AccountGate, accessLabel } from './Account';

const STORE = 'solarsage.projects.v1';
const COMPANY_KEY = 'solarsage.company';
const STEPS = ['Site', 'Generation', 'Load', 'Hourly match', 'Inverter', 'Battery', 'Panels', 'Priced BoQ', 'Savings', 'Proposal', 'Installation'];
const MDAYS = [31, 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];
const FULL = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];

type Status = { kind: 'idle' } | { kind: 'loading'; since: number } | { kind: 'error'; msg: string } | { kind: 'ok' };

function loadStore(): Project[] {
  try { const v = JSON.parse(localStorage.getItem(STORE) ?? 'null'); if (Array.isArray(v) && v.length) return v; } catch { /* blocked */ }
  return [{ ...newProject('My first project'), id: crypto.randomUUID() }];
}

/** PVGIS is always run at the design array size, so solar is exact, not scaled. */
const pvgisKwp = (p: Project) => (p.trialKwp > 0 ? p.trialKwp : p.refKwp);

/** Same site and orientation (array size may differ): safe to scale. */
function sameSite(p: Project, g: Generation | null) {
  return !!g?.monthlyDays && g.source === 'pvgis' && Math.abs(g.inputLat - p.lat) < 1e-6 && Math.abs(g.inputLon - p.lon) < 1e-6 && g.inputTilt === p.tilt && g.inputLossPct === p.lossPct && g.inputBearing === p.bearing && (g.inputShading ?? '') === shadingKey(p.obstacles);
}

/** Plain-language line saying which solar data is in use, when it is not an exact PVGIS run. */
function sourceNote(p: Project, g: Generation | null, failed: boolean): { warn: boolean; text: string } | null {
  if (!g?.monthlyDays || g.source === 'test-data') return null;
  const kwp = pvgisKwp(p);
  if (g.source === 'offline-table') {
    const diff = [g.inputTilt !== p.tilt && `tilt ${p.tilt}°`, g.inputBearing !== p.bearing && `bearing ${p.bearing}°`, g.inputLossPct !== p.lossPct && `loss ${p.lossPct}%`].filter(Boolean);
    return { warn: true, text: `No internet: solar comes from the built-in table for ${g.storedSite}, ${g.storedKm} km from this site (12° tilt, facing north, 14% loss), adjusted to ${kwp} kWp.` + (diff.length ? ` Your ${diff.join(', ')} differ from the table, so treat the solar figures as approximate.` : '') + ' PVGIS will be fetched when you are back online.' };
  }
  if (!sameSite(p, g)) return { warn: true, text: `The solar data shown is for a different site or orientation (${g.inputLat.toFixed(4)}, ${g.inputLon.toFixed(4)}, ${g.inputTilt}° tilt). Reconnect to fetch PVGIS for this site, or upload a PVGIS file.` };
  if (Math.abs(g.inputPeakKwp - kwp) > 1e-3) return { warn: failed, text: `${failed ? 'No connection to PVGIS: u' : 'U'}sing the PVGIS run of ${new Date(g.fetchedAt).toLocaleDateString('en-KE', { day: 'numeric', month: 'short', year: 'numeric' })} at ${g.inputPeakKwp} kWp, adjusted to ${kwp} kWp.${failed ? ' The exact run will be fetched when you are back online.' : ''}` };
  return null;
}

function genMatches(p: Project, g: Generation | null) {
  if (!g?.monthlyDays) return false;
  return Math.abs(g.inputLat - p.lat) < 1e-6 && Math.abs(g.inputLon - p.lon) < 1e-6 && g.inputTilt === p.tilt && g.inputLossPct === p.lossPct && Math.abs(g.inputPeakKwp - pvgisKwp(p)) < 1e-3 && g.inputBearing === p.bearing && (g.inputShading ?? '') === shadingKey(p.obstacles);
}

export default function App() {
  const [projects, setProjects] = useState<Project[]>(loadStore);
  const [curId, setCurId] = useState<string | number>(() => projects[0]?.id ?? '');
  const blank = useMemo(() => ({ ...newProject(''), id: '' }), []);
  const p = projects.find(x => x.id === curId) ?? projects[0] ?? blank;
  const [status, setStatus] = useState<Status>({ kind: 'idle' });
  const [notes, setNotes] = useState<string[]>([]);
  const [step, setStep] = useState(() => ({ '#load': 2, '#match': 3, '#inverter': 4, '#battery': 5, '#panels': 6, '#boq': 7, '#savings': 8, '#proposal': 9, '#build': 10 } as Record<string, number>)[location.hash] ?? 1);
  const go = (i: number) => { setStep(i); setView('design'); history.replaceState(null, '', ['#site', '#site', '#load', '#match', '#inverter', '#battery', '#panels', '#boq', '#savings', '#proposal', '#build'][i]); window.scrollTo({ top: 0 }); };
  const openSurvey = () => { setView('survey'); history.replaceState(null, '', '#survey'); window.scrollTo({ top: 0 }); };
  const [nonce, setNonce] = useState(0);
  const [, tick] = useState(0);
  const editRef = useRef(true);
  const fileRef = useRef<HTMLInputElement>(null), pvRef = useRef<HTMLInputElement>(null);

  // Account: sign-in state, company, roles, and project sync with the cloud.
  const [user, setUser] = useState<User | null>(null);
  const [owner, setOwner] = useState(false);
  const [companies, setCompanies] = useState<Company[] | null>(null);
  const [companyId, setCompanyId] = useState<string | null>(() => { try { return localStorage.getItem(COMPANY_KEY); } catch { return null; } });
  const company = companies?.find(c => c.id === companyId) ?? companies?.[0] ?? null;
  const [authReady, setAuthReady] = useState(false);
  const [showAccount, setShowAccount] = useState(false), [recovery, setRecovery] = useState(false);
  const [view, setView] = useState<'design' | 'board' | 'team' | 'survey'>(() => (location.hash === '#survey' ? 'survey' : 'design'));
  const [sync, setSync] = useState('saved on this device only');
  const [projKey, setProjKey] = useState(STORE);
  const known = useRef<Set<string>>(new Set()); // project ids that exist in the cloud
  const synced = useRef<Map<string, string> | null>(null); // project id -> updatedAt last saved to the cloud
  const projectsRef = useRef(projects); projectsRef.current = projects;

  useEffect(() => { try { localStorage.setItem(projKey, JSON.stringify(projects)); } catch { /* storage blocked */ } }, [projects, projKey]);
  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => { setUser(data.session?.user ?? null); setAuthReady(true); });
    const { data } = supabase.auth.onAuthStateChange((ev, session) => {
      setUser(session?.user ?? null); setAuthReady(true);
      if (ev === 'PASSWORD_RECOVERY') { setRecovery(true); setShowAccount(true); }
    });
    return () => data.subscription.unsubscribe();
  }, []);
  const uid = user?.id;
  const loadCompanies = useCallback(async () => {
    if (!uid) return;
    try { setCompanies(await myCompanies(uid)); } catch (e) { setCompanies([]); setNotes([`Could not load your company: ${(e as Error).message}`]); }
  }, [uid]);
  useEffect(() => {
    setCompanies(null); setOwner(false);
    if (!uid) return;
    fetchOwner().then(setOwner).catch(() => setOwner(false));
    loadCompanies();
  }, [uid, loadCompanies]);
  const cid = uid ? company?.id ?? null : null;
  useEffect(() => { if (cid) try { localStorage.setItem(COMPANY_KEY, cid); } catch { /* blocked */ } }, [cid]);

  // Switch the project list between this device's own projects and the company's.
  useEffect(() => {
    const key = cid ? `solarsage.projects.c.${cid}` : STORE;
    let list: Project[] = [];
    try { list = JSON.parse(localStorage.getItem(key) ?? '[]'); } catch { /* blocked */ }
    if (cid && !list.length && company && hasRole(company.roles, ['technician', 'designer'])) {
      // First time this company opens on this device: offer this device's projects to it once.
      const seeded = localStorage.getItem(`${key}.seeded`);
      if (!seeded) { list = loadStore().filter(x => x.name !== 'My first project' || !!x.generation).map(x => ({ ...x, stage: 'site_visit' })); localStorage.setItem(`${key}.seeded`, '1'); if (list.length) setNotes([`${list.length} project(s) from this device were added to ${company.name}.`]); }
    }
    if (!cid && !list.length) list = loadStore();
    known.current = new Set(); synced.current = null;
    setProjKey(key); setProjects(list);
    if (list.length) setCurId(list[0].id!);
    setView(v => (v === 'survey' ? v : cid ? 'board' : 'design')); // a link to the survey stays on the survey
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [cid]);

  const refresh = useCallback(async () => {
    if (!cid) { setSync('saved on this device only'); return; }
    setSync('syncing…');
    try {
      const cloud = await pullProjects(cid);
      const { merged, toPush } = mergeProjects(projectsRef.current, cloud);
      known.current = new Set(cloud.map(r => r.id));
      setProjects(merged);
      const map = new Map<string, string>(cloud.map(r => [r.id, r.data?.updatedAt ?? r.updated_at]));
      const editable = toPush.filter(x => company && hasRole(company.roles, EDITORS[(x.stage ?? 'site_visit') as Stage]));
      await pushProjects(cid, editable, known.current);
      editable.forEach(x => map.set(String(x.id), x.updatedAt));
      merged.forEach(x => { if (!map.has(String(x.id))) map.set(String(x.id), x.updatedAt); });
      synced.current = map; setSync('saved to your company');
    } catch (e) { setSync(navigator.onLine ? `not synced (${(e as Error).message})` : 'offline: saved on this device, will sync when you reconnect'); }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [cid, company?.roles.join()]);
  useEffect(() => { if (projKey === (cid ? `solarsage.projects.c.${cid}` : STORE)) refresh(); }, [projKey, refresh, cid]);
  useEffect(() => {
    if (!cid) return;
    const again = () => { if (document.visibilityState === 'visible') refresh(); };
    const t = setInterval(again, 60_000);
    document.addEventListener('visibilitychange', again); window.addEventListener('online', again);
    return () => { clearInterval(t); document.removeEventListener('visibilitychange', again); window.removeEventListener('online', again); };
  }, [cid, refresh]);
  const dirty = cid && synced.current && projKey === `solarsage.projects.c.${cid}` ? projects.filter(x => synced.current!.get(String(x.id)) !== x.updatedAt) : [];
  useEffect(() => {
    if (!cid || !synced.current || !dirty.length) return;
    const t = setTimeout(async () => {
      try { await pushProjects(cid, dirty, known.current); dirty.forEach(x => synced.current?.set(String(x.id), x.updatedAt)); setSync('saved to your company'); tick(x => x + 1); }
      catch (e) { setSync(navigator.onLine ? `not synced (${(e as Error).message})` : 'offline: saved on this device, will sync when you reconnect'); }
    }, 1500);
    return () => clearTimeout(t);
  }, [projects, cid, nonce]); // eslint-disable-line react-hooks/exhaustive-deps

  const access = accessFor(user, company, owner);
  editRef.current = !cid || hasRole(company?.roles ?? [], EDITORS[(p.stage ?? 'site_visit') as Stage]);
  const devUnlock = import.meta.env.DEV && localStorage.getItem('solarsage.devUnlock') === '1'; // local testing only, never in the built app
  const locked = authReady && !access.ok && !devUnlock;
  const roles = company?.roles ?? [];
  const pStage = (p.stage ?? 'site_visit') as Stage;
  const canEdit = !cid || hasRole(roles, EDITORS[pStage]);
  const fieldOnly = !!cid && !hasRole(roles, ['designer', 'sales', 'pm']); // technicians: site, generation and load only
  const canStart = !cid || hasRole(roles, ['technician', 'designer']);
  useEffect(() => { if (status.kind !== 'loading') return; const t = setInterval(() => tick(x => x + 1), 1000); return () => clearInterval(t); }, [status.kind]);

  const update = useCallback((patch: Partial<Project>) => {
    if (!editRef.current) { setNotes(['View only: your role cannot change this project at its current stage.']); return; }
    setProjects(ps => ps.map(x => (x.id === curId ? { ...x, ...patch, updatedAt: new Date().toISOString() } : x)));
  }, [curId]);

  const shading = shadingKey(p.obstacles);
  const req = { lat: p.lat, lon: p.lon, refKwp: pvgisKwp(p), lossPct: p.lossPct, tilt: p.tilt, bearing: p.bearing, shading };
  const reqKey = JSON.stringify([p.id, req]);
  const lastDone = useRef('');
  const needFetch = validCoords(p.lat, p.lon) && p.generation?.source !== 'test-data' && !genMatches(p, p.generation) && lastDone.current !== reqKey;
  useEffect(() => {
    if (!needFetch || !editRef.current) return; // view-only users see the designer's saved solar data
    const ac = new AbortController();
    const t = setTimeout(async () => {
      setStatus({ kind: 'loading', since: Date.now() });
      try { const gen = await fetchGeneration(req, ac.signal); lastDone.current = reqKey; update({ generation: gen }); setStatus({ kind: 'ok' }); }
      catch (e) {
        if ((e as Error).name === 'AbortError') return;
        if (!sameSite(p, p.generation)) {
          const off = await offlineGeneration(p.lat, p.lon).catch(() => null);
          if (ac.signal.aborted) return;
          if (off) update({ generation: off });
        }
        setStatus({ kind: 'error', msg: (e as Error).message });
      }
    }, 1500);
    return () => { clearTimeout(t); ac.abort(); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [needFetch, p.id, p.lat, p.lon, p.tilt, p.bearing, p.lossPct, p.refKwp, p.trialKwp, shading, nonce]);

  useEffect(() => {
    const u = new URL(location.href);
    if (!u.searchParams.has('paid')) return;
    setNotes(['Thank you. Paystack has taken the payment; your plan updates within a minute (reopen Account to see the new date).']);
    u.searchParams.delete('paid'); u.searchParams.delete('reference'); u.searchParams.delete('trxref');
    history.replaceState(null, '', u.pathname + u.search + u.hash);
  }, []);
  const g = p.generation;
  useEffect(() => { const on = () => setNonce(n => n + 1); window.addEventListener('online', on); return () => window.removeEventListener('online', on); }, []);
  const srcNote = status.kind === 'loading' ? null : sourceNote(p, g, status.kind === 'error');
  const day = useMemo(() => { try { return g?.monthlyDays ? designDay(g, p.designDay, p.designMonth) : null; } catch { return null; } }, [g, p.designDay, p.designMonth]);
  const wm = g ? worstMonth(g.monthlyYield) : -1;
  const scale = g ? p.trialKwp / g.inputPeakKwp : 1;

  const monthly = useMemo(() => (g ? monthlyOption(g.monthlyYield, wm, p.designMonth, g.inputPeakKwp) : null), [g, wm, p.designMonth]);
  const heat = useMemo(() => (g?.monthlyDays ? heatmapOption(g.monthlyDays, scale) : null), [g, scale]);
  const dayChart = useMemo(() => {
    if (!g?.monthlyDays || !day) return null;
    const s: Parameters<typeof dayOption>[0] = [{ name: `Design day: ${day.label}`, kw: day.kw.map(v => v * scale), kind: 'area' }];
    if (g.annualDay && !(p.designMonth == null && p.designDay === 'annual')) s.push({ name: 'Annual average day', kw: g.annualDay.map(v => v * scale), kind: 'dash' });
    return dayOption(s);
  }, [g, day, scale, p.designDay, p.designMonth]);
  const onBar = useCallback((e: any) => update({ designMonth: e.dataIndex === p.designMonth ? null : e.dataIndex }), [update, p.designMonth]);

  const num = (k: keyof Project) => (e: React.ChangeEvent<HTMLInputElement>) => { const v = parseFloat(e.target.value); if (isFinite(v)) update({ [k]: v } as Partial<Project>); };

  const importFile = async (f: File) => {
    try {
      const json = JSON.parse(await f.text());
      const { projects: got, warnings } = importMuseExport(json);
      const ours = json?.source === 'SolarSage';
      if (ours && json.customEquipment) {
        const c = loadCustom(), add = json.customEquipment;
        const merge = <T extends { id: string }>(a: T[], b: T[] = []) => [...a.filter(x => !b.some(y => y.id === x.id)), ...b];
        saveCustom({ batteries: merge(c.batteries, add.batteries), inverters: merge(c.inverters, add.inverters) });
      }
      const fresh = got.map(x => ({ ...x, id: ours ? String(x.id ?? crypto.randomUUID()) : `muse-${x.id ?? crypto.randomUUID()}` }));
      setProjects(ps => [...ps.filter(x => !fresh.some(n => n.id === x.id)), ...fresh]);
      setCurId(fresh[0].id);
      setNotes([`Imported ${fresh.length} project(s): ${fresh.map(x => x.name).join(', ')}.`, ...warnings]);
    } catch (e) { setNotes([`Import failed: ${(e as Error).message}`]); }
  };

  const locate = () => {
    if (!navigator.geolocation) return setNotes(['This device does not share its location.']);
    navigator.geolocation.getCurrentPosition(
      pos => update({ lat: +pos.coords.latitude.toFixed(5), lon: +pos.coords.longitude.toFixed(5) }),
      err => setNotes([`Location not available: ${err.message}`]), { enableHighAccuracy: true, timeout: 15000 });
  };

  const newOne = () => { const n = { ...newProject(cid ? 'New site visit' : 'New project'), id: crypto.randomUUID(), ...(cid ? { stage: 'site_visit' } : {}) }; setProjects(ps => [...ps, n]); setCurId(n.id); setView('design'); go(1); };
  const annualKwhPerKwp = g ? g.monthlyYield.reduce((a, v, m) => a + v * MDAYS[m], 0) / g.inputPeakKwp : 0;
  const dayKwh = day ? day.kw.reduce((a, b) => a + b, 0) * scale : 0;
  const peakHour = day ? day.kw.indexOf(Math.max(...day.kw)) : 0;
  const sunHours = day ? day.kw.filter(v => v > 0.02 * Math.max(...day.kw)).length : 0;

  return (
    <div className="app">
      <header className="bar">
        <div className="brand"><Logo /><div><b>SolarSage <em>PV Studio</em></b><span>Hybrid and off-grid PV sizing</span></div></div>
        <div className="actions">
          {cid && <button className={view === 'board' ? 'on' : ''} onClick={() => setView('board')}>Projects</button>}
          {cid && roles.includes('admin') && <button className={view === 'team' ? 'on' : ''} onClick={() => setView('team')}>Team</button>}
          {projects.length > 0 && <select aria-label="Project" value={String(p.id)} onChange={e => { setCurId(projects.find(x => String(x.id) === e.target.value)!.id!); setView(v => (v === 'survey' ? v : 'design')); }}>
            {projects.map(x => <option key={String(x.id)} value={String(x.id)}>{x.name || 'Untitled'}{cid ? ` · ${STAGE_NAMES[(x.stage ?? 'site_visit') as Stage]}` : ''}</option>)}
          </select>}
          {canStart && <button onClick={newOne}>{cid ? 'New site visit' : 'New project'}</button>}
          {canStart && <button onClick={() => fileRef.current?.click()} title="Open a SolarSage project file or a Muse export">Open file</button>}
          <button onClick={() => saveProjectFile([p], p.name || 'project')} title="Save this project as a file you can open again">Save file</button>
          <button onClick={() => downloadDesignCsv(p, day)} title="Design report and priced BoQ as a spreadsheet">Export CSV</button>
          <button className={`acct${access.ok ? '' : ' off'}`} onClick={() => setShowAccount(true)} title={user?.email ?? 'Sign in or create an account'}>{user ? accessLabel(access) : 'Sign in'}</button>
          <input ref={fileRef} type="file" accept=".json,application/json" hidden onChange={e => { const f = e.target.files?.[0]; e.target.value = ''; if (f) importFile(f); }} />
        </div>
      </header>

      {(!cid || view === 'design' || view === 'survey') && projects.length > 0 && <nav className="steps" aria-label="Design steps">
        <button className="step on" aria-current={view === 'survey' ? 'step' : undefined} onClick={openSurvey}><i>0</i><span>Survey</span></button>
        {STEPS.map((s, i) => i < (fieldOnly ? 3 : 11)
          ? <button key={s} className="step on" aria-current={view !== 'survey' && (step >= 2 ? i === step : i < 2) ? 'step' : undefined} onClick={() => go(Math.max(1, i))}><i>{i + 1}</i><span>{s}</span></button>
          : <div key={s} className="step" title="Done by the designer"><i>{i + 1}</i><span>{s}</span></div>)}
      </nav>}

      {view !== 'survey' && status.kind === 'loading' && g?.monthlyDays && <div className="notes" role="status"><p>Fetching exact PVGIS output for {pvgisKwp(p)} kWp ({Math.round((Date.now() - status.since) / 1000)} s). Until it arrives, figures are scaled from the {g.inputPeakKwp} kWp run.</p></div>}
      {view !== 'survey' && srcNote && <div className={`notes${srcNote.warn ? ' warn' : ''}`} role="status"><p>{srcNote.text}</p>{status.kind === 'error' && <button className="link" onClick={() => setNonce(n => n + 1)}>Retry PVGIS</button>}</div>}
      {cid && company && (view === 'design' || view === 'survey') && projects.length > 0 && !locked && <StageBar p={p} company={company} email={user?.email ?? ''} unsaved={dirty.length > 0} onMoved={refresh} />}
      {notes.length > 0 && <div className="notes" role="status"><div>{notes.map((n, i) => <p key={i}>{n}</p>)}</div><button className="link" onClick={() => setNotes([])}>Dismiss</button></div>}

      {showAccount && <AccountPanel user={user} access={access} sync={sync} recovery={recovery} companies={companies ?? []} company={company} pick={id => { setCompanyId(id); setShowAccount(false); }} onClose={() => { setShowAccount(false); setRecovery(false); }} />}

      {user && companies && !company ? (
        <CompanySetup email={user.email ?? ''} onCreated={id => { setCompanyId(id); loadCompanies(); }} />
      ) : cid && company && locked ? (
        <AccountGate access={access} open={() => setShowAccount(true)} />
      ) : cid && company && view === 'team' ? (
        <TeamPage company={company} me={uid!} />
      ) : cid && company && (view === 'board' || !projects.length) ? (
        <Board projects={projects} company={company} open={id => { setCurId(id); setView('design'); go(fieldOnly ? 1 : Math.max(1, step)); }} create={newOne} />
      ) : view === 'survey' ? (
        <main className="page"><SurveyStep key={String(p.id)} p={p} update={update} toLoad={() => go(2)} /></main>
      ) : step >= 3 && fieldOnly ? (
        <main className="page"><section className="load"><div className="gate"><h2>Design is done by the designer</h2><p>As a technician you capture the site and the load. When they're complete, press <b>Submit for design</b> above.</p><button className="pri" onClick={() => go(2)}>Back to load</button></div></section></main>
      ) : step >= 3 && locked ? (
        <AccountGate access={access} open={() => setShowAccount(true)} />
      ) : step === 6 ? (
        <main className="page">
          <PanelStep p={p} update={update} day={day} go={go} />
          <div className="next"><button onClick={() => go(5)}>Back to battery</button><button className="pri" disabled={panelBlockers(p, day).blockers.length > 0} title="Fix the listed failures first" onClick={() => go(7)}>Next: priced BoQ</button></div>
        </main>
      ) : step === 7 ? (
        <main className="page">
          <BoqStep p={p} update={update} day={day} go={go} />
          <div className="next"><button onClick={() => go(6)}>Back to panels</button><button className="pri" onClick={() => go(8)}>Next: savings</button></div>
        </main>
      ) : step === 8 ? (
        <main className="page">
          <SavingsStep p={p} update={update} day={day} go={go} />
          <div className="next"><button onClick={() => go(7)}>Back to BoQ</button><button className="pri" onClick={() => go(9)}>Next: proposal</button></div>
        </main>
      ) : step === 9 ? (
        <main className="page">
          <ProposalStep p={p} update={update} day={day} go={go} cid={cid} admin={roles.includes('admin')} />
          <div className="next no-print"><button onClick={() => go(8)}>Back to savings</button><button className="pri" onClick={() => go(10)}>Next: installation</button></div>
        </main>
      ) : step === 10 ? (
        <main className="page">
          <BuildStep p={p} update={update} day={day} go={go} cid={cid} email={user?.email ?? ''} />
          <div className="next no-print"><button onClick={() => go(9)}>Back to proposal</button></div>
        </main>
      ) : step === 5 ? (
        <main className="page">
          <BatteryStep p={p} update={update} day={day} go={go} />
          <div className="next"><button onClick={() => go(4)}>Back to inverter</button><button className="pri" onClick={() => go(6)}>Next: panels</button></div>
        </main>
      ) : step === 4 ? (
        <main className="page">
          <InverterStep p={p} update={update} day={day} go={go} />
          <div className="next"><button onClick={() => go(3)}>Back to hourly match</button><button className="pri" onClick={() => go(5)}>Next: battery</button></div>
        </main>
      ) : step === 3 ? (
        <main className="page">
          <MatchStep p={p} update={update} g={g?.monthlyDays ? g : null} day={day} go={go} />
          <div className="next"><button onClick={() => go(2)}>Back to load</button><button className="pri" onClick={() => go(4)}>Next: inverter</button></div>
        </main>
      ) : step === 2 ? (
        <main className="page">
          <LoadStep key={String(p.id)} p={p} update={update} solar={day ? day.kw.map(v => v * scale) : null} solarName={day ? `${day.label} at ${p.trialKwp} kWp` : ''} />
          <div className="next"><button onClick={() => go(1)}>Back to site and generation</button><button className="pri" onClick={() => go(3)}>Next: hourly match</button></div>
        </main>
      ) : (
      <main className="grid">
        <aside className="card site">
          <div className="card-h"><h2>Site</h2><span className="tag">Step 1</span></div>
          <SiteMap lat={p.lat} lon={p.lon} onPick={(lat, lon) => update({ lat, lon })} />
          <div className="row"><button className="sm" onClick={locate}>Use my location</button><span className="hint">or tap the map</span></div>
          <div className="f2">
            <Field label="Project name"><input value={p.name} onChange={e => update({ name: e.target.value })} /></Field>
            <Field label="Site name"><input value={p.siteName} onChange={e => update({ siteName: e.target.value })} /></Field>
            <Field label="Latitude" unit="°"><input type="number" step="0.00001" value={p.lat} onChange={num('lat')} /></Field>
            <Field label="Longitude" unit="°"><input type="number" step="0.00001" value={p.lon} onChange={num('lon')} /></Field>
          </div>
          <h3>Array</h3>
          <div className="f2">
            <Field label="System type"><select value={p.systemType ?? 'hybrid'} onChange={e => update({ systemType: e.target.value as Project['systemType'], inverterModelId: null, inverterCount: null })}><option value="hybrid">Hybrid or off-grid (with battery)</option><option value="grid-tie">Grid-tie (no battery)</option></select></Field>
            <Field label="Mounting"><select value={p.mounting} onChange={e => update({ mounting: e.target.value })}><option value="roof">Roof</option><option value="ground">Ground</option></select></Field>
            <Field label="Tilt" unit="°"><input type="number" step="1" min="0" max="90" value={p.tilt} onChange={num('tilt')} /></Field>
            <Field label="Bearing, 0 = north" unit="°"><input type="number" step="1" min="0" max="359" value={p.bearing} onChange={num('bearing')} /></Field>
            <Field label={p.lossItems ? 'System loss, itemised' : 'System loss'} unit="%"><input type="number" step="0.5" value={p.lossPct} onChange={num('lossPct')} disabled={!!p.lossItems} title={p.lossItems ? 'Set from the loss items under Losses and shading' : undefined} /></Field>
            <Field label="Array size" unit="kWp"><input type="number" step="0.5" min="0" value={p.trialKwp} onChange={num('trialKwp')} /></Field>
          </div>
          <Compass bearing={p.bearing} tilt={p.tilt} />
          {(p.tilt < 10 || p.tilt > 15) && <p className="hint warn">Kenya practice is 10–15°. Below 10° panels self-clean poorly.</p>}
          {p.lat < 0 && p.bearing > 90 && p.bearing < 270 && <p className="hint warn">South of the equator, facing north (bearing 0) yields more.</p>}
          {!validCoords(p.lat, p.lon) && <p className="hint warn">Set the site on the map or type its coordinates.</p>}
        </aside>

        <section className="main">
          <div className="card">
            <div className="card-h">
              <h2>Generation <small>PVGIS hourly data, Nairobi time (GMT+3)</small></h2>
              <span className={`pill ${g?.source === 'test-data' ? 'test' : status.kind}`}>
                {g?.source === 'test-data' ? 'Test data' : status.kind === 'loading' ? 'Fetching' : g?.source === 'offline-table' ? 'Offline table' : status.kind === 'error' ? (g?.monthlyDays ? 'Offline' : 'Failed') : g?.monthlyDays ? 'Live PVGIS data' : 'Waiting for site'}
              </span>
            </div>

            {status.kind === 'error' && (
              <div className="alert" role="alert">
                <b>Generation could not be loaded.</b> {status.msg}
                <div className="row">
                  <button className="pri" onClick={() => setNonce(n => n + 1)}>Retry</button>
                  <button onClick={() => pvRef.current?.click()}>Upload a PVGIS file</button>
                  <a href={pvgisDirectUrl(req)} target="_blank" rel="noreferrer">Get the file from PVGIS</a>
                </div>
                <p className="hint">No sample data is substituted.</p>
              </div>
            )}
            <input ref={pvRef} type="file" accept=".json,application/json" hidden onChange={async e => {
              const f = e.target.files?.[0]; e.target.value = ''; if (!f) return;
              try { update({ generation: await generationFromFile(f, p.bearing) }); setStatus({ kind: 'ok' }); } catch (err) { setStatus({ kind: 'error', msg: (err as Error).message }); }
            }} />

            {status.kind === 'loading' && !g?.monthlyDays && (
              <div className="loading"><div className="sun" aria-hidden="true" />
                <p><b>Fetching PVGIS data at {pvgisKwp(p)} kWp for {p.lat.toFixed(4)}, {p.lon.toFixed(4)}</b><br />About 16 years of hourly satellite data, summarised on the server. Usually 10 to 40 seconds ({Math.round((Date.now() - status.since) / 1000)} s).</p>
              </div>
            )}

            {g?.monthlyDays && day && monthly && heat && dayChart ? (
              <>
                {g.source === 'test-data' && <div className="alert test">Showing TEST DATA (Acme workbook, day 1, 84 kWp) for every month. It is not this site. <button className="link" onClick={() => { update({ generation: null }); setStatus({ kind: 'idle' }); }}>Remove and fetch PVGIS</button></div>}
                <div className="kpis">
                  <Kpi accent value={annualKwhPerKwp.toFixed(0)} unit="kWh/kWp" label="Specific yield per year" />
                  <Kpi value={FULL[wm]} label={`Worst month, ${(g.monthlyYield[wm] / g.inputPeakKwp).toFixed(2)} kWh/kWp/day`} />
                  <Kpi value={dayKwh.toFixed(1)} unit="kWh" label={`Design day at ${p.trialKwp} kWp`} />
                  <Kpi value={(Math.max(...day.kw) * scale).toFixed(1)} unit="kW" label={`Design-day peak at ${String(peakHour).padStart(2, '0')}:00, ${sunHours} productive hours`} />
                </div>

                <div className="chart-card">
                  <div className="ch-h"><h3>Average daily yield by month</h3><span className="hint">At {g.inputPeakKwp} kWp reference. Tap a month to design on it.</span></div>
                  <EChart option={monthly} height={280} onClick={onBar} label="Average daily yield by month" />
                </div>

                <div className="two">
                  <div className="chart-card">
                    <div className="ch-h"><h3>Design day</h3><span className="hint">Scaled to {p.trialKwp} kWp</span></div>
                    <div className="seg" role="group" aria-label="Design day">
                      <button aria-pressed={p.designMonth == null && p.designDay === 'worst'} onClick={() => update({ designDay: 'worst', designMonth: null })}>Worst month</button>
                      <button aria-pressed={p.designMonth == null && p.designDay === 'annual'} onClick={() => update({ designDay: 'annual', designMonth: null })}>Annual average</button>
                      <select aria-label="Design month" value={p.designMonth ?? ''} onChange={e => update({ designMonth: e.target.value === '' ? null : +e.target.value })}>
                        <option value="">Any month…</option>{MONTHS.map((m, i) => <option key={m} value={i}>{FULL[i]}</option>)}
                      </select>
                    </div>
                    <EChart option={dayChart} height={290} label="Design day hourly output" />
                  </div>
                  <div className="chart-card">
                    <div className="ch-h"><h3>Output through the year</h3><span className="hint">Average kW by hour and month at {p.trialKwp} kWp</span></div>
                    <EChart option={heat} height={350} label="Heatmap of output by hour and month" />
                  </div>
                </div>

                {g.source !== 'test-data' && <LossesCard p={p} update={update} kwp={pvgisKwp(p)} canEdit={editRef.current} />}

                <details className="src">
                  <summary>Data source and settings stored with this project</summary>
                  <dl>
                    {([
                      ['Source', g.source === 'test-data' ? 'Test data, not this site' : g.source === 'offline-table' ? `Built-in table: ${g.storedSite} (${g.storedKm} km away), PVGIS` : 'PVGIS (EU Joint Research Centre)'],
                      ['Location', `${g.inputLat}, ${g.inputLon}${g.elevation != null ? `, ${g.elevation} m` : ''}`],
                      ['Tilt / bearing', `${g.inputTilt}° / ${g.inputBearing}°`], ['System loss', `${g.inputLossPct}%`], ['Horizon', g.inputShading ? 'Terrain plus near obstacles' : 'Terrain (PVGIS)'], ['Reference size', `${g.inputPeakKwp} kWp`],
                      ['Radiation data', g.radiationDb ?? '–'], ['Weather data', g.meteoDb ?? '–'], ['Years', g.years ?? '–'],
                      ['Fetched', new Date(g.fetchedAt).toLocaleString('en-KE', { timeZone: 'Africa/Nairobi' })]
                    ] as [string, string][]).map(([k, v]) => <div key={k}><dt>{k}</dt><dd>{v}</dd></div>)}
                  </dl>
                </details>
              </>
            ) : status.kind === 'idle' && !g?.monthlyDays && (
              <div className="empty"><p>Set the site on the map and generation loads automatically.</p></div>
            )}
            {g?.source !== 'test-data' && <button className="ghost" onClick={() => { update({ generation: acmeTestGeneration() }); setStatus({ kind: 'ok' }); }}>Use test data instead</button>}
          </div>
          <div className="next"><button className="pri" onClick={() => go(2)}>Next: load</button></div>
        </section>
      </main>
      )}
    </div>
  );
}

/** Plan view of the array's facing direction and tilt. */
function Compass({ bearing, tilt }: { bearing: number; tilt: number }) {
  const r = 46, a = ((bearing - 90) * Math.PI) / 180;
  return (
    <div className="compass">
      <svg width="120" height="120" viewBox="-60 -60 120 120" aria-hidden="true">
        <circle r={r} fill="none" stroke="#e4e6ea" strokeWidth="8" />
        {['N', 'E', 'S', 'W'].map((d, i) => <text key={d} x={Math.sin((i * Math.PI) / 2) * (r + 1)} y={-Math.cos((i * Math.PI) / 2) * (r + 1) + 4} textAnchor="middle" className={d === 'N' ? 'n' : ''}>{d}</text>)}
        <line x1="0" y1="0" x2={Math.cos(a) * (r - 10)} y2={Math.sin(a) * (r - 10)} stroke="#ff7a00" strokeWidth="5" strokeLinecap="round" />
        <circle r="6" fill="#14161a" />
      </svg>
      <div><b>Faces {bearing}°</b><span>{['north', 'north-east', 'east', 'south-east', 'south', 'south-west', 'west', 'north-west'][Math.round((((bearing % 360) + 360) % 360) / 45) % 8]}, tilted {tilt}°</span></div>
    </div>
  );
}

function Logo() {
  return (
    <svg width="34" height="34" viewBox="0 0 34 34" aria-hidden="true">
      <circle cx="17" cy="17" r="8" fill="#ffb800" />
      <path d="M17 2v4M17 28v4M2 17h4M28 17h4M6.4 6.4l2.8 2.8M24.8 24.8l2.8 2.8M6.4 27.6l2.8-2.8M24.8 9.2l2.8-2.8" stroke="#ffb800" strokeWidth="2.4" strokeLinecap="round" />
    </svg>
  );
}
