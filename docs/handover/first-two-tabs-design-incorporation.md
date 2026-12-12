# Design Incorporation — First Two Tabs Only
Directive (Amos, 2026-10-31, 23:28): Analyse ONLY the first two tabs of
`M5L6_Case_Study_Acme_-_Complex_Design.xlsx` and incorporate that thinking into the
hybrid sizing software. The Battery tab is OUT of scope for this stage.

Workflow Amos specified:
1. Client enters their SITE details into the software.
2. Client enters HOURLY CONSUMPTION data, OR a LOAD SCHEDULE from which the
   software GENERATES the hourly consumption.
3. The software uses the site's GPS coordinates to GENERATE the PV hourly yield
   for that site and enters it in the "generation part" — the equivalent of the
   Solar Generation tab / Typical Load column F.

---

## TAB 1 DECODED — "Solar Generation"

### What it actually is
- 8,760 rows = one full year, hour by hour: `hour_index | timestamp | PV power (W) | PV power (kW = W/1000)`.
- It is a **Typical Meteorological Year (TMY)**: 365 complete days, but each month is
  stitched from a different historical year (Jan 1989, Feb 1995, Mar 1992, Apr 1994,
  May 1985, Jun 1993, …). There are exactly 11 timestamp breaks, one at each month join.
  This is the standard TMY construction (same approach as PVGIS TMY / PVsyst meteo files).
- The values are the modelled hourly output of ONE specific array at ONE specific site:
  the array whose size the Typical Load sheet records as **84 kWp** (cell F29).
  Nothing in the tab says which site, tilt, azimuth or losses — that knowledge lives
  outside the sheet. **Our software must capture and store those with the data.**

### Measured characteristics (84 kWp reference array)
- Day 1 (the day the workbook actually uses): total 347.1 kWh, peak 53.9 kW at 12:00,
  generation only 07:00–17:00, specific yield 4.13 kWh/kWp that day, peak = 0.64 × kWp.
- Full year: daily yield min 160.1 / mean 329.1 / max 424.8 kWh
  (= 1.91 / 3.92 / 5.06 kWh/kWp/day); daily peak 21.9–62.8 kW.
- Monthly mean daily yield is strongly seasonal in this file (Apr 407.8 kWh highest,
  Jul 237.3 kWh lowest — a monsoon pattern), proving the generation is
  **location-specific weather, not a flat PSH number.** A single PSH cannot reproduce
  either the hourly shape (which decides surplus vs deficit hour by hour) or the
  worst month.

### The thinking to incorporate
1. Solar input = an **hourly time series for the actual site**, not an average.
2. The series is generated for a **reference/trial array size**, and other sizes are
   obtained by **linear scaling** (see Tab 2, Step 3) — so one fetch can serve many trial sizes.
3. The series must carry its metadata: coordinates, tilt, azimuth, system loss,
   radiation database, and reference kWp — otherwise it is unusable and unrepeatable.

---

## TAB 2 DECODED — "Typical Load"

### Structure (24 rows, one typical day, 00:00–23:00)
| Col | Meaning | How obtained |
|---|---|---|
| A–C | Hour no., date, time of day | Date is `=TODAY()` (cosmetic); time steps +1 h |
| D | Load (kW) | `=E` for every hour except 16:00 (hard-typed 19 — see quirks) |
| E | **Load (kWh) — THE load input** | Entered directly, hour by hour |
| F | Enter Solar Generation (kW) | Pasted from Tab 1 (day 1, kW column, exact match verified) |
| G | Scaled Solar Generation | `G = F × F30 / F29` |
| H | Resultant (From Battery) | `H = IF(E−G < 0, 0, E−G)` — hourly deficit |
| I | Export / Into the Battery | `I = IF(G > E, G−E, 0)` — hourly surplus |
| Row 26 | Totals / maximum | Load total & max, solar totals, deficit total, surplus total |
| F29 / F30 | Solar Capacity 84 kWp / Override 86 kWp | The scaling pair (both green inputs) |

### Numbers for the Acme day
- Load: **353.6 kWh/day**, distinct levels 4.0 (night base, 00–05 & 23), 18.4 / 19.2 / 20 /
  21.6 kW through the working day — a commercial profile, load factor 0.68.
  Night 00–06: 43.2 kWh; day 07–17: 210.4 kWh; evening 18–23: 100.0 kWh.
- Scaled solar (86 kWp): 355.3 kWh. Solar serving load directly: 166.9 kWh (47.2% of load).
- **Deficit total H26 = 186.71 kWh; surplus total I26 = 188.44 kWh.**

### The thinking to incorporate
1. **The load is hourly, not a daily total.** Two clients with the same kWh/day but
   different timing get completely different surplus/deficit splits — that is the
   whole point of the "complex method" vs a simple PSH calculation.
2. **Three ways the hourly load (col E) can be populated in our software:**
   a. Client types/pastes 24 hourly kWh values (metered data) — as in the sheet.
   b. Client enters a **load schedule** (appliance list) and the software builds col E
      (Amos's addition — the sheet has no schedule builder, we must create it).
   c. Client uploads a meter/logger/smart-inverter hourly export (future).
3. **Trial sizing by scaling:** the designer changes only the override kWp (F30) and
   the entire surplus/deficit picture updates instantly. Sensitivity check run by Muse:
   50 kWp → surplus 55.8 / deficit 202.8; 84 → 181.0 / 187.5; 86 → 188.4 / 186.7;
   100 → 241.8 / 182.3; 120 → 320.8 / 178.6 kWh. Note deficit barely moves above ~86 kWp
   (the deficit is mostly at night, where more PV adds nothing) — the app should make
   this curve visible; it is the honest way to choose PV size.
4. **No state-of-charge in this stage** — H and I are independent hourly clips.
   (Battery behaviour comes later and is out of scope per Amos's directive.)

### Quirks carried forward as design warnings
- 16:00 row: E = 21.6 kWh but D is hard-typed 19, so `MAX(D)` reports **20 kW peak while
  the true hourly peak is 21.6 kW**. In the app, peak must be derived from the hourly
  series itself, never typed separately where it can disagree.
- Col F is a manual paste — error-prone and untraceable. In the app it is auto-filled
  by the generation engine (below) and locked.

---

## THE APP FLOW — incorporating Tabs 1 + 2 exactly

### Step 1 — Site details (client entry)
Client name/project, site name, **GPS coordinates (latitude, longitude)** — typed, picked
on a map, or read from the phone's location on site — plus: roof/ground mount, **tilt angle,
azimuth/orientation**, shading note, and trial array size (kWp).
Defaults localised for Kenya/equator per Amos's standing rule: tilt 10–15°, facing north
(Nairobi 1.29°S), editable. System loss default 14% (PVGIS convention), editable.

### Step 2 — Generation part (the software does this, = Tab 1 + Tab 2 col F)
- The app calls the **PVGIS hourly service** (`seriescalc`) with lat, lon, peakpower =
  reference kWp, tilt, azimuth, loss. PVGIS returns hourly PV power **P in watts** —
  the exact format of Tab 1, columns A–D (verified against PVGIS documentation:
  lat/lon in decimal degrees, `peakpower`, `loss`, tilt/azimuth, hourly P [W]).
  PVGIS is free, needs no account/key, and its satellite database covers Kenya.
- Fallback if offline/on site with no signal: NASA POWER hourly, or a stored
  Kenya typical-day library, clearly labelled as a fallback.
- The app stores the full 8,760-hour series with its metadata, then selects the
  **design day** the way the workbook does — a typical day pasted into the working
  table — with two improvements the designer controls: (i) pick the day by rule
  (average day of the worst month = conservative design, or annual-average day),
  (ii) or run the match against **all 365 days** and report the distribution, not
  just one day. The chosen rule is shown on the output.
- That day's 24 hourly kW values auto-fill the generation column (col F equivalent).

### Step 3 — Load part (= Tab 2 cols D–E)
Option A — **Hourly data:** client pastes/types 24 hourly kWh values, or imports a file.
Option B — **Load schedule (builder we add):** for each appliance/load: name, quantity,
rated watts, running hours window (start–end, or tick the 24 hours), duty cycle % for
cycling loads (fridge, pump), days of use. Software expands it hour by hour:
`Hourly kWh(h) = Σ qty × W × duty × (running in hour h) / 1000`, producing exactly
col E, with col D (kW) derived from it — never the other way round (see quirk above).
Totals shown live: kWh/day, peak kW and the hour it occurs, load factor.

### Step 4 — The match (= Tab 2 cols G–I) — automatic, instant
- Trial kWp input (the "override") scales the generation: `Scaled(h) = Gen(h) × Trial ÷ Reference`.
- Per hour: deficit `H = max(0, Load − Scaled)`, surplus `I = max(0, Scaled − Load)`.
- Outputs, live as the trial size changes: total load, total scaled solar, solar used
  directly, **total deficit (kWh/day)**, **total surplus (kWh/day)**, % of load met
  directly by solar, plus the 24-hour chart (load line vs solar curve) and the
  surplus/deficit-vs-kWp sensitivity so the designer can see where extra PV stops helping.
- These two totals — deficit and surplus — are the hand-off numbers the next stage
  (battery/inverter sizing) will consume. That stage is NOT built yet, per Amos.

### Data model (so the Excel thinking survives in software form)
`Site { lat, lon, tilt, azimuth, mounting, loss% }` ·
`GenerationSeries { site, reference_kWp, source, fetched_date, 8760 × (timestamp, W) }` ·
`LoadProfile { mode: hourly|schedule, 24 × kWh, schedule lines if used }` ·
`MatchResult { trial_kWp, 24 × (load, scaled_gen, deficit, surplus), totals }`

---

## Decisions — APPROVED by Amos ("YES YES", 2026-10-31 23:35)
1. Design-day rule: worst-month average day as the DEFAULT (conservative), with the
   annual-average day available as an alternative view in the same run.
2. Load schedule builder: BOTH — start–end time windows for simple loads, with a
   24-hour tick grid per appliance available for precise/shift loads.
3. PVGIS online fetch at design time: ACCEPTED, with an offline fallback library
   clearly labelled when used.
Status: proceed to build v1 prototype covering Steps 1–4 above (site, GPS generation,
load, hourly match). Battery/inverter sizing remains a later stage.
