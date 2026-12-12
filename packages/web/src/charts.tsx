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
    legend: { top: 0, left: 0, icon: 'roundRect', itemWidth: 14, itemHeight: 4, textStyle: { color: C.mute, ...font } },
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
    legend: { top: 0, left: 0, icon: 'roundRect', itemWidth: 14, itemHeight: 8, textStyle: { color: C.mute, ...font } },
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
    legend: { top: 0, left: 0, icon: 'roundRect', itemWidth: 14, itemHeight: 8, textStyle: { color: C.mute, ...font } },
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
