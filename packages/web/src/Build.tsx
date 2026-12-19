import { useEffect, useMemo, useState } from 'react';
import {
  defaultTasks, materialsFrom, mergeMaterials, vocWindow, irMinMohm, stringResult, SYSTEM_CHECKS,
  type Project, type Implementation, type ImplTask, type ImplMaterial, type MaterialStatus, type StringTest, type TestResult,
} from '@solarsage/engine';
import { panelBlockers } from './Panels';
import { boqFrom } from './Boq';
import { isNative } from './native';
import { loadCompanyProfile, type CompanyProfile } from './cloud';

const n0 = (v: number) => v.toLocaleString('en-KE', { maximumFractionDigits: 0 });
const nairobiDate = (d = new Date()) => d.toLocaleDateString('en-CA', { timeZone: 'Africa/Nairobi' });
const longDate = (s: string) => new Date(s + 'T12:00:00+03:00').toLocaleDateString('en-KE', { day: 'numeric', month: 'long', year: 'numeric' });
const STATUS: MaterialStatus[] = ['needed', 'ordered', 'delivered', 'installed'];
const STATUS_NAME: Record<MaterialStatus, string> = { needed: 'Needed', ordered: 'Ordered', delivered: 'On site', installed: 'Installed' };
const RES: Record<TestResult, string> = { pass: 'Pass', fail: 'Fail', pending: '–' };
const num = (v: string) => (v.trim() === '' ? null : Number.isFinite(+v) ? +v : null);

/** Step 10: installation tasks, materials and commissioning, with a printable commissioning report. */
export function BuildStep({ p, update, day, go, cid, email }: { p: Project; update: (x: Partial<Project>) => void; day: { kw: number[]; label: string } | null; go: (i: number) => void; cid: string | null; email: string }) {
  const r = useMemo(() => panelBlockers(p, day), [p, day]);
  const b = useMemo(() => boqFrom(p, r), [r, p]);
  const [tab, setTab] = useState<'tasks' | 'materials' | 'tests' | 'report'>('tasks');
  const [co, setCo] = useState<CompanyProfile>({});
  const [newTask, setNewTask] = useState('');
  useEffect(() => { loadCompanyProfile(cid).then(setCo).catch(() => setCo({})); }, [cid]);

  if (!day || !r.d || !b || r.blockers.length) return <div className="card"><div className="card-h"><h2>Installation and commissioning</h2><span className="tag">Step 10</span></div><div className="empty"><p>Finish the design first{r.blockers.length ? `: ${r.blockers[0]}` : '.'}</p><button className="pri" onClick={() => go(6)}>Go to panels</button></div></div>;

  const im: Implementation = p.impl ?? {};
  const set = (x: Partial<Implementation>) => update({ impl: { ...im, ...x } });
  const tasks = im.tasks ?? defaultTasks();
  const setTask = (id: string, x: Partial<ImplTask>) => set({ tasks: tasks.map(t => (t.id === id ? { ...t, ...x } : t)) });
  const gridTie = p.systemType === 'grid-tie';
  const CHECKS = gridTie ? SYSTEM_CHECKS.filter(c => c.group !== 'Battery' && c.id !== 'changeover') : SYSTEM_CHECKS;
  const materials = mergeMaterials(im.materials, materialsFrom(b.lines, { fuses: !!r.sc?.fusesNeeded }).filter(m => !(gridTie && (m.key.startsWith('bos-bat') || m.key === 'bos-changeover'))));
  const setMat = (key: string, x: Partial<ImplMaterial>) => set({ materials: materials.map(m => (m.key === key ? { ...m, ...x } : m)) });
  const S = r.S!, T = r.T!, panel = r.panel;
  const w = vocWindow(panel, S, r.tColdC, r.tCellHotC);
  const irMin = irMinMohm(w.max);
  const strings: StringTest[] = Array.from({ length: T }, (_, i) => im.strings?.[i] ?? {});
  const setStr = (i: number, x: Partial<StringTest>) => set({ strings: strings.map((s, j) => (j === i ? { ...s, ...x } : s)) });
  const results = strings.map(s => stringResult(s, w, irMin));
  const checks = im.checks ?? {};
  const setCheck = (id: string, x: { ok?: boolean | null; value?: string }) => set({ checks: { ...checks, [id]: { ...checks[id], ...x } } });
  const done = tasks.filter(t => t.done).length;
  const onSite = materials.filter(m => m.status === 'delivered' || m.status === 'installed').length;
  const strPass = results.filter(x => x.all === 'pass').length, strFail = results.filter(x => x.all === 'fail').length;
  const chkDone = CHECKS.filter(c => checks[c.id]?.ok != null).length, chkFail = CHECKS.filter(c => checks[c.id]?.ok === false).length;
  const allPass = strPass === T && chkDone === CHECKS.length && chkFail === 0;
  const print = () => { document.body.classList.add('printing-doc'); setTimeout(() => { window.print(); document.body.classList.remove('printing-doc'); }, 50); };
  const groups = [...new Set(CHECKS.map(c => c.group))];
  const yn = (v: boolean | null | undefined, on: (v: boolean | null) => void) => (
    <span className="yn">{[true, false].map(o => <button key={String(o)} className={v === o ? (o ? 'on ok' : 'on bad') : ''} onClick={() => on(v === o ? null : o)}>{o ? 'OK' : 'Fault'}</button>)}</span>
  );

  return (
    <div className="proposal">
      <div className="card no-print">
        <div className="card-h"><h2>Installation and commissioning</h2><span className="tag">Step 10</span></div>
        <div className="kpis4">
          <button className={`kt${tab === 'tasks' ? ' on' : ''}`} onClick={() => setTab('tasks')}><b>{done}/{tasks.length}</b><span>Tasks done</span></button>
          <button className={`kt${tab === 'materials' ? ' on' : ''}`} onClick={() => setTab('materials')}><b>{onSite}/{materials.length}</b><span>Materials on site</span></button>
          <button className={`kt${tab === 'tests' ? ' on' : ''}${strFail || chkFail ? ' bad' : ''}`} onClick={() => setTab('tests')}><b>{strPass}/{T} · {chkDone - chkFail}/{CHECKS.length}</b><span>Strings · checks passed</span></button>
          <button className={`kt${tab === 'report' ? ' on' : ''}${allPass ? ' good' : ''}`} onClick={() => setTab('report')}><b>{im.commissionedOn ? longDate(im.commissionedOn) : allPass ? 'Ready' : 'Not yet'}</b><span>Commissioning report</span></button>
        </div>

        {tab === 'tasks' && <>
          <div className="tbl"><table className="wide"><thead><tr><th>Done</th><th>Task</th><th>Who</th><th>Due</th><th /></tr></thead><tbody>
            {tasks.map(t => <tr key={t.id} className={t.done ? 'muted' : ''}>
              <td><input type="checkbox" aria-label={`${t.title} done`} checked={!!t.done} onChange={e => setTask(t.id, e.target.checked ? { done: true, doneAt: new Date().toISOString(), doneBy: email || undefined } : { done: false, doneAt: undefined, doneBy: undefined })} /></td>
              <td>{t.title}{t.done && t.doneAt && <small className="hint"> · {new Date(t.doneAt).toLocaleDateString('en-KE', { timeZone: 'Africa/Nairobi', day: 'numeric', month: 'short' })}{t.doneBy ? `, ${t.doneBy}` : ''}</small>}</td>
              <td><input className="cell" value={t.assignee ?? ''} placeholder="Name" onChange={e => setTask(t.id, { assignee: e.target.value })} /></td>
              <td><input className="cell" type="date" value={t.due ?? ''} onChange={e => setTask(t.id, { due: e.target.value })} /></td>
              <td><button className="link del" onClick={() => set({ tasks: tasks.filter(x => x.id !== t.id) })}>Remove</button></td>
            </tr>)}
          </tbody></table></div>
          <form className="row" onSubmit={e => { e.preventDefault(); if (!newTask.trim()) return; set({ tasks: [...tasks, { id: `t${Date.now()}`, title: newTask.trim() }] }); setNewTask(''); }}>
            <input className="grow" placeholder="Add a task" value={newTask} onChange={e => setNewTask(e.target.value)} /><button>Add task</button>
          </form>
        </>}

        {tab === 'materials' && <>
          <p className="hint">Equipment and quantities come from the design and update when it changes. Fill in the quantities for cables and accessories.</p>
          <div className="tbl"><table className="wide"><thead><tr><th>Item</th><th>Qty</th><th>Unit</th><th>Status</th><th>Note</th></tr></thead><tbody>
            {materials.map(m => <tr key={m.key}>
              <td>{m.item}</td>
              <td>{m.fromDesign ? n0(m.qty ?? 0) : <input className="cell num" type="number" min="0" value={m.qty ?? ''} onChange={e => setMat(m.key, { qty: num(e.target.value) })} />}</td>
              <td>{m.unit}</td>
              <td><select className={`st-${m.status}`} value={m.status} onChange={e => setMat(m.key, { status: e.target.value as MaterialStatus })}>{STATUS.map(s => <option key={s} value={s}>{STATUS_NAME[s]}</option>)}</select></td>
              <td><input className="cell" value={m.note ?? ''} placeholder="Supplier, delivery note…" onChange={e => setMat(m.key, { note: e.target.value })} /></td>
            </tr>)}
          </tbody></table></div>
        </>}

        {tab === 'tests' && <>
          <h3>String tests <small className="hint">{T} strings of {S} × {panel.brand} {panel.watts} W</small></h3>
          <p className="hint">Open-circuit voltage should read between <b>{n0(w.min)} V</b> (hot afternoon) and <b>{n0(w.max)} V</b> (cold morning); about {n0(w.stc)} V at 25 °C. Insulation resistance at least <b>{irMin} MΩ</b>.</p>
          <div className="tbl"><table className="wide"><thead><tr><th>String</th><th>Voc (V)</th><th>Isc (A)</th><th>Insulation (MΩ)</th><th>Polarity</th><th>Result</th></tr></thead><tbody>
            {strings.map((s, i) => <tr key={i}>
              <td>{i + 1}</td>
              <td><input className={`cell num r-${results[i].voc}`} type="number" step="0.1" value={s.voc ?? ''} onChange={e => setStr(i, { voc: num(e.target.value) })} /></td>
              <td><input className="cell num" type="number" step="0.01" value={s.isc ?? ''} onChange={e => setStr(i, { isc: num(e.target.value) })} /></td>
              <td><input className={`cell num r-${results[i].ir}`} type="number" step="0.1" value={s.irMohm ?? ''} onChange={e => setStr(i, { irMohm: num(e.target.value) })} /></td>
              <td>{yn(s.polarity, v => setStr(i, { polarity: v }))}</td>
              <td className={`res r-${results[i].all}`}>{RES[results[i].all]}</td>
            </tr>)}
          </tbody></table></div>
          <h3>System checks</h3>
          {groups.map(g => <div key={g} className="chkgroup"><h4>{g}</h4>
            {CHECKS.filter(c => c.group === g).map(c => <div key={c.id} className="chkrow">
              <span>{c.label}</span>
              {c.value && <input className="cell num" aria-label={`${c.label} (${c.value})`} placeholder={c.value} value={checks[c.id]?.value ?? ''} onChange={e => setCheck(c.id, { value: e.target.value })} />}
              {yn(checks[c.id]?.ok, v => setCheck(c.id, { ok: v }))}
            </div>)}
          </div>)}
          <label className="field"><span>Notes</span><div className="inp"><textarea rows={2} value={im.notes ?? ''} onChange={e => set({ notes: e.target.value })} /></div></label>
        </>}

        {tab === 'report' && <>
          {!allPass && <div className="check warn"><b>Not ready to sign off</b><p>{T - strPass} string{T - strPass === 1 ? '' : 's'} and {CHECKS.length - chkDone + chkFail} check{CHECKS.length - chkDone + chkFail === 1 ? '' : 's'} still need a pass. The report below shows what is outstanding.</p></div>}
          <div className="row">
            <label className="field"><span>Commissioned on</span><div className="inp"><input type="date" value={im.commissionedOn ?? ''} onChange={e => set({ commissionedOn: e.target.value || undefined })} /></div></label>
            <label className="field"><span>Commissioned by</span><div className="inp"><input value={im.commissionedBy ?? ''} placeholder={email} onChange={e => set({ commissionedBy: e.target.value })} /></div></label>
            {!isNative() ? <button className="pri" onClick={print}>Print or save as PDF</button> : <span className="hint">Open SolarSage PV Studio on a computer to print.</span>}
          </div>
        </>}
      </div>

      {tab === 'report' && <article className="doc" aria-label="Commissioning report">
        <div className="doc-h">
          <div className="doc-co">{co.logo && <img src={co.logo} alt="" />}<div><b>{co.legalName || 'Your company name'}</b><span>{[co.address, co.phone, co.email].filter(Boolean).join(' · ')}</span></div></div>
          <div className="doc-q"><h1>Commissioning report</h1><table><tbody>
            <tr><td>Project</td><td>{p.name}</td></tr><tr><td>Date</td><td>{im.commissionedOn ? longDate(im.commissionedOn) : longDate(nairobiDate())}</td></tr>
          </tbody></table></div>
        </div>
        <section className="doc-to">
          <div><small>Client</small><b>{p.client?.name || '–'}</b><span>{[p.client?.address, p.client?.phone].filter(Boolean).join(' · ')}</span></div>
          <div><small>Site</small><b>{p.siteName || p.name}</b><span>{p.lat.toFixed(4)}, {p.lon.toFixed(4)}</span></div>
        </section>
        <h2>System installed</h2>
        <table className="doc-t"><tbody>
          {b.lines.filter(l => !l.key.startsWith('x-') && l.key !== 'mounting').map(l => <tr key={l.key}><td>{l.item}</td><td>{n0(l.qty)} {l.unit === 'unit' ? '' : l.unit === 'panel' ? 'panels' : l.unit}</td></tr>)}
          <tr><td>Array layout</td><td>{T} strings × {S} panels</td></tr>
        </tbody></table>
        <h2>String tests</h2>
        <table className="doc-t"><thead><tr><th>String</th><th>Voc (V)</th><th>Isc (A)</th><th>Insulation (MΩ)</th><th>Polarity</th><th>Result</th></tr></thead><tbody>
          {strings.map((s, i) => <tr key={i}><td>{i + 1}</td><td>{s.voc ?? '–'}</td><td>{s.isc ?? '–'}</td><td>{s.irMohm ?? '–'}</td><td>{s.polarity == null ? '–' : s.polarity ? 'Correct' : 'Wrong'}</td><td className={`res r-${results[i].all}`}>{RES[results[i].all]}</td></tr>)}
        </tbody></table>
        <p className="doc-p small">Accepted range: Voc {n0(w.min)} to {n0(w.max)} V; insulation at least {irMin} MΩ.</p>
        <h2>System checks</h2>
        <table className="doc-t"><tbody>
          {CHECKS.map(c => { const k = checks[c.id]; return <tr key={c.id}><td>{c.label}{k?.value ? `: ${k.value} ${c.value}` : ''}</td><td className={`res r-${k?.ok == null ? 'pending' : k.ok ? 'pass' : 'fail'}`}>{k?.ok == null ? '–' : k.ok ? 'OK' : 'Fault'}</td></tr>; })}
        </tbody></table>
        {im.notes && <><h2>Notes</h2><p className="pre">{im.notes}</p></>}
        <section className="doc-sign">
          <div><span>Commissioned by {im.commissionedBy || ''}</span><i />Name, signature and date</div>
          <div><span>Accepted for the client</span><i />Name, signature and date</div>
        </section>
      </article>}
    </div>
  );
}
