import { useEffect, useState } from 'react';
import { supabase, redirectTo, ROLE_NAMES, team, startPayment, type Access, type User, type Company } from './cloud';
import { isNative } from './native';

type Mode = 'signin' | 'signup' | 'reset' | 'newpass';

export function accessLabel(a: Access) {
  if (a.kind === 'owner') return 'Owner';
  if (a.kind === 'subscribed') return `Subscribed, ${a.daysLeft} day${a.daysLeft === 1 ? '' : 's'} left`;
  if (a.kind === 'trial') return `Free trial, ${a.daysLeft} day${a.daysLeft === 1 ? '' : 's'} left`;
  if (a.kind === 'expired') return 'Trial ended';
  if (a.kind === 'no-company') return 'Set up company';
  return 'Not signed in';
}

/** Sign in, create an account, reset a password, or (signed in) see the plan and sign out. */
export function AccountPanel({ user, access, sync, recovery, onClose, companies, company, pick }: { user: User | null; access: Access; sync: string; recovery: boolean; onClose: () => void; companies: Company[]; company: Company | null; pick: (id: string) => void }) {
  const [mode, setMode] = useState<Mode>(recovery ? 'newpass' : 'signin');
  const [email, setEmail] = useState(''), [pass, setPass] = useState('');
  const [busy, setBusy] = useState(false), [msg, setMsg] = useState<{ bad: boolean; text: string } | null>(null);

  const run = async (f: () => Promise<string | void>) => {
    setBusy(true); setMsg(null);
    try { const t = await f(); if (t) setMsg({ bad: false, text: t }); }
    catch (e) { setMsg({ bad: true, text: e instanceof Error ? e.message : String(e) }); }
    finally { setBusy(false); }
  };
  const check = (r: { error: { message: string } | null }) => { if (r.error) throw new Error(r.error.message); };

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    if (mode === 'signin') run(async () => { check(await supabase.auth.signInWithPassword({ email, password: pass })); onClose(); });
    if (mode === 'signup') run(async () => {
      const r = await supabase.auth.signUp({ email, password: pass, options: { emailRedirectTo: redirectTo() } }); check(r);
      if (r.data.session) { onClose(); return; }
      return `Check ${email} for a confirmation link, then come back and sign in. Your 7-day free trial starts when you sign up.`;
    });
    if (mode === 'reset') run(async () => { check(await supabase.auth.resetPasswordForEmail(email, { redirectTo: redirectTo() })); return `If ${email} has an account, a reset link is on its way.`; });
    if (mode === 'newpass') run(async () => { check(await supabase.auth.updateUser({ password: pass })); return 'Password changed. You are signed in.'; });
  };

  return (
    <div className="modal" role="dialog" aria-modal="true" aria-label="Account" onClick={e => { if (e.target === e.currentTarget) onClose(); }}>
      <div className="card">
        <button className="link close" onClick={onClose} aria-label="Close">Close</button>
        {user && mode !== 'newpass' ? (
          <>
            <h2>Your account</h2>
            <p><b>{user.email}</b></p>
            {companies.length > 1 && <label className="field"><span>Company</span><div className="inp"><select value={company?.id ?? ''} onChange={e => pick(e.target.value)}>{companies.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}</select></div></label>}
            {company && <p>{companies.length > 1 ? '' : <>{company.name}: </>}{company.roles.map(r => ROLE_NAMES[r]).join(', ')}</p>}
            <p className={`plan ${access.ok ? 'ok' : 'bad'}`}>{accessLabel(access)}</p>
            {company && <Billing company={company} access={access} />}
            <p className="hint">Projects: {sync}</p>
            <div className="row"><button onClick={() => run(async () => { await supabase.auth.signOut(); onClose(); })} disabled={busy}>Sign out</button></div>
          </>
        ) : (
          <form onSubmit={submit}>
            <h2>{{ signin: 'Sign in', signup: 'Start your 7-day free trial', reset: 'Reset your password', newpass: 'Choose a new password' }[mode]}</h2>
            {mode !== 'newpass' && <label className="field"><span>Email</span><div className="inp"><input type="email" required autoComplete="email" value={email} onChange={e => setEmail(e.target.value)} /></div></label>}
            {mode !== 'reset' && <label className="field"><span>{mode === 'newpass' ? 'New password' : 'Password'}</span><div className="inp"><input type="password" required minLength={8} autoComplete={mode === 'signin' ? 'current-password' : 'new-password'} value={pass} onChange={e => setPass(e.target.value)} /></div></label>}
            {mode === 'signup' && <p className="hint">At least 8 characters. After 7 days the plan is KES 1,000 a month.</p>}
            <div className="row"><button className="pri" type="submit" disabled={busy}>{busy ? 'Please wait…' : { signin: 'Sign in', signup: 'Create account', reset: 'Send reset link', newpass: 'Save password' }[mode]}</button></div>
            {mode === 'signin' && <p className="hint"><button type="button" className="link" onClick={() => setMode('signup')}>New here? Create an account</button> · <button type="button" className="link" onClick={() => setMode('reset')}>Forgot password</button></p>}
            {(mode === 'signup' || mode === 'reset') && <p className="hint"><button type="button" className="link" onClick={() => setMode('signin')}>Back to sign in</button></p>}
          </form>
        )}
        {msg && <div className={`check ${msg.bad ? 'fail' : 'ok'}`}><p>{msg.text}</p></div>}
      </div>
    </div>
  );
}

/** Shown in place of steps 4 to 8 when there is no account or the trial has ended. */
export function AccountGate({ access, open }: { access: Access; open: () => void }) {
  return (
    <main className="page"><section className="load"><div className="gate">
      <h2>{access.kind === 'expired' ? 'Your free trial has ended' : 'Sign in to continue the design'}</h2>
      <p>{access.kind === 'expired'
        ? `The design steps need an active plan. ${isNative() ? 'Your company admin can renew the plan.' : 'A company admin can renew it under Account (KES 1,000 per user a month, M-Pesa or card).'} Your projects stay saved.`
        : 'Site, generation and load are open to everyone. Create a free account to size the inverter, battery and panels and price the system: 7 days free, then KES 1,000 a month. Your projects are saved to your account and open on any device.'}</p>
      <button className="pri" onClick={open}>{access.kind === 'expired' ? (isNative() ? 'Account' : 'Renew the plan') : 'Sign in or start free trial'}</button>
    </div></section></main>
  );
}

/** Pay for the company's plan with Paystack (M-Pesa or card). Web only: app stores do not allow outside payments in the app. */
function Billing({ company, access }: { company: Company; access: Access }) {
  const [months, setMonths] = useState(1);
  const [seats, setSeats] = useState<number | null>(null);
  const [busy, setBusy] = useState(false), [err, setErr] = useState('');
  const admin = company.roles.includes('admin');
  useEffect(() => { if (admin) team(company.id).then(t => setSeats(t.members.length)).catch(() => setSeats(null)); }, [company.id, admin]);
  if (isNative()) return null;
  if (!admin) return access.kind === 'expired' ? <p className="hint">Ask your company admin to renew the plan.</p> : null;
  const pay = async () => {
    setBusy(true); setErr('');
    try { const r = await startPayment(company.id, months); location.href = r.url; }
    catch (e) { setErr((e as Error).message); setBusy(false); }
  };
  return (
    <div className="billing">
      <h3>{access.kind === 'subscribed' ? 'Extend the plan' : 'Subscribe'}</h3>
      <p className="hint">KES 1,000 per user a month{seats != null ? `: ${seats} user${seats === 1 ? '' : 's'} in ${company.name}` : ''}. Pay with M-Pesa or card through Paystack.</p>
      <div className="row">
        <select value={months} onChange={e => setMonths(+e.target.value)} aria-label="How long">
          {[1, 3, 12].map(m => <option key={m} value={m}>{m === 1 ? '1 month' : `${m} months`}{seats != null ? ` · KES ${(1000 * Math.max(1, seats) * m).toLocaleString('en-KE')}` : ''}</option>)}
        </select>
        <button className="pri" onClick={pay} disabled={busy}>{busy ? 'Opening Paystack…' : 'Pay now'}</button>
      </div>
      {err && <div className="check fail"><p>{err}</p></div>}
    </div>
  );
}
