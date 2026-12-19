import { useEffect, useRef } from 'react';
import * as echarts from 'echarts/core';
import { BarChart, LineChart, HeatmapChart } from 'echarts/charts';
import { GridComponent, TooltipComponent, VisualMapComponent, MarkLineComponent, MarkAreaComponent, LegendComponent } from 'echarts/components';
import { SVGRenderer } from 'echarts/renderers';

echarts.use([BarChart, LineChart, HeatmapChart, GridComponent, TooltipComponent, VisualMapComponent, MarkLineComponent, MarkAreaComponent, LegendComponent, SVGRenderer]);

export const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
export const HOURS = Array.from({ length: 24 }, (_, h) => `${String(h).padStart(2, '0')}:00`);

const C = { ink: '#14161a', mute: '#6b7078', line: '#e4e6ea', sun: '#ffb800', sun2: '#ff7a00', worst: '#d92d20' };
const font = { fontFamily: 'Hanken Grotesk, system-ui, sans-serif' };
const axis = {
  axisLine: { lineStyle: { color: C.line } }, axisTick: { show: false },
  axisLabel: { color: C.mute, fontSize: 12, ...font }, splitLine: { lineStyle: { color: C.line, type: 'dashed' as const } }
};
const tooltip = { backgroundColor: '#14161a', borderWidth: 0, textStyle: { color: '#fff', fontSize: 13, ...font }, padding: [8, 12] };

/** Thin React wrapper: one ECharts instance per div, resized with the box. */
export function EChart({ option, height = 300, onClick, label }: { option: echarts.EChartsCoreOption; height?: number; onClick?: (p: any) => void; label: string }) {
  const ref = useRef<HTMLDivElement>(null);
  const chart = useRef<echarts.ECharts | null>(null);
  useEffect(() => {
    const c = echarts.init(ref.current!, undefined, { renderer: 'svg' });
    chart.current = c;
    const ro = new ResizeObserver(() => c.resize());
    ro.observe(ref.current!);
    return () => { ro.disconnect(); c.dispose(); chart.current = null; };
  }, []);
  useEffect(() => { chart.current?.setOption(option, true); }, [option]);
  useEffect(() => {
    const c = chart.current; if (!c || !onClick) return;
    c.on('click', onClick);
    return () => { c.off('click', onClick); };
  }, [onClick]);
  return <div ref={ref} style={{ height, width: '100%' }} role="img" aria-label={label} />;
}

/** Average daily yield by month, kWh/day, with the year average and the worst month marked. */
export function monthlyOption(yields: number[], worst: number, selected: number | null, kwp: number): echarts.EChartsCoreOption {
  const mean = yields.reduce((a, b) => a + b, 0) / 12;
  return {
    animationDuration: 600, textStyle: font,
    grid: { left: 48, right: 16, top: 34, bottom: 28 },
    tooltip: { ...tooltip, trigger: 'axis', axisPointer: { type: 'shadow', shadowStyle: { color: 'rgba(255,184,0,.12)' } },
      formatter: (p: any) => `<b>${MONTHS[p[0].dataIndex]}</b><br/>${p[0].value.toFixed(1)} kWh/day at ${kwp} kWp<br/>${(p[0].value / kwp).toFixed(2)} kWh/kWp/day` },
    xAxis: { type: 'category', data: MONTHS, ...axis, splitLine: { show: false } },
    yAxis: { type: 'value', name: 'kWh/day', nameTextStyle: { color: C.mute, align: 'left' }, ...axis },
    series: [{
      type: 'bar', barWidth: '58%',
      data: yields.map((v, m) => ({
        value: v,
        itemStyle: {
          borderRadius: [6, 6, 0, 0],
          color: m === worst ? C.worst : new echarts.graphic.LinearGradient(0, 0, 0, 1, [{ offset: 0, color: C.sun2 }, { offset: 1, color: C.sun }]),
          opacity: selected == null || selected === m || m === worst ? 1 : 0.45,
          borderColor: selected === m ? C.ink : 'transparent', borderWidth: selected === m ? 2 : 0
        },
        label: { show: m === worst || m === selected, position: 'top', color: m === worst ? C.worst : C.ink, fontWeight: 700, backgroundColor: '#fff', padding: [1, 4], borderRadius: 4, formatter: (x: any) => x.value.toFixed(1) }
      })),
      markLine: { symbol: 'none', silent: true, lineStyle: { color: C.ink, type: 'dashed', width: 1 }, label: { formatter: `Year average ${mean.toFixed(1)}`, color: C.ink, position: 'insideEndTop' }, data: [{ yAxis: mean }] }
    }]
  };
}

/** Month × hour heatmap of average output, kW. */
export function heatmapOption(monthlyDays: number[][], scale: number): echarts.EChartsCoreOption {
  const data: [number, number, number][] = [];
  let max = 0;
  monthlyDays.forEach((row, m) => row.forEach((v, h) => { const x = v * scale; data.push([h, m, +x.toFixed(2)]); max = Math.max(max, x); }));
  return {
    textStyle: font,
    grid: { left: 44, right: 16, top: 8, bottom: 62 },
    tooltip: { ...tooltip, formatter: (p: any) => `<b>${MONTHS[p.value[1]]}, ${HOURS[p.value[0]]}</b><br/>${p.value[2].toFixed(2)} kW average` },
    xAxis: { type: 'category', data: HOURS, ...axis, axisLabel: { ...axis.axisLabel, interval: 2 }, splitLine: { show: false } },
    yAxis: { type: 'category', data: MONTHS, inverse: true, ...axis, splitLine: { show: false } },
    visualMap: { min: 0, max: +max.toFixed(1), calculable: false, orient: 'horizontal', left: 'center', bottom: 0, itemWidth: 12, itemHeight: 200,
      text: [`${max.toFixed(1)} kW`, '0 kW'], textStyle: { color: C.mute, ...font },
      inRange: { color: ['#f4f5f7', '#fff1b8', '#ffd23f', '#ffb800', '#ff7a00', '#c2410c', '#7c2d12'] } },
    series: [{ type: 'heatmap', data, itemStyle: { borderColor: '#fff', borderWidth: 1, borderRadius: 2 }, emphasis: { itemStyle: { borderColor: C.ink, borderWidth: 2 } } }]
  };
}

/** 24-hour profiles: the design day as a smooth filled area, comparisons as lines. */
export function dayOption(series: { name: string; kw: number[]; kind: 'area' | 'line' | 'dash'; color?: string }[]): echarts.EChartsCoreOption {
  return {
    animationDuration: 600, textStyle: font,
    legend: { type: 'scroll', top: 0, left: 0, right: 0, icon: 'roundRect', itemWidth: 14, itemHeight: 4, textStyle: { color: C.mute, ...font } },
    grid: { left: 44, right: 16, top: 58, bottom: 28 },
    tooltip: { ...tooltip, trigger: 'axis', axisPointer: { type: 'line', lineStyle: { color: C.ink } }, valueFormatter: (v: any) => `${Number(v).toFixed(2)} kW` },
    xAxis: { type: 'category', data: HOURS, boundaryGap: false, ...axis, axisLabel: { ...axis.axisLabel, interval: 2 }, splitLine: { show: false } },
    yAxis: { type: 'value', name: 'kW', nameTextStyle: { color: C.mute, align: 'left' }, ...axis },
    series: series.map(s => {
      const color = s.color ?? (s.kind === 'area' ? C.sun2 : C.ink);
      return {
        name: s.name, type: 'line', smooth: 0.35, symbol: 'none', data: s.kw.map(v => +v.toFixed(3)), z: s.kind === 'area' ? 1 : 2,
        lineStyle: { width: s.kind === 'area' ? 3 : 2, color, type: s.kind === 'dash' ? 'dashed' : 'solid' }, itemStyle: { color },
        areaStyle: s.kind === 'area' ? { color: new echarts.graphic.LinearGradient(0, 0, 0, 1, [{ offset: 0, color: 'rgba(255,122,0,.5)' }, { offset: 1, color: 'rgba(255,184,0,.04)' }]) } : undefined
      };
    })
  };
}

const LOAD = '#2f54eb';

/** The 24-hour load as bars (kWh in each hour = average kW), with the solar design day as an area and night shaded. */
export function loadDayOption(load: number[], solar: number[] | null, solarName: string, style: 'bars' | 'curve' = 'bars'): echarts.EChartsCoreOption {
  const shape = style === 'bars'
    ? { type: 'bar', barWidth: '62%', itemStyle: { color: new echarts.graphic.LinearGradient(0, 0, 0, 1, [{ offset: 0, color: LOAD }, { offset: 1, color: '#85a5ff' }]), borderRadius: [4, 4, 0, 0] } }
    : { type: 'line', smooth: 0.3, symbol: 'circle', symbolSize: 6, itemStyle: { color: LOAD }, lineStyle: { color: LOAD, width: 3 },
        areaStyle: { color: new echarts.graphic.LinearGradient(0, 0, 0, 1, [{ offset: 0, color: 'rgba(47,84,235,0.28)' }, { offset: 1, color: 'rgba(47,84,235,0.02)' }]) } };
  const series: any[] = [{
    name: 'Load', color: LOAD, data: load.map(v => +v.toFixed(3)), z: 4, ...shape,
    markArea: { silent: true, itemStyle: { color: 'rgba(20,22,26,0.045)' }, label: { color: C.mute, fontSize: 11, position: 'insideTop', ...font },
      data: [[{ name: 'Night', xAxis: '18:00' }, { xAxis: '23:00' }], [{ name: 'Night', xAxis: '00:00' }, { xAxis: '05:00' }]] }
  }];
  if (solar) series.push({
    name: solarName, type: 'line', smooth: 0.35, symbol: 'none', data: solar.map(v => +v.toFixed(3)), z: 3,
    color: C.sun2, itemStyle: { color: C.sun2 }, lineStyle: { color: C.sun2, width: 2.5 },
    areaStyle: { color: new echarts.graphic.LinearGradient(0, 0, 0, 1, [{ offset: 0, color: 'rgba(255,184,0,0.35)' }, { offset: 1, color: 'rgba(255,184,0,0.02)' }]) }
  });
  return {
    animationDuration: 500, textStyle: font,
    legend: { type: 'scroll', top: 0, left: 0, right: 0, icon: 'roundRect', itemWidth: 14, itemHeight: 8, textStyle: { color: C.mute, ...font } },
    grid: { left: 44, right: 16, top: 52, bottom: 28 },
    tooltip: { ...tooltip, trigger: 'axis', valueFormatter: (v: number) => `${v.toFixed(2)} kW` },
    xAxis: { type: 'category', data: HOURS, ...axis, axisLabel: { ...axis.axisLabel, interval: 2 }, splitLine: { show: false } },
    yAxis: { type: 'value', name: 'kW', nameTextStyle: { color: C.mute, align: 'left' }, ...axis },
    series
  };
}

/** Energy per logged day as bars, each day's peak demand as a line on a kW axis. */
export function dailyTotalsOption(days: { date: string; total: number; hours: number; peak: number; peakAt: string }[], selected: string | null, avg: number, peakName: string): echarts.EChartsCoreOption {
  const max = Math.max(...days.map(d => d.total)), pmax = Math.max(...days.map(d => d.peak));
  return {
    animationDuration: 500, textStyle: font,
    legend: { type: 'scroll', top: 0, left: 0, right: 0, icon: 'roundRect', itemWidth: 14, itemHeight: 8, textStyle: { color: C.mute, ...font } },
    grid: { left: 44, right: 44, top: 56, bottom: 28 },
    tooltip: { ...tooltip, trigger: 'axis', formatter: (ps: any) => { const d = days[ps[0].dataIndex]; return `<b>${dayLabel(d.date)}</b><br/>${d.total.toFixed(2)} kWh<br/>${peakName}: ${d.peak.toFixed(2)} kW at ${d.peakAt}${d.hours < 24 ? `<br/>Partial day: ${d.hours} h logged` : ''}`; } },
    xAxis: { type: 'category', data: days.map(d => dayLabel(d.date, true)), ...axis, splitLine: { show: false } },
    yAxis: [
      { type: 'value', name: 'kWh/day', nameTextStyle: { color: C.mute, align: 'left' }, ...axis, max: Math.ceil((max * 1.8) / 10) * 10 },
      { type: 'value', name: 'kW', nameTextStyle: { color: C.worst, align: 'right' }, ...axis, min: 0, max: Math.ceil((pmax * 1.15) / 2) * 2, axisLabel: { ...axis.axisLabel, color: C.worst }, splitLine: { show: false } }
    ],
    series: [{
      name: 'Energy per day', type: 'bar', barWidth: '56%', color: LOAD,
      data: days.map(d => ({
        value: +d.total.toFixed(2),
        itemStyle: { borderRadius: [6, 6, 0, 0], color: d.total === max ? C.ink : LOAD, opacity: d.hours < 24 ? 0.4 : selected && selected !== d.date ? 0.65 : 1,
          borderColor: selected === d.date ? C.sun2 : 'transparent', borderWidth: selected === d.date ? 3 : 0 }
      })),
      markLine: { symbol: 'none', silent: true, lineStyle: { color: C.sun2, type: 'dashed', width: 1.5 }, label: { formatter: `Average ${avg.toFixed(2)} kWh`, color: C.sun2, position: 'insideEndTop', fontWeight: 700 }, data: [{ yAxis: avg }] }
    }, {
      name: peakName, type: 'line', yAxisIndex: 1, color: C.worst, symbol: 'circle', symbolSize: 8, lineStyle: { color: C.worst, width: 2 },
      data: days.map(d => ({ value: +d.peak.toFixed(2), itemStyle: { color: d.peak === pmax ? C.worst : '#fff', borderColor: C.worst, borderWidth: 2 } })),
      label: { show: true, position: 'top', color: C.worst, fontWeight: 700, fontSize: 11, formatter: (x: any) => x.value.toFixed(1) }
    }]
  };
}

/** Logged day × hour heatmap, kWh in each hour. */
export function loggedHeatmapOption(days: { date: string; kwh: number[] }[]): echarts.EChartsCoreOption {
  const data: [number, number, number][] = [];
  let max = 0;
  days.forEach((d, i) => d.kwh.forEach((v, h) => { data.push([h, i, +v.toFixed(2)]); max = Math.max(max, v); }));
  return {
    textStyle: font,
    grid: { left: 70, right: 16, top: 8, bottom: 62 },
    tooltip: { ...tooltip, formatter: (p: any) => `<b>${dayLabel(days[p.value[1]].date)}, ${HOURS[p.value[0]]}</b><br/>${p.value[2].toFixed(2)} kWh` },
    xAxis: { type: 'category', data: HOURS, ...axis, axisLabel: { ...axis.axisLabel, interval: 2 }, splitLine: { show: false } },
    yAxis: { type: 'category', data: days.map(d => dayLabel(d.date, true)), inverse: true, ...axis, splitLine: { show: false } },
    visualMap: { min: 0, max: +max.toFixed(1), calculable: false, orient: 'horizontal', left: 'center', bottom: 0, itemWidth: 12, itemHeight: 200,
      text: [`${max.toFixed(1)} kWh`, '0'], textStyle: { color: C.mute, ...font },
      inRange: { color: ['#f4f5f7', '#d6e4ff', '#85a5ff', '#2f54eb', '#10239e', '#061178'] } },
    series: [{ type: 'heatmap', data, itemStyle: { borderColor: '#fff', borderWidth: 1, borderRadius: 2 } }]
  };
}

const WD = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
export function dayLabel(iso: string, short = false) {
  const [y, m, d] = iso.split('-').map(Number);
  const wd = WD[new Date(Date.UTC(y, m - 1, d)).getUTCDay()];
  return short ? `${wd} ${d}` : `${wd} ${d} ${MONTHS[m - 1]} ${y}`;
}

const GOOD = '#12805c';

/** Each hour: solar used directly + deficit stacks to the load; surplus stacks on top (only one of deficit/surplus is non-zero). */
export function matchDayOption(r: { scaled: number[]; direct: number[]; deficit: number[]; surplus: number[] }, load: number[]): echarts.EChartsCoreOption {
  const bar = (name: string, data: number[], color: string, top = false) => ({
    name, type: 'bar', stack: 'h', barWidth: '64%', color, data: data.map(v => +v.toFixed(3)),
    itemStyle: { color, borderRadius: top ? [4, 4, 0, 0] : 0 }
  });
  return {
    animationDuration: 400, textStyle: font,
    legend: { type: 'scroll', top: 0, left: 0, right: 0, icon: 'roundRect', itemWidth: 14, itemHeight: 8, textStyle: { color: C.mute, ...font } },
    grid: { left: 44, right: 16, top: 56, bottom: 28 },
    tooltip: { ...tooltip, trigger: 'axis', valueFormatter: (v: number) => `${v.toFixed(2)} kWh` },
    xAxis: { type: 'category', data: HOURS, ...axis, axisLabel: { ...axis.axisLabel, interval: 2 }, splitLine: { show: false } },
    yAxis: { type: 'value', name: 'kWh', nameTextStyle: { color: C.mute, align: 'left' }, ...axis },
    series: [
      bar('Solar used directly', r.direct, C.sun),
      bar('Deficit (battery or grid)', r.deficit, C.worst, true),
      bar('Surplus (charging or export)', r.surplus, GOOD, true),
      { name: 'Load', type: 'line', step: 'middle', symbol: 'none', color: C.ink, lineStyle: { color: C.ink, width: 2 }, data: load.map(v => +v.toFixed(3)), z: 5 },
      { name: 'Solar at trial size', type: 'line', smooth: 0.3, symbol: 'none', color: C.sun2, lineStyle: { color: C.sun2, width: 2, type: 'dashed' }, data: r.scaled.map(v => +v.toFixed(3)), z: 5 }
    ]
  };
}

/** Deficit, surplus and direct use against array size, with the trial size and the night floor marked. */
export function sensitivityOption(rows: { kwp: number; deficit: number; surplus: number; direct: number }[], trial: number, floor: number, matchKwp: number): echarts.EChartsCoreOption {
  const line = (name: string, key: 'deficit' | 'surplus' | 'direct', color: string, width = 3) => ({
    name, type: 'line', smooth: 0.2, symbol: 'none', color, lineStyle: { color, width }, data: rows.map(r => [r.kwp, +r[key].toFixed(2)])
  });
  return {
    animationDuration: 400, textStyle: font,
    legend: { type: 'scroll', top: 0, left: 0, right: 0, icon: 'roundRect', itemWidth: 14, itemHeight: 8, textStyle: { color: C.mute, ...font } },
    grid: { left: 52, right: 24, top: 74, bottom: 40 },
    tooltip: { ...tooltip, trigger: 'axis', formatter: (ps: any) => `<b>${ps[0].value[0]} kWp</b><br/>` + ps.map((p: any) => `${p.marker}${p.seriesName}: ${p.value[1].toFixed(1)} kWh`).join('<br/>') },
    xAxis: { type: 'value', name: 'Array size, kWp', nameLocation: 'middle', nameGap: 26, nameTextStyle: { color: C.mute }, ...axis, min: 0, max: rows[rows.length - 1].kwp },
    yAxis: { type: 'value', name: 'kWh/day', nameTextStyle: { color: C.mute, align: 'left' }, ...axis },
    series: [
      { ...line('Deficit', 'deficit', C.worst),
        markLine: { symbol: 'none', silent: true, data: [
          { xAxis: trial, lineStyle: { color: C.ink, width: 2 }, label: { formatter: `Trial ${trial}`, color: C.ink, fontWeight: 700, position: 'end', rotate: 0 } },
          ...(matchKwp > 0 && matchKwp < rows[rows.length - 1].kwp ? [{ xAxis: +matchKwp.toFixed(1), lineStyle: { color: C.mute, type: 'dashed' as const }, label: { formatter: `Solar = load ${matchKwp.toFixed(1)}`, color: C.mute, position: 'end' as const, rotate: 0 } }] : []),
          { yAxis: +floor.toFixed(2), lineStyle: { color: C.worst, type: 'dotted' as const, width: 1.5 }, label: { formatter: `Night load ${floor.toFixed(1)} kWh`, color: C.worst, position: 'insideEndBottom' as const, fontWeight: 700 } }
        ] } },
      line('Surplus', 'surplus', GOOD),
      line('Used directly', 'direct', C.sun2, 2)
    ]
  };
}

/** Deficit and surplus for each month's average day at the trial size. */
export function monthlyMatchOption(rows: { deficit: number; surplus: number }[], selected: number | null, worst: number): echarts.EChartsCoreOption {
  return {
    animationDuration: 400, textStyle: font,
    legend: { type: 'scroll', top: 0, left: 0, right: 0, icon: 'roundRect', itemWidth: 14, itemHeight: 8, textStyle: { color: C.mute, ...font } },
    grid: { left: 44, right: 16, top: 48, bottom: 28 },
    tooltip: { ...tooltip, trigger: 'axis', valueFormatter: (v: number) => `${v.toFixed(1)} kWh/day` },
    xAxis: { type: 'category', data: MONTHS.map((m, i) => (i === worst ? `${m} ▼` : m)), ...axis, splitLine: { show: false } },
    yAxis: { type: 'value', name: 'kWh/day', nameTextStyle: { color: C.mute, align: 'left' }, ...axis },
    series: [
      { name: 'Deficit', type: 'bar', color: C.worst, barGap: '10%', data: rows.map((r, m) => ({ value: +r.deficit.toFixed(2), itemStyle: { color: C.worst, opacity: selected == null || selected === m ? 1 : 0.4, borderRadius: [4, 4, 0, 0] } })) },
      { name: 'Surplus', type: 'bar', color: GOOD, data: rows.map((r, m) => ({ value: +r.surplus.toFixed(2), itemStyle: { color: GOOD, opacity: selected == null || selected === m ? 1 : 0.4, borderRadius: [4, 4, 0, 0] } })) }
    ]
  };
}

/** State of charge through the design day, with charging/discharging bars and the DoD floor. */
export function socOption(steps: { charged: number; discharged: number; unmet: number; socPct: number }[], floorPct: number, startPct: number): echarts.EChartsCoreOption {
  return {
    animationDuration: 400, textStyle: font,
    legend: { type: 'scroll', top: 0, left: 0, right: 0, icon: 'roundRect', itemWidth: 14, itemHeight: 8, textStyle: { color: C.mute, ...font } },
    grid: { left: 44, right: 48, top: 56, bottom: 28 },
    tooltip: { ...tooltip, trigger: 'axis', formatter: (ps: any) => `<b>${HOURS[ps[0].dataIndex]}</b><br/>` + ps.map((p: any) => `${p.marker}${p.seriesName}: ${(+p.value).toFixed(p.seriesName.includes('%') ? 0 : 2)}${p.seriesName.includes('%') ? '%' : ' kWh'}`).join('<br/>') },
    xAxis: { type: 'category', data: HOURS, ...axis, axisLabel: { ...axis.axisLabel, interval: 2 }, splitLine: { show: false } },
    yAxis: [
      { type: 'value', name: 'kWh', nameTextStyle: { color: C.mute, align: 'left' }, ...axis },
      { type: 'value', name: '%', min: 0, max: 100, nameTextStyle: { color: LOAD, align: 'right' }, ...axis, axisLabel: { ...axis.axisLabel, color: LOAD }, splitLine: { show: false } }
    ],
    series: [
      { name: 'Charging', type: 'bar', stack: 'b', color: GOOD, itemStyle: { color: GOOD, borderRadius: [3, 3, 0, 0] }, data: steps.map(s => +s.charged.toFixed(3)) },
      { name: 'Discharging', type: 'bar', stack: 'b', color: C.worst, itemStyle: { color: C.worst, borderRadius: [0, 0, 3, 3] }, data: steps.map(s => +(-s.discharged).toFixed(3)) },
      { name: 'Unmet load', type: 'bar', stack: 'b', color: '#7a271a', itemStyle: { color: '#7a271a' }, data: steps.map(s => +(-s.unmet).toFixed(3)) },
      { name: 'State of charge %', type: 'line', yAxisIndex: 1, smooth: 0.2, symbol: 'circle', symbolSize: 5, color: LOAD, lineStyle: { color: LOAD, width: 3 },
        areaStyle: { color: 'rgba(47,84,235,0.08)' }, data: steps.map(s => +s.socPct.toFixed(1)),
        markLine: { symbol: 'none', silent: true, data: [
          { yAxis: floorPct, lineStyle: { color: C.worst, type: 'dashed', width: 1.5 }, label: { formatter: `Floor ${floorPct}%`, color: C.worst, position: 'insideStartTop', fontWeight: 700 } },
          { yAxis: startPct, lineStyle: { color: C.mute, type: 'dotted' }, label: { formatter: `Midnight ${startPct}%`, color: C.mute, position: 'insideEndTop' } }
        ] } }
    ]
  };
}

/** Annual energy waterfall: nominal down to delivered, one bar per loss (horizontal, names on the left). */
export function lossWaterfallOption(w: { start: number; steps: { name: string; pct: number; kwh: number; after: number }[]; end: number }): echarts.EChartsCoreOption {
  const names = ['Nominal (in-plane sun × kWp)', ...w.steps.map(s => s.name), 'Delivered per year'];
  const base: number[] = [0], val: { value: number; itemStyle: { color: string }; label?: unknown }[] = [{ value: w.start, itemStyle: { color: C.sun } }];
  let before = w.start;
  for (const s of w.steps) {
    base.push(Math.min(before, s.after));
    val.push({ value: Math.abs(s.kwh), itemStyle: { color: s.kwh < 0 ? C.worst : '#12b76a' } });
    before = s.after;
  }
  base.push(0); val.push({ value: w.end, itemStyle: { color: C.sun2 } });
  const pctOf = (i: number) => (i === 0 || i === names.length - 1 ? '' : ` (${w.steps[i - 1].pct > 0 ? '+' : ''}${w.steps[i - 1].pct.toFixed(1)}%)`);
  return {
    animationDuration: 600, textStyle: font,
    grid: { left: 8, right: 86, top: 8, bottom: 8, containLabel: true },
    tooltip: { ...tooltip, trigger: 'axis', axisPointer: { type: 'shadow' }, formatter: (p: any) => { const i = p[0].dataIndex; const v = val[i].value; return `<b>${names[i]}</b><br/>${i === 0 || i === names.length - 1 ? '' : (w.steps[i - 1].kwh < 0 ? '−' : '+')}${Math.round(v).toLocaleString('en-KE')} kWh/year${pctOf(i)}`; } },
    yAxis: { type: 'category', data: names, inverse: true, ...axis, axisLabel: { ...axis.axisLabel, color: C.ink }, splitLine: { show: false } },
    xAxis: { type: 'value', name: 'kWh/year', ...axis, axisLabel: { ...axis.axisLabel, formatter: (v: number) => (v >= 1000 ? `${Math.round(v / 1000)}k` : String(v)) } },
    series: [
      { type: 'bar', stack: 'w', data: base, itemStyle: { color: 'transparent' }, silent: true, barWidth: '62%' },
      { type: 'bar', stack: 'w', data: val.map((d, i) => ({ ...d, label: { show: true, position: 'right', color: C.ink, fontSize: 12,
        formatter: () => (i === 0 || i === names.length - 1 ? Math.round(d.value).toLocaleString('en-KE') : `${w.steps[i - 1].pct > 0 ? '+' : ''}${w.steps[i - 1].pct.toFixed(1)}%`) } })), itemStyle: { borderRadius: 4 } }
    ]
  };
}

const COMPASS = ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW', 'N'];

/** Sun position over a day (every 10 minutes) for a declination, as [compass azimuth, elevation] with breaks across north. */
function sunPath(lat: number, declDeg: number): (number[] | string)[] {
  const r = Math.PI / 180, φ = lat * r, δ = declDeg * r;
  const pts: (number[] | string)[] = [];
  let last: number | null = null;
  for (let m = 0; m <= 24 * 60; m += 10) {
    const H = ((m / 60 - 12) * 15) * r;
    const el = Math.asin(Math.sin(φ) * Math.sin(δ) + Math.cos(φ) * Math.cos(δ) * Math.cos(H)) / r;
    if (el < 0) { last = null; continue; }
    const az = ((Math.atan2(Math.sin(H), Math.cos(H) * Math.sin(φ) - Math.tan(δ) * Math.cos(φ)) / r + 180) % 360 + 360) % 360;
    if (last != null && Math.abs(az - last) > 180) pts.push('-');
    pts.push([az, el]); last = az;
  }
  return pts;
}

/** Horizon around the site (terrain and obstacles) with the sun's path on the solstices and equinox. */
export function horizonOption(terrain: number[], horizon: number[], lat: number): echarts.EChartsCoreOption {
  const n = terrain.length, xs = (a: number[]) => [...a.map((h, i) => [(i * 360) / n, h]), [360, a[0]]];
  const sun = (name: string, d: number, color: string) => ({ name, type: 'line', data: sunPath(lat, d), showSymbol: false, connectNulls: false, lineStyle: { color, width: 2, type: 'dashed' }, itemStyle: { color } });
  return {
    animationDuration: 600, textStyle: font,
    legend: { top: 0, textStyle: { color: C.mute, fontSize: 12 }, itemWidth: 16 },
    grid: { left: 40, right: 16, top: 34, bottom: 28 },
    tooltip: { ...tooltip, trigger: 'axis', formatter: (p: any) => `<b>${Math.round(p[0].value[0])}°</b><br/>` + p.map((s: any) => `${s.seriesName}: ${s.value[1].toFixed(1)}°`).join('<br/>') },
    xAxis: { type: 'value', min: 0, max: 360, interval: 45, ...axis, axisLabel: { ...axis.axisLabel, formatter: (v: number) => COMPASS[Math.round(v / 45)] }, splitLine: { show: false } },
    yAxis: { type: 'value', min: 0, max: 90, interval: 15, name: 'Elevation °', nameTextStyle: { color: C.mute, align: 'left' }, ...axis },
    series: [
      { name: 'Obstacles', type: 'line', data: xs(horizon), showSymbol: false, step: false, lineStyle: { color: C.worst, width: 1.5 }, itemStyle: { color: C.worst }, areaStyle: { color: 'rgba(217,45,32,.18)' }, z: 2 },
      { name: 'Terrain', type: 'line', data: xs(terrain), showSymbol: false, lineStyle: { color: '#6b7078', width: 1.5 }, itemStyle: { color: '#6b7078' }, areaStyle: { color: 'rgba(20,22,26,.28)' }, z: 3 },
      sun('Sun, 21 June', 23.44, C.sun2), sun('Sun, March/Sept', 0, C.sun), sun('Sun, 21 December', -23.44, '#2e90fa')
    ]
  };
}

/** Cumulative cash position by year (bars) after paying for the system in year 0. */
export function cashflowOption(rows: { year: number; net: number; cumulative: number; replace: number }[], capex: number): echarts.EChartsCoreOption {
  const years = ['0', ...rows.map(r => String(r.year))];
  const cum = [-capex, ...rows.map(r => r.cumulative)];
  const k = (v: number) => (Math.abs(v) >= 1e6 ? `${(v / 1e6).toFixed(1)}M` : `${Math.round(v / 1000)}k`);
  return {
    animationDuration: 600, textStyle: font,
    grid: { left: 56, right: 16, top: 24, bottom: 28 },
    tooltip: { ...tooltip, trigger: 'axis', axisPointer: { type: 'shadow' }, formatter: (p: any) => {
      const i = p[0].dataIndex, r = rows[i - 1];
      return `<b>Year ${years[i]}</b><br/>Position: KES ${Math.round(cum[i]).toLocaleString('en-KE')}` + (r ? `<br/>Net that year: KES ${Math.round(r.net).toLocaleString('en-KE')}${r.replace ? `<br/>Includes replacement: KES ${Math.round(r.replace).toLocaleString('en-KE')}` : ''}` : '<br/>System paid for');
    } },
    xAxis: { type: 'category', data: years, name: 'Year', nameLocation: 'end', ...axis, splitLine: { show: false } },
    yAxis: { type: 'value', name: 'KES', nameTextStyle: { color: C.mute, align: 'left' }, ...axis, axisLabel: { ...axis.axisLabel, formatter: k } },
    series: [{ type: 'bar', barWidth: '64%', data: cum.map((v, i) => ({ value: v, itemStyle: { color: v < 0 ? C.worst : '#12b76a', opacity: rows[i - 1]?.replace ? 0.55 : 1, borderRadius: v < 0 ? [0, 0, 3, 3] : [3, 3, 0, 0] } })),
      markLine: { symbol: 'none', silent: true, lineStyle: { color: C.ink, width: 1 }, label: { show: false }, data: [{ yAxis: 0 }] } }]
  };
}
