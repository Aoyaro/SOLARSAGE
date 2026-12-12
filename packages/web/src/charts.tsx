import { useEffect, useRef, useState } from 'react';

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

function useWidth<T extends HTMLElement>(): [React.RefObject<T | null>, number] {
  const ref = useRef<T>(null);
  const [w, setW] = useState(600);
  useEffect(() => {
    if (!ref.current) return;
    const ro = new ResizeObserver(e => setW(e[0].contentRect.width));
    ro.observe(ref.current);
    return () => ro.disconnect();
  }, []);
  return [ref, w];
}

const niceMax = (v: number) => {
  if (v <= 0) return 1;
  const p = 10 ** Math.floor(Math.log10(v)), f = v / p;
  return ([1, 1.2, 1.5, 2, 2.5, 3, 4, 5, 6, 8, 10].find(s => f <= s) ?? 10) * p;
};

function Grid({ w, h, pad, max, unit }: { w: number; h: number; pad: { l: number; r: number; t: number; b: number }; max: number; unit: string }) {
  return (
    <g>
      {[0, 1, 2, 3, 4].map(i => {
        const y = h - pad.b - ((h - pad.t - pad.b) * i) / 4;
        return (
          <g key={i}>
            <line x1={pad.l} x2={w - pad.r} y1={y} y2={y} className="grid" />
            <text x={pad.l - 6} y={y + 4} textAnchor="end">{+((max * i) / 4).toFixed(1)}</text>
          </g>
        );
      })}
      <text x={pad.l} y={pad.t - 8} textAnchor="start">{unit}</text>
    </g>
  );
}

/** Monthly average daily yield, worst month highlighted. */
export function MonthlyBars({ values, worst, selected, onSelect }: { values: number[]; worst: number; selected: number | null; onSelect: (m: number) => void }) {
  const [ref, w] = useWidth<HTMLDivElement>();
  const h = 240, pad = { l: 44, r: 8, t: 24, b: 26 };
  const max = niceMax(Math.max(...values) * 1.08);
  const iw = (w - pad.l - pad.r) / 12, bw = Math.min(40, iw * 0.66);
  const y = (v: number) => h - pad.b - ((h - pad.t - pad.b) * v) / max;
  return (
    <div ref={ref}>
      <svg width={w} height={h} className="chart" role="img" aria-label="Average daily yield by month">
        <Grid w={w} h={h} pad={pad} max={max} unit="kWh/day" />
        {values.map((v, m) => {
          const x = pad.l + iw * m + (iw - bw) / 2;
          const cls = m === worst ? 'bar worst' : selected === m ? 'bar sel' : 'bar';
          return (
            <g key={m} onClick={() => onSelect(m)} style={{ cursor: 'pointer' }}>
              <rect x={pad.l + iw * m} y={pad.t} width={iw} height={h - pad.t - pad.b} fill="transparent" />
              <rect x={x} y={y(v)} width={bw} height={y(0) - y(v)} className={cls} />
              {(m === worst || selected === m) && <text x={x + bw / 2} y={y(v) - 5} textAnchor="middle" className="lbl">{v.toFixed(1)}</text>}
              <text x={x + bw / 2} y={h - 8} textAnchor="middle">{MONTHS[m]}</text>
            </g>
          );
        })}
      </svg>
    </div>
  );
}

/** 24-hour curve(s), kW. */
export function DayCurve({ series, unit = 'kW' }: { series: { name: string; kw: number[]; cls: string }[]; unit?: string }) {
  const [ref, w] = useWidth<HTMLDivElement>();
  const h = 240, pad = { l: 44, r: 8, t: 24, b: 26 };
  const max = niceMax(Math.max(0.1, ...series.flatMap(s => s.kw)) * 1.08);
  const x = (hr: number) => pad.l + ((w - pad.l - pad.r) * hr) / 24;
  const y = (v: number) => h - pad.b - ((h - pad.t - pad.b) * v) / max;
  return (
    <div ref={ref}>
      <svg width={w} height={h} className="chart" role="img" aria-label="Hourly profile">
        <Grid w={w} h={h} pad={pad} max={max} unit={unit} />
        {series.map(s => {
          const pts = s.kw.flatMap((v, hr) => [`${x(hr)},${y(v)}`, `${x(hr + 1)},${y(v)}`]).join(' ');
          return s.cls === 'area'
            ? <polygon key={s.name} points={`${x(0)},${y(0)} ${pts} ${x(24)},${y(0)}`} className="area" />
            : <polyline key={s.name} points={pts} className={s.cls} />;
        })}
        {[0, 3, 6, 9, 12, 15, 18, 21].map(hr => <text key={hr} x={x(hr)} y={h - 8} textAnchor="middle">{String(hr).padStart(2, '0')}:00</text>)}
      </svg>
    </div>
  );
}

export { MONTHS };
