import { useEffect, useMemo, useRef, useState } from 'react';
import { LOSS_ITEMS, defaultLossItems, combinedLossPct, shadingKey, lossWaterfall, validObstacle, type Project, type Obstacle, type LossReport } from '@solarsage/engine';
import { fetchLossReport } from './pvgisClient';
import { EChart, lossWaterfallOption, horizonOption } from './charts';
import { Kpi, OwnerOnly } from './ui';

const fmt = (v: number) => Math.round(v).toLocaleString('en-KE');

/** Step 2 card: itemised system losses, near obstacles, horizon and the annual loss breakdown. */
export function LossesCard({ p, update, kwp, canEdit }: { p: Project; update: (x: Partial<Project>) => void; kwp: number; canEdit: boolean }) {
  const items = p.lossItems ?? null;
  const obstacles = p.obstacles ?? [];
  const shading = shadingKey(obstacles);
  const [status, setStatus] = useState<{ kind: 'idle' | 'loading' | 'error'; msg?: string }>({ kind: 'idle' });
  const [nonce, setNonce] = useState(0);
  const tried = useRef('');

  const setItem = (k: string, v: number) => {
    const next = { ...(items ?? defaultLossItems()), [k]: v };
    update({ lossItems: next, lossPct: combinedLossPct(next) });
  };
  const setOb = (i: number, patch: Partial<Obstacle>) => update({ obstacles: obstacles.map((o, j) => (j === i ? { ...o, ...patch } : o)) });

  const r = p.lossReport;
  const current = (x: LossReport | null | undefined): x is LossReport => !!x && Math.abs(x.kwp - kwp) < 1e-3 && x.lossPct === p.lossPct && x.shading === shading
    && Math.abs(x.lat - p.lat) < 1e-6 && Math.abs(x.lon - p.lon) < 1e-6 && x.tilt === p.tilt && x.bearing === p.bearing;
  const key = JSON.stringify([p.id, kwp, p.lossPct, shading, p.lat, p.lon, p.tilt, p.bearing, nonce]);
  useEffect(() => {
    if (!canEdit || current(r) || tried.current === key) return;
    const ac = new AbortController();
    const t = setTimeout(async () => {
      setStatus({ kind: 'loading' });
      try {
        const rep = await fetchLossReport({ lat: p.lat, lon: p.lon, refKwp: kwp, lossPct: p.lossPct, tilt: p.tilt, bearing: p.bearing, shading }, ac.signal);
        tried.current = key; update({ lossReport: rep }); setStatus({ kind: 'idle' });
      } catch (e) {
        if ((e as Error).name === 'AbortError') return;
        tried.current = key; setStatus({ kind: 'error', msg: (e as Error).message });
      }
    }, 2000);
    return () => { clearTimeout(t); ac.abort(); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key, canEdit]);

  const ok = current(r);
  const w = useMemo(() => (ok ? lossWaterfall(r, items) : null), [ok, r, items]);
  const wOpt = useMemo(() => (w ? lossWaterfallOption(w) : null), [w]);
  const hOpt = useMemo(() => (ok && r.terrain?.length ? horizonOption(r.terrain, r.horizon, p.lat) : null), [ok, r, p.lat]);
  const shadePct = ok && r.hOpen > 0 ? (1 - r.hShaded / r.hOpen) * 100 : 0;
  const pr = ok && r.hOpen > 0 ? (r.eY / (r.hOpen * r.kwp)) * 100 : 0;

  return (
    <div className="chart-card losses">
      <div className="ch-h"><h3>Losses and shading</h3><span className="hint">From PVGIS at {kwp} kWp. Changes here refetch the solar data.</span></div>

      <div className="two">
        <div>
          <h4>System losses</h4>
          {!items ? (
            <p className="hint">Using one figure: {p.lossPct}% (set on the left). <button className="link" disabled={!canEdit} onClick={() => { const d = defaultLossItems(); update({ lossItems: d, lossPct: combinedLossPct(d) }); }}>Itemise it</button></p>
          ) : (
            <>
              <div className="tbl lossitems"><table>
                <tbody>
                  {LOSS_ITEMS.map(i => (
                    <tr key={i.key} title={i.hint}>
                      <td>{i.name}<br /><span className="hint">{i.hint}</span></td>
                      <td><input type="number" step="0.5" min="0" max="50" value={items[i.key] ?? 0} disabled={!canEdit} onChange={e => { const v = parseFloat(e.target.value); if (isFinite(v) && v >= 0 && v < 100) setItem(i.key, v); }} /> %</td>
                    </tr>
                  ))}
                  <tr className="tot"><td>Combined system loss</td><td><b>{p.lossPct}%</b></td></tr>
                </tbody>
              </table></div>
              <button className="link" disabled={!canEdit} onClick={() => update({ lossItems: null })}>Use a single figure instead</button>
            </>
          )}
          <OwnerOnly><p className="hint owner">Owner: combined = 1 − Π(1 − item). PVGIS models temperature, reflection and spectrum itself, so they are not in this list.</p></OwnerOnly>
        </div>

        <div>
          <h4>Near obstacles</h4>
          <p className="hint">Trees, buildings or tanks that block the sky. Directions are compass bearings seen from the array (0 = north, 90 = east). Height angle is how high the top looks above the panels.</p>
          {obstacles.length > 0 && (
            <div className="tbl obst"><table>
              <thead><tr><th>What</th><th>From °</th><th>To °</th><th>Height angle °</th><th /></tr></thead>
              <tbody>
                {obstacles.map((o, i) => (
                  <tr key={i} className={validObstacle(o) ? '' : 'bad'}>
                    <td><input value={o.name} disabled={!canEdit} onChange={e => setOb(i, { name: e.target.value })} /></td>
                    <td><input type="number" min="0" max="359" value={o.from} disabled={!canEdit} onChange={e => setOb(i, { from: +e.target.value })} /></td>
                    <td><input type="number" min="0" max="359" value={o.to} disabled={!canEdit} onChange={e => setOb(i, { to: +e.target.value })} /></td>
                    <td><input type="number" min="0" max="89" step="0.5" value={o.elev} disabled={!canEdit} onChange={e => setOb(i, { elev: +e.target.value })} /></td>
                    <td><button className="link" disabled={!canEdit} onClick={() => update({ obstacles: obstacles.filter((_, j) => j !== i) })} aria-label="Remove">✕</button></td>
                  </tr>
                ))}
              </tbody>
            </table></div>
          )}
          {obstacles.some(o => !validObstacle(o)) && <p className="hint warn">Rows in red are left out: the height angle must be between 0 and 90°.</p>}
          <button className="sm" disabled={!canEdit} onClick={() => update({ obstacles: [...obstacles, { name: `Obstacle ${obstacles.length + 1}`, from: 300, to: 330, elev: 15 }] })}>Add obstacle</button>
          <AngleHelper />
        </div>
      </div>

      {status.kind === 'loading' && <p className="hint">Fetching PVGIS annual totals for the loss breakdown…</p>}
      {status.kind === 'error' && !ok && <p className="hint warn">Loss breakdown not available: {status.msg} <button className="link" onClick={() => setNonce(n => n + 1)}>Retry</button></p>}
      {!ok && status.kind === 'idle' && !canEdit && <p className="hint">The loss breakdown has not been run for these settings.</p>}

      {ok && w && wOpt && (
        <>
          <div className="kpis">
            <Kpi accent value={fmt(r.eY)} unit="kWh" label={`Delivered per year at ${r.kwp} kWp`} />
            <Kpi value={pr.toFixed(1)} unit="%" label="Performance ratio" />
            <Kpi value={shadePct.toFixed(1)} unit="%" label={shading ? 'Lost to terrain and obstacles' : 'Lost to terrain horizon'} />
            <Kpi value={fmt(r.hShaded)} unit="kWh/m²" label="Sun on the panels per year" />
          </div>
          <div className="two">
            <div>
              <h4>Where the energy goes</h4>
              <EChart option={wOpt} height={60 + 34 * (w.steps.length + 2)} label="Annual loss breakdown" />
            </div>
            {hOpt && (
              <div>
                <h4>Horizon and sun path</h4>
                <EChart option={hOpt} height={320} label="Horizon around the site with the sun path" />
                <p className="hint">Where the sun line dips under the shaded area, that part of the day is shaded.</p>
              </div>
            )}
          </div>
          <OwnerOnly><p className="hint owner">Owner: nominal = PVGIS in-plane irradiation without horizon × kWp; then × H(shaded)/H(open), × (1 + l_aoi), × (1 + l_spec), × (1 + l_tg), × (1 − each system item). PVGIS PVcalc totals; any gap over 0.5% to PVGIS E_y is shown as Rounding.</p></OwnerOnly>
        </>
      )}
    </div>
  );
}

/** Height angle from the obstacle's height above the panels and its distance. */
function AngleHelper() {
  const [h, setH] = useState(''), [d, setD] = useState('');
  const a = +h > 0 && +d > 0 ? (Math.atan(+h / +d) * 180) / Math.PI : null;
  return (
    <p className="hint angle">
      Angle from height and distance: <input type="number" min="0" placeholder="height" value={h} onChange={e => setH(e.target.value)} /> m at{' '}
      <input type="number" min="0" placeholder="distance" value={d} onChange={e => setD(e.target.value)} /> m away {a != null && <>= <b>{a.toFixed(1)}°</b></>}
    </p>
  );
}
