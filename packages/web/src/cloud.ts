import { createClient, type Session, type User } from '@supabase/supabase-js';
import type { Project } from '@solarsage/engine';

// Public values: the anon key only allows what the row-level-security rules in supabase/migrations allow.
const URL = (import.meta.env.VITE_SUPABASE_URL as string | undefined) ?? 'https://dyimhrepwncvbwokqzli.supabase.co';
const ANON = (import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined)
  ?? 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImR5aW1ocmVwd25jdmJ3b2txemxpIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTcxMjkzOTIsImV4cCI6MjExMjcwNTM5Mn0.l_o0lOieqfS9A2WjEnLWb68_wnSp2mC0qriurU5-L14';

export const supabase = createClient(URL, ANON, { auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true } });
export type { Session, User };

export const ROLES = ['admin', 'technician', 'designer', 'sales', 'pm'] as const;
export type Role = (typeof ROLES)[number];
export const ROLE_NAMES: Record<Role, string> = { admin: 'Admin', technician: 'Technician', designer: 'Designer', sales: 'Sales / estimator', pm: 'Project manager' };

export const STAGES = ['site_visit', 'design', 'proposal', 'won', 'lost', 'implementation', 'commissioned'] as const;
export type Stage = (typeof STAGES)[number];
export const STAGE_NAMES: Record<Stage, string> = { site_visit: 'Site visit', design: 'Design', proposal: 'Proposal and quote', won: 'Won', lost: 'Lost', implementation: 'Implementation', commissioned: 'Commissioned' };

/** Stage moves each role may make (admin may make all). Mirrors set_stage() in the SQL, which is what enforces it. */
export const MOVES: { from: Stage; to: Stage; roles: Role[]; label: string; back?: boolean; needsNote?: boolean }[] = [
  { from: 'site_visit', to: 'design', roles: ['technician', 'designer'], label: 'Submit for design' },
  { from: 'design', to: 'site_visit', roles: ['designer'], label: 'Send back to technician', back: true, needsNote: true },
  { from: 'design', to: 'proposal', roles: ['designer'], label: 'Design complete: send to sales' },
  { from: 'proposal', to: 'design', roles: ['sales'], label: 'Send back to designer', back: true, needsNote: true },
  { from: 'proposal', to: 'won', roles: ['sales'], label: 'Client accepted (won)' },
  { from: 'proposal', to: 'lost', roles: ['sales'], label: 'Client declined (lost)', back: true },
  { from: 'lost', to: 'proposal', roles: ['sales'], label: 'Reopen proposal' },
  { from: 'won', to: 'implementation', roles: ['pm'], label: 'Start implementation' },
  { from: 'implementation', to: 'commissioned', roles: ['pm'], label: 'Mark commissioned' },
];

/** Who may edit the design data at each stage (admin always). Mirrors can_edit() in the SQL. */
export const EDITORS: Record<Stage, Role[]> = {
  site_visit: ['technician', 'designer'], design: ['designer'], proposal: ['sales', 'designer'], won: ['pm', 'sales'],
  implementation: ['pm'], lost: [], commissioned: [],
};

export const hasRole = (roles: string[], want: Role[]) => roles.includes('admin') || want.some(r => roles.includes(r));

export type Company = { id: string; name: string; trial_ends_at: string; subscribed_until: string | null; roles: Role[] };
export type Member = { user_id: string; email: string; roles: Role[] };
export type Invite = { email: string; roles: Role[]; created_at: string };
export type Event = { id: number; project_id: string; at: string; email: string | null; kind: 'stage' | 'comment'; stage_from: Stage | null; stage_to: Stage | null; body: string | null };
export type Access = { ok: boolean; kind: 'owner' | 'subscribed' | 'trial' | 'expired' | 'signed-out' | 'no-company'; daysLeft: number };

const must = <T,>(r: { data: T; error: { message: string } | null }): T => { if (r.error) throw new Error(r.error.message); return r.data; };

export async function fetchOwner(): Promise<boolean> {
  const r = await supabase.from('profiles').select('is_owner').maybeSingle();
  return !!r.data?.is_owner;
}

export async function myCompanies(uid: string): Promise<Company[]> {
  await supabase.rpc('accept_invites'); // join any company that invited this email
  const rows = must(await supabase.from('members').select('roles, companies(id, name, trial_ends_at, subscribed_until)').eq('user_id', uid)) as any[];
  return rows.filter(r => r.companies).map(r => ({ ...r.companies, roles: r.roles }));
}

export async function createCompany(name: string): Promise<string> {
  return must(await supabase.rpc('create_company', { company_name: name })) as string;
}

export async function team(cid: string): Promise<{ members: Member[]; invites: Invite[] }> {
  const members = must(await supabase.from('members').select('user_id, email, roles').eq('company_id', cid).order('added_at')) as Member[];
  const inv = await supabase.from('invites').select('email, roles, created_at').eq('company_id', cid).order('created_at');
  return { members, invites: (inv.data ?? []) as Invite[] };
}
export async function invite(cid: string, email: string, roles: Role[]) {
  must(await supabase.from('invites').upsert({ company_id: cid, email: email.trim().toLowerCase(), roles }, { onConflict: 'company_id,email' }));
}
export async function cancelInvite(cid: string, email: string) { must(await supabase.from('invites').delete().eq('company_id', cid).eq('email', email)); }
export async function setRoles(cid: string, uid: string, roles: Role[]) { must(await supabase.from('members').update({ roles }).eq('company_id', cid).eq('user_id', uid)); }
export async function removeMember(cid: string, uid: string) { must(await supabase.from('members').delete().eq('company_id', cid).eq('user_id', uid)); }

/** What this account may do now in this company. */
export function accessFor(user: User | null, company: Company | null, owner: boolean, now = Date.now()): Access {
  if (!user) return { ok: false, kind: 'signed-out', daysLeft: 0 };
  if (owner) return { ok: true, kind: 'owner', daysLeft: Infinity };
  if (!company) return { ok: false, kind: 'no-company', daysLeft: 0 };
  const paid = company.subscribed_until ? Date.parse(company.subscribed_until) : 0;
  if (paid > now) return { ok: true, kind: 'subscribed', daysLeft: Math.ceil((paid - now) / 864e5) };
  const end = Date.parse(company.trial_ends_at);
  return { ok: end > now, kind: end > now ? 'trial' : 'expired', daysLeft: Math.max(0, Math.ceil((end - now) / 864e5)) };
}

export type Row = { id: string; name: string; stage: Stage; data: Project; updated_at: string; deleted: boolean };

export async function pullProjects(cid: string): Promise<Row[]> {
  return must(await supabase.from('projects').select('id, name, stage, data, updated_at, deleted').eq('company_id', cid)) as Row[];
}

const strip = (p: Project) => { const { stage: _s, ...rest } = p as Project & { stage?: string }; return rest; };

/** Save projects: new ones are inserted (they start at Site visit), existing ones updated. Stage is never sent. */
export async function pushProjects(cid: string, ps: Project[], known: Set<string>) {
  const { data: u } = await supabase.auth.getUser();
  for (const p of ps) {
    const id = String(p.id), row = { name: p.name ?? '', data: strip(p), updated_at: p.updatedAt ?? new Date().toISOString(), updated_by: u.user?.id };
    if (known.has(id)) must(await supabase.from('projects').update(row).eq('company_id', cid).eq('id', id));
    else { must(await supabase.from('projects').insert({ ...row, company_id: cid, id })); known.add(id); }
  }
}

export async function setStage(cid: string, pid: string, to: Stage, note?: string) {
  must(await supabase.rpc('set_stage', { c: cid, pid, to_stage: to, note: note ?? null }));
}
export async function history(cid: string, pid: string): Promise<Event[]> {
  return must(await supabase.from('project_events').select('id, project_id, at, email, kind, stage_from, stage_to, body').eq('company_id', cid).eq('project_id', pid).order('at', { ascending: false })) as Event[];
}
export async function comment(cid: string, pid: string, body: string, email: string) {
  must(await supabase.from('project_events').insert({ company_id: cid, project_id: pid, kind: 'comment', body, email }));
}

/** Cloud and this device together: for each project, the newer copy wins; the cloud's stage always wins. */
export function mergeProjects(local: Project[], cloud: Row[]): { merged: Project[]; toPush: Project[] } {
  const t = (s?: string) => (s ? Date.parse(s) : 0);
  const byId = new Map(local.map(p => [String(p.id), p]));
  const toPush: Project[] = [];
  for (const r of cloud) {
    if (r.deleted) { byId.delete(r.id); continue; }
    const l = byId.get(r.id);
    const pick = !l || t(r.updated_at) > t(l.updatedAt) ? { ...r.data, id: r.id } : l;
    byId.set(r.id, { ...pick, stage: r.stage } as Project);
  }
  const cloudIds = new Map(cloud.map(r => [r.id, r]));
  for (const [id, p] of byId) { const c = cloudIds.get(id); if (!c ? true : !c.deleted && t(p.updatedAt) > t(c.updated_at)) toPush.push(p); }
  return { merged: [...byId.values()], toPush };
}

/** Where the confirmation and password-reset emails send people back to. */
export const redirectTo = () => (location.protocol === 'https:' && location.hostname !== 'localhost' ? location.origin + '/' : 'https://solarsage-solarsage.vercel.app/');

/** Letterhead details printed on proposals. Shared by the company (admin edits); on this device only when signed out. */
export type CompanyProfile = { legalName?: string; address?: string; phone?: string; email?: string; website?: string; kraPin?: string; bank?: string; logo?: string };
const LOCAL_PROFILE = 'solarsage.companyProfile';
export async function loadCompanyProfile(cid: string | null): Promise<CompanyProfile> {
  if (!cid) { try { return JSON.parse(localStorage.getItem(LOCAL_PROFILE) ?? '{}'); } catch { return {}; } }
  const r = await supabase.from('companies').select('profile').eq('id', cid).maybeSingle();
  if (r.error) throw new Error(r.error.message.includes('profile') ? 'Company details need the second setup script (002_company_profile.sql) to be run in Supabase.' : r.error.message);
  return (r.data?.profile ?? {}) as CompanyProfile;
}
export async function saveCompanyProfile(cid: string | null, prof: CompanyProfile) {
  if (!cid) { localStorage.setItem(LOCAL_PROFILE, JSON.stringify(prof)); return; }
  const r = await supabase.from('companies').update({ profile: prof }).eq('id', cid).select('id');
  if (r.error) throw new Error(r.error.message);
  if (!r.data?.length) throw new Error('Only an admin can change the company details.');
}

/** Start a Paystack checkout for the company's subscription (admins, web only). Returns the checkout URL. */
export async function startPayment(cid: string, months: number): Promise<{ url: string; kes: number; seats: number }> {
  const { data } = await supabase.auth.getSession();
  const token = data.session?.access_token;
  if (!token) throw new Error('Sign in first.');
  const base = (import.meta.env.VITE_API_BASE as string | undefined) ?? '/api/';
  let r: Response;
  try { r = await fetch(`${base}paystack?action=init`, { method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` }, body: JSON.stringify({ companyId: cid, months }) }); }
  catch { throw new Error('Could not reach the SolarSage server.'); }
  const body = await r.json().catch(() => ({})) as { url?: string; kes?: number; seats?: number; message?: string };
  if (!r.ok || !body.url) throw new Error(body.message ?? `Server error ${r.status}`);
  return body as { url: string; kes: number; seats: number };
}
