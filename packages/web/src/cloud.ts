import { createClient, type Session, type User } from '@supabase/supabase-js';
import type { Project } from '@solarsage/engine';

// Public values: the anon key only allows what the row-level-security rules in supabase/migrations allow.
const URL = (import.meta.env.VITE_SUPABASE_URL as string | undefined) ?? 'https://dyimhrepwncvbwokqzli.supabase.co';
const ANON = (import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined)
  ?? 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImR5aW1ocmVwd25jdmJ3b2txemxpIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTcxMjkzOTIsImV4cCI6MjExMjcwNTM5Mn0.l_o0lOieqfS9A2WjEnLWb68_wnSp2mC0qriurU5-L14';

export const supabase = createClient(URL, ANON, { auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true } });
export type { Session, User };

export type Profile = { trial_ends_at: string; subscribed_until: string | null; is_owner: boolean };
export type Access = { ok: boolean; kind: 'owner' | 'subscribed' | 'trial' | 'expired' | 'signed-out'; daysLeft: number; setupMissing?: boolean };

export const TRIAL_DAYS = 7;

export async function getProfile(): Promise<{ profile: Profile | null; error?: string }> {
  const { data, error } = await supabase.from('profiles').select('trial_ends_at, subscribed_until, is_owner').maybeSingle();
  if (error) return { profile: null, error: error.message };
  return { profile: data as Profile | null };
}

/** What this account may do now. Without the profile row (setup SQL not run yet), the trial counts from sign-up. */
export function accessFor(user: User | null, profile: Profile | null, now = Date.now()): Access {
  if (!user) return { ok: false, kind: 'signed-out', daysLeft: 0 };
  if (profile?.is_owner) return { ok: true, kind: 'owner', daysLeft: Infinity };
  const paid = profile?.subscribed_until ? Date.parse(profile.subscribed_until) : 0;
  if (paid > now) return { ok: true, kind: 'subscribed', daysLeft: Math.ceil((paid - now) / 864e5) };
  const end = profile ? Date.parse(profile.trial_ends_at) : Date.parse(user.created_at) + TRIAL_DAYS * 864e5;
  const daysLeft = Math.max(0, Math.ceil((end - now) / 864e5));
  return { ok: end > now, kind: end > now ? 'trial' : 'expired', daysLeft, setupMissing: !profile };
}

type Row = { id: string; name: string; data: Project; updated_at: string; deleted: boolean };

export async function pullProjects(): Promise<Row[]> {
  const { data, error } = await supabase.from('projects').select('id, name, data, updated_at, deleted');
  if (error) throw new Error(error.message);
  return (data ?? []) as Row[];
}

export async function pushProjects(ps: Project[]) {
  if (!ps.length) return;
  const rows = ps.map(p => ({ id: String(p.id), name: p.name ?? '', data: p, updated_at: p.updatedAt ?? new Date().toISOString(), deleted: false }));
  const { error } = await supabase.from('projects').upsert(rows, { onConflict: 'user_id,id' });
  if (error) throw new Error(error.message);
}

/** Cloud and this device together: for each project, the newer copy wins. */
export function mergeProjects(local: Project[], cloud: Row[]): { merged: Project[]; toPush: Project[] } {
  const t = (s?: string) => (s ? Date.parse(s) : 0);
  const byId = new Map(local.map(p => [String(p.id), p]));
  const toPush: Project[] = [];
  for (const r of cloud) {
    if (r.deleted) continue;
    const l = byId.get(r.id);
    if (!l || t(r.updated_at) > t(l.updatedAt)) byId.set(r.id, { ...r.data, id: l?.id ?? r.data.id ?? r.id });
  }
  const cloudIds = new Map(cloud.map(r => [r.id, r]));
  for (const [id, p] of byId) { const c = cloudIds.get(id); if (!c || t(p.updatedAt) > t(c.updated_at)) toPush.push(p); }
  return { merged: [...byId.values()], toPush };
}

/** Where the confirmation and password-reset emails send people back to. */
export const redirectTo = () => (location.protocol === 'https:' && location.hostname !== 'localhost' ? location.origin + '/' : 'https://solarsage-solarsage.vercel.app/');
