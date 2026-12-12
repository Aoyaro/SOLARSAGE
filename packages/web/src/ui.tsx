export function Field({ label, unit, children }: { label: string; unit?: string; children: React.ReactNode }) {
  return <label className="field"><span>{label}</span><div className="inp">{children}{unit && <em>{unit}</em>}</div></label>;
}

export function Kpi({ value, unit, label, accent }: { value: string; unit?: string; label: string; accent?: boolean }) {
  return <div className={accent ? 'kpi accent' : 'kpi'}><b>{value}{unit && <small> {unit}</small>}</b><span>{label}</span></div>;
}


/**
 * Owner view: formulas and hourly working are shown only when it is on. Turned on in this browser by
 * opening the site with ?owner=on and off with ?owner=off. This hides the working on screen; it is not
 * protection, because the calculations still run in the browser (that comes with accounts and server-side maths).
 */
const OWNER_KEY = 'solarsage.owner';
export function initOwner() {
  try {
    const q = new URLSearchParams(location.search).get('owner');
    if (q === 'on') localStorage.setItem(OWNER_KEY, '1');
    if (q === 'off') localStorage.removeItem(OWNER_KEY);
    if (q) history.replaceState(null, '', location.pathname + location.hash);
  } catch { /* storage blocked */ }
}
export function isOwner() { try { return localStorage.getItem(OWNER_KEY) === '1'; } catch { return false; } }
export function OwnerOnly({ children }: { children: React.ReactNode }) { return isOwner() ? <>{children}</> : null; }
