import { describe, it, expect } from 'vitest';
import { newKitchenSurvey, newProject, surveySchedule, surveyPeakKw, surveyWeek, surveyDesignDay, surveyIssues, applySurvey, surveyChanged, minHeatMinutes, scheduleToHourly, projectLoad, type KitchenSurvey, type CookSession } from '../src';

const week = (...on: number[]) => Array.from({ length: 7 }, (_, i) => on.includes(i));
const cook = (x: Partial<CookSession>): CookSession => ({ id: 'a', meal: 'Lunch', dish: 'Githeri', people: 500, cookerId: 'k', units: 1, litres: 200, start: '05:30', heatMin: 90, simmerMin: 45, simmerPct: 40, days: week(0, 1, 2, 3, 4), ...x });
function sample(): KitchenSurvey {
  const s = newKitchenSurvey();
  s.school.name = 'Test School'; s.lat = -1.85; s.lon = 36.78; s.space.mounting = 'roof';
  s.cookers = [{ id: 'k', name: 'Pan 1', kind: 'boil', litres: 300, kw: 12, qty: 2, phase: 'three', status: 'planned' }];
  s.cooking = [cook({})];
  return s;
}

describe('kitchen survey', () => {
  it('puts part hours in the right hour with the right energy', () => {
    // 12 kW from 05:30 for 90 min, then 40% for 45 min from 07:00
    const h = scheduleToHourly(surveySchedule(sample(), 0));
    expect(h[5]).toBeCloseTo(6, 3); expect(h[6]).toBeCloseTo(12, 3); expect(h[7]).toBeCloseTo(12 * 0.4 * 0.75, 3);
    expect(h.reduce((a, b) => a + b, 0)).toBeCloseTo(18 + 3.6, 3);
  });
  it('wraps past midnight', () => {
    const s = sample(); s.cooking = [cook({ start: '23:30', heatMin: 60, simmerMin: 0 })];
    const h = scheduleToHourly(surveySchedule(s, 0));
    expect(h[23]).toBeCloseTo(6, 3); expect(h[0]).toBeCloseTo(6, 3);
  });
  it('dishes on different days are not added together; the heaviest day is used', () => {
    const s = sample();
    s.cooking = [cook({ days: week(0, 2) }), cook({ id: 'b', dish: 'Rice', heatMin: 60, simmerMin: 0, days: week(1, 3) })];
    const w = surveyWeek(s);
    expect(w[0].kwh).toBeCloseTo(21.6, 2); expect(w[1].kwh).toBeCloseTo(12, 2); expect(w[6].kwh).toBe(0);
    expect(surveyDesignDay(s).day).toBe(0);
    expect(surveyDesignDay({ ...s, designDay: 1 }).kwh).toBeCloseTo(12, 2);
  });
  it('finds the power drawn at one moment, above the hourly average', () => {
    const s = sample();
    s.cooking = [cook({ start: '06:00', heatMin: 30, simmerMin: 0 }), cook({ id: 'b', start: '06:20', heatMin: 20, simmerMin: 0 })];
    expect(surveyPeakKw(s, 0)).toBe(24);
    expect(Math.max(...surveyWeek(s)[0].hourly)).toBeCloseTo(10, 2);
  });
  it('counts other loads with both end hours included', () => {
    const s = sample(); s.cooking = [];
    s.loads = [{ id: 'l', name: 'Lights', qty: 10, watts: 20, startHour: 18, endHour: 20, duty: 100, days: week(0) }];
    expect(surveyWeek(s)[0].kwh).toBeCloseTo(0.6, 6); expect(surveyPeakKw(s, 0)).toBeCloseTo(0.2, 6);
  });
  it('refuses to size on blanks instead of guessing', () => {
    const s = sample(); s.cookers[0].kw = null;
    expect(surveyIssues(s).some(i => i.blocks && /power rating/.test(i.text))).toBe(true);
    expect(() => applySurvey(newProject(), s)).toThrow(/not complete/);
    const noPlace = sample(); noPlace.lat = null;
    expect(() => applySurvey(newProject(), noPlace)).toThrow(/location/);
  });
  it('flags impossible answers', () => {
    const s = sample();
    expect(minHeatMinutes(300, 12)).toBeCloseTo(130.8, 1);
    s.cooking = [cook({ heatMin: 20, units: 2 }), cook({ id: 'b', dish: 'Rice', litres: 400 })];
    s.space.doorM = 0.8;
    const t = surveyIssues(s).map(i => i.text).join('|');
    expect(t).toMatch(/too short to boil/); expect(t).toMatch(/does not fit/); expect(t).toMatch(/same time/); expect(t).toMatch(/too narrow/);
  });
  it('fills the project, keeps hand-added lines, and does not repeat its own', () => {
    const s = sample(); s.power.system = 'hybrid';
    const p = newProject();
    p.schedule = [{ id: 'mine', name: 'Office', qty: 1, watts: 100, mode: 'window', startHour: 8, endHour: 9, hours: [], duty: 100 }];
    const q = { ...p, ...applySurvey(p, s) }, r = { ...q, ...applySurvey(q, q.survey!) };
    expect(r.schedule.length).toBe(q.schedule.length);
    expect(projectLoad(r, scheduleToHourly).reduce((a, b) => a + b, 0)).toBeCloseTo(21.8, 2);
    expect(r).toMatchObject({ name: 'Test School', lat: -1.85, lon: 36.78, mounting: 'roof', loadMode: 'schedule', inverterPhase: 'three' });
    expect(surveyChanged(r.survey!)).toBe(false);
    expect(surveyChanged({ ...r.survey!, surveyor: 'X' })).toBe(true);
  });
});
