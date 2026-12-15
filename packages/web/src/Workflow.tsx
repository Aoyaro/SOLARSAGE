import { useEffect, useState } from 'react';
import { CompanyDetails } from './Proposal';
import type { Project } from '@solarsage/engine';
import {
  createCompany, team, invite, cancelInvite, setRoles, removeMember, setStage, history, comment, hasRole,
  ROLES, ROLE_NAMES, STAGES, STAGE_NAMES, MOVES, EDITORS, type Company, type Member, type Invite, type Event, type Role, type Stage,
} from './cloud';

const when = (s: string) => new Date(s).toLocaleString('en-KE', { timeZone: 'Africa/Nairobi', day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });
const err = (e: unknown) => (e instanceof Error ? e.message : String(e));

/** First sign-in with no company: create one (you become its admin), or wait for an invite. */
export function CompanySetup({ onCreated, email }: { onCreated: (id: string) => void; email: string }) {
  const [name, setName] = useState(''), [busy, setBusy] = useState(false), [msg, setMsg] = useState('');
  return (
    <main className="page"><section className="load"><div className="gate">
      <h2>Set up your company</h2>
      <p>Projects, staff and the 7-day free trial belong to a company. Create yours and you become its admin; then invite your technicians, designers and sales staff.</p>
      <form className="row center" onSubmit={async e => { e.preventDefault(); setBusy(true); setMsg(''); try { onCreated(await createCompany(name)); } catch (x) { setMsg(err(x)); } finally { setBusy(false); } }}>
        <input aria-label="Company name" placeholder="Company name" required value={name} onChange={e => setName(e.target.value)} />
        <button className="pri" disabled={busy}>{busy ? 'Creating…' : 'Create company'}</button>
      </form>
      {msg && <div className="check fail"><p>{msg}</p></div>}
      <p className="hint">Joining an existing company? Ask its admin to invite <b>{email}</b>, then sign out and back in.</p>
    </div></section></main>
  );
}

/** Admin page: staff, their roles, and invitations. */
export function TeamPage({ company, me }: { company: Company; me: string }) {
  const [members, setMembers] = useState<Member[]>([]), [invites, setInvites] = useState<Invite[]>([]);
  const [email, setEmail] = useState(''), [roles, setNewRoles] = useState<Role[]>(['technician']);
  const [msg, setMsg] = useState<{ bad: boolean; text: string } | null>(null);
  const load = () => team(company.id).then(t => { setMembers(t.members); setInvites(t.invites); }).catch(e => setMsg({ bad: true, text: err(e) }));
  useEffect(() => { load(); }, [company.id]); // eslint-disable-line react-hooks/exhaustive-deps
  const act = async (f: () => Promise<unknown>, ok?: string) => { setMsg(null); try { await f(); await load(); if (ok) setMsg({ bad: false, text: ok }); } catch (e) { setMsg({ bad: true, text: err(e) }); } };
  const toggle = (rs: Role[], r: Role) => (rs.includes(r) ? rs.filter(x => x !== r) : [...rs, r]);
  const admin = company.roles.includes('admin');

  return (
    <main className="page"><section className="load">
      <div className="card">
        <div className="card-h"><h2>Team <small>{company.name}</small></h2></div>
        <div className="tbl"><table>
          <thead><tr><th>Staff</th>{ROLES.map(r => <th key={r}>{ROLE_NAMES[r]}</th>)}<th /></tr></thead>
          <tbody>{members.map(m => (
            <tr key={m.user_id}>
              <td>{m.email}{m.user_id === me && ' (you)'}</td>
              {ROLES.map(r => <td key={r}><input type="checkbox" aria-label={`${m.email} ${ROLE_NAMES[r]}`} checked={m.roles.includes(r)} disabled={!admin || (m.user_id === me && r === 'admin')}
                onChange={() => act(() => setRoles(company.id, m.user_id, toggle(m.roles, r)))} /></td>)}
              <td>{admin && m.user_id !== me && <button className="link del" onClick={() => act(() => removeMember(company.id, m.user_id))}>Remove</button>}</td>
            </tr>))}
          </tbody>
        </table></div>
        {admin && <>
          <h3>Invite staff</h3>
          <form className="row" onSubmit={e => { e.preventDefault(); act(() => invite(company.id, email, roles), `Invited ${email}. Ask them to open SolarSage PV Studio and create an account with that email; they join ${company.name} automatically.`).then(() => setEmail('')); }}>
            <input type="email" required placeholder="Email" aria-label="Email to invite" value={email} onChange={e => setEmail(e.target.value)} />
            {ROLES.map(r => <label key={r} className="chk"><input type="checkbox" checked={roles.includes(r)} onChange={() => setNewRoles(toggle(roles, r))} /> {ROLE_NAMES[r]}</label>)}
            <button className="pri" disabled={!roles.length}>Invite</button>
          </form>
          {invites.length > 0 && <div className="tbl"><table><thead><tr><th>Waiting to join</th><th>Roles</th><th>Invited</th><th /></tr></thead><tbody>
            {invites.map(i => <tr key={i.email}><td>{i.email}</td><td>{i.roles.map(r => ROLE_NAMES[r]).join(', ')}</td><td>{when(i.created_at)}</td><td><button className="link del" onClick={() => act(() => cancelInvite(company.id, i.email))}>Cancel</button></td></tr>)}
          </tbody></table></div>}
        </>}
        {msg && <div className={`check ${msg.bad ? 'fail' : 'ok'}`}><p>{msg.text}</p></div>}
        <p className="hint">Technicians do site visits and load surveys. Designers size the system. Sales turn designs into proposals and quotes. Project managers run installation. Admins manage staff and see everything. One person can hold several roles.</p>
      </div>
      {admin && <CompanyDetails cid={company.id} canEdit />}
    </section></main>
  );
}

/** Which stage each role works on, for the "Your work" filter. */
const MY_STAGES: Record<Role, Stage[]> = { admin: [...STAGES], technician: ['site_visit'], designer: ['design'], sales: ['proposal'], pm: ['won', 'implementation'] };

/** All company projects, grouped by stage. */
export function Board({ projects, company, open, create }: { projects: Project[]; company: Company; open: (id: string | number) => void; create: () => void }) {
  const [mine, setMine] = useState(!company.roles.includes('admin'));
  const want = new Set(company.roles.flatMap(r => MY_STAGES[r]));
  const shown = projects.filter(p => !mine || want.has((p.stage ?? 'site_visit') as Stage));
  const canStart = hasRole(company.roles, ['technician', 'designer']);
  return (
    <main className="page"><section className="load">
      <div className="row between">
        <h2 className="h">Projects <small>{company.name}</small></h2>
        <div className="row">
          <label className="chk"><input type="checkbox" checked={mine} onChange={e => setMine(e.target.checked)} /> Only stages I work on</label>
          {canStart && <button className="pri" onClick={create}>New site visit</button>}
        </div>
      </div>
      <div className="board">
        {STAGES.filter(s => !mine || want.has(s)).map(s => {
          const list = shown.filter(p => (p.stage ?? 'site_visit') === s);
          return (
            <div key={s} className={`col st-${s}`}>
              <h3>{STAGE_NAMES[s]} <span className="tag">{list.length}</span></h3>
              {list.map(p => (
                <button key={String(p.id)} className="pcard" onClick={() => open(p.id!)}>
                  <b>{p.name || 'Untitled'}</b><span>{p.siteName || 'No site name'}</span>
                  <small>Updated {when(p.updatedAt)}</small>
                </button>
              ))}
              {!list.length && <p className="hint">None</p>}
            </div>
          );
        })}
      </div>
    </section></main>
  );
}

/** Top of an open company project: its stage, the moves your role allows, and the history with comments. */
export function StageBar({ p, company, email, onMoved, unsaved }: { p: Project; company: Company; email: string; onMoved: () => void; unsaved: boolean }) {
  const stage = (p.stage ?? 'site_visit') as Stage;
  const pid = String(p.id);
  const [events, setEvents] = useState<Event[]>([]), [note, setNote] = useState(''), [busy, setBusy] = useState(false), [msg, setMsg] = useState('');
  const [showLog, setShowLog] = useState(false);
  const load = () => history(company.id, pid).then(setEvents).catch(() => setEvents([]));
  useEffect(() => { load(); setNote(''); setMsg(''); }, [pid, stage]); // eslint-disable-line react-hooks/exhaustive-deps
  const moves = MOVES.filter(m => m.from === stage && hasRole(company.roles, m.roles));
  const canEdit = hasRole(company.roles, EDITORS[stage]);
  const go = async (to: Stage, needsNote?: boolean) => {
    if (needsNote && !note.trim()) { setMsg('Write what needs fixing in the note box first.'); return; }
    if (unsaved) { setMsg('Your latest changes are still saving. Try again in a moment (you need a connection).'); return; }
    setBusy(true); setMsg('');
    try { await setStage(company.id, pid, to, note); setNote(''); onMoved(); await load(); } catch (e) { setMsg(err(e)); } finally { setBusy(false); }
  };
  const post = async () => { if (!note.trim()) return; setBusy(true); try { await comment(company.id, pid, note.trim(), email); setNote(''); await load(); setShowLog(true); } catch (e) { setMsg(err(e)); } finally { setBusy(false); } };
  const last = events.find(e => e.kind === 'stage' && e.stage_to === stage && e.body);
  const idx = STAGES.indexOf(stage);

  return (
    <div className="stagebar">
      <ol className="flow">{STAGES.filter(s => s !== 'lost' || stage === 'lost').map(s => <li key={s} className={s === stage ? 'now' : STAGES.indexOf(s) < idx && s !== 'lost' ? 'done' : ''}>{STAGE_NAMES[s]}</li>)}</ol>
      {last && <div className={`check ${MOVES.find(m => m.to === stage && m.from === last.stage_from)?.back ? 'warn' : 'ok'}`}><b>Note from {last.email ?? 'a colleague'}</b><p>{last.body}</p></div>}
      {!canEdit && <p className="hint">View only: at the {STAGE_NAMES[stage]} stage this project is edited by {EDITORS[stage].map(r => ROLE_NAMES[r]).join(' or ') || 'an admin'}.</p>}
      <div className="row">
        <input className="grow" aria-label="Note or comment" placeholder="Note for the next person, or a comment" value={note} onChange={e => setNote(e.target.value)} />
        <button onClick={post} disabled={busy || !note.trim()}>Comment</button>
        {moves.map(m => <button key={m.to} className={m.back ? '' : 'pri'} disabled={busy} onClick={() => go(m.to, m.needsNote)}>{m.label}</button>)}
        <button className="link" onClick={() => setShowLog(s => !s)}>{showLog ? 'Hide' : 'Show'} history ({events.length})</button>
      </div>
      {msg && <div className="check fail"><p>{msg}</p></div>}
      {showLog && <ul className="log">{events.map(e => <li key={e.id}><small>{when(e.at)} · {e.email ?? ''}</small> {e.kind === 'stage' ? <b>{STAGE_NAMES[e.stage_from!]} → {STAGE_NAMES[e.stage_to!]}</b> : null} {e.body}</li>)}{!events.length && <li className="hint">No history yet.</li>}</ul>}
    </div>
  );
}
