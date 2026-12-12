/** Step 3: load. Every figure is derived from the 24-hour kWh series; peak is never typed. */

export type Hourly = number[]; // 24 values, kWh in each hour (= average kW over the hour)

export interface ScheduleLine {
  id: string;
  name: string;
  qty: number;
  watts: number;
  /** 'window' uses startHour..endHour, 'ticks' uses hours[24] */
  mode: 'window' | 'ticks';
  startHour: number;
  endHour: number;
  hours: boolean[];
  /** duty cycle in %, e.g. 50 for a fridge */
  duty: number;
}

/**
 * Hours an appliance runs in window mode. Hours are labelled 00:00 to 23:00 (hour-beginning)
 * and the window includes both its start and end hour, wrapping past midnight:
 * 0 -> 23 is all 24 hours, 18 -> 7 is 18:00..07:00 (14 hours), 8 -> 8 is the 08:00 hour only.
 * (Confirmed by Amos, 12 Dec 2026: "day window starts at 00:00 to 23:00".)
 */
export function windowHours(start: number, end: number): boolean[] {
  const on = new Array<boolean>(24).fill(false);
  for (let h = start; ; h = (h + 1) % 24) { on[h] = true; if (h === end) break; }
  return on;
}

export function runningHours(line: ScheduleLine): boolean[] {
  return line.mode === 'ticks' ? line.hours.slice(0, 24) : windowHours(line.startHour, line.endHour);
}

/** Hourly kWh(h) = Σ qty × W × duty × running(h) / 1000 */
export function scheduleToHourly(schedule: ScheduleLine[]): Hourly {
  const out = new Array<number>(24).fill(0);
  for (const line of schedule) {
    const run = runningHours(line);
    const kw = (line.qty * line.watts * (line.duty / 100)) / 1000;
    for (let h = 0; h < 24; h++) if (run[h]) out[h] += kw;
  }
  return out;
}

export interface LoadStats {
  totalKwh: number;
  peakKw: number;
  peakHour: number;
  averageKw: number;
  loadFactor: number;
}

export function loadStats(hourly: Hourly): LoadStats {
  const totalKwh = sum(hourly);
  let peakKw = -Infinity, peakHour = 0;
  hourly.forEach((v, h) => { if (v > peakKw) { peakKw = v; peakHour = h; } });
  const averageKw = totalKwh / 24;
  return { totalKwh, peakKw, peakHour, averageKw, loadFactor: peakKw > 0 ? averageKw / peakKw : 0 };
}

export const sum = (a: number[]) => a.reduce((s, v) => s + v, 0);
