import { useEffect, useRef } from 'react';
import * as echarts from 'echarts/core';
import { BarChart, LineChart, HeatmapChart } from 'echarts/charts';
import { GridComponent, TooltipComponent, VisualMapComponent, MarkLineComponent, LegendComponent } from 'echarts/components';
import { SVGRenderer } from 'echarts/renderers';

echarts.use([BarChart, LineChart, HeatmapChart, GridComponent, TooltipComponent, VisualMapComponent, MarkLineComponent, LegendComponent, SVGRenderer]);

export const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const HOURS = Array.from({ length: 24 }, (_, h) => `${String(h).padStart(2, '0')}:00`);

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
