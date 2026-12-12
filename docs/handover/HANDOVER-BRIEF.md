# Hybrid Solar Sizing Software — Handover Brief for Claude

Prepared 12 December 2026 by Spark (Muse), at Amos Oyaro's request, so development
continues with Claude. Read this whole brief before writing any code.

## What this is

A hybrid solar sizing tool for the Kenyan market, built from the calculation logic in
Amos's own Excel workbook (`M5L6_Case_Study_Acme_-_Complex_Design.xlsx`), not from
generic formulas. Amos is an electrical engineer (EBK) and EPRA-licensed solar
technician (T3, A1, A2) in Nairobi. The tool sizes PV + battery + inverter from
**hourly** load vs **hourly** solar generation for the actual site, then produces a
priced BoQ from Kenyan manufacturers' catalogues.

**Commercial plan (Amos, 27 Nov 2026):** sell on Play Store (Android) and web,
7-day free trial then KES 1,000/month. International buyers pay in local currency;
Amos receives KES (he has no USD account). Roadmap: user enters details and
location → app sizes → selects inverter → draws priced BoQ from Kenya catalogues →
total cost → client can request an installer via the app (requests to Amos's company,
matched regionally).

## Current state — read this first

The working app today is a **Muse-hosted web app tied to Amos's account only**. It
is not sellable as-is and its source code cannot be exported. That is why this brief
exists: **rebuild it as a standalone product from this spec**, keeping every rule and
formula below exactly as Amos set them. The Muse version stays live for Amos to use
and compare against while you build. His 5 saved projects are in `saved-projects.json`
in this pack — import them so nothing is lost.

Current app's server actions (for reference): `listprojects`, `getproject`,
`saveproject`, `deleteproject`, `fetchgeneration` (server-side PVGIS fetch).

## Origin documents in this pack

- `decoded-acme-complex-design.md` — the Excel workbook decoded cell by cell,
  including its quirks. The app deliberately fixes the quirks (peak derived from the
  hourly series, never typed separately; battery sized on deficit drawn from the
  battery, not on surplus).
- `first-two-tabs-design-incorporation.md` — the approved app flow for Steps 1–4 and
  the decisions Amos approved on 31 Oct 2026.
- `fluke-decoded-summary.md` — how the Fluke `.fel` logger file was decoded.
- `pricelists/gx-pricelist-extract.md` — the extracted GX catalogue the BoQ prices
  from. Source PDF: `GX_KE_Energy_Price_List_WEF_01.10.2026_Reseller.pdf` (18 MB,
  not in this pack — Amos can supply it).
- `pricelists/Updated_Livoltek_Pricelist.pdf` — Livoltek pricelist (September 2026).

Pricelist sources: GX via Vincent Gadgetronix / Ronald Langat; Livoltek via
Ursulla Jeruto (Hexing Africa).

## App flow — 8 steps

### Step 1 — Site
Project name, site name, GPS coordinates (typed, map-picked, or phone location),
mounting (roof/ground), tilt, azimuth/bearing, system loss %, trial array size (kWp).
Kenya defaults: tilt 12° (10–15° range), facing north, loss 14% (PVGIS convention),
all editable.

### Step 2 — Generation (PVGIS)
- Auto-fetch from PVGIS as soon as valid coordinates are entered. Fetch monthly
  average days for all 12 months plus the annual-average day, at a reference array
  size (10 kWp in saved projects). Store the result **with the project**, with full
  metadata (lat/lon, tilt, azimuth, loss, radiation database, meteo database, years,
  elevation, fetch date).
- On fetch failure: show a clear error with a Retry button. **Never silently
  substitute sample/Acme data.** There is an explicit test-data button for that.
- Design day: worst-month average day is the default (conservative); annual-average
  day available. A month selector in Steps 2 and 4 runs the full hourly simulation
  for any chosen month.

### Step 3 — Load (three ways in)
a. **Hourly entry:** 24 hourly kWh values typed/pasted.
b. **Load schedule builder:** per appliance — name, quantity, rated watts, start–end
   window OR 24-hour tick grid, duty cycle % for cycling loads (fridge, pump).
   Hourly kWh(h) = Σ qty × W × duty × (running in hour h) / 1000.
c. **Data-logger upload:** Fluke `.fel` built and verified (27 Nov 2026). The `.fel`
   is an OLE container with parquet inside; parquet 71 holds 5-minute demand
   (`energy_active_total`, Wh per 5 min) which decodes to hourly kWh. Show
   instrument, description, date range, days logged, total, average and peak day;
   user picks average day, peak day, or a specific logged day. **PEL, Megger and HIT
   Instruments uploads are NOT built yet** — Amos wants all four supported.
- Peak load is always derived from the hourly series, never typed separately.
- Test case (Pamela Mwango, FLUKE 1734, 8–14 Oct 2026): total 337.68 kWh,
  average 48.24 kWh/day, peak day 12 Oct 55.61 kWh, peak ~12.3 kW (5-minute),
  hourly peak ~4.6 kW. This project is "HEAD OFFICE" in `saved-projects.json`,
  including the full decoded logger data.

### Step 4 — Hourly match / simulation
- Trial kWp scales generation linearly: Scaled(h) = Gen(h) × Trial ÷ Reference.
- Per hour: deficit = max(0, Load − Scaled); surplus = max(0, Scaled − Load).
- Live outputs as trial size changes: total load, total scaled solar, solar used
  directly, total deficit, total surplus, % of load met directly, 24-hour chart
  (load vs solar), and the surplus/deficit-vs-kWp sensitivity (deficit barely moves
  once PV roughly matches load, because the deficit is mostly at night — make this
  visible; it is the honest way to choose PV size).

### Step 5 — Battery sizing (efficiencies applied, Amos's rule)
- Battery energy needed = energy drawn from battery ÷ inverter efficiency (95%).
- Optimum usable bank = needed × (1 + margin/100), margin default 25%.
- Optimum installed bank = usable ÷ depth of discharge (90%).
- Units = CEILING(optimum installed ÷ unit size), unit default 5.12 kWh, 48 V system.
- Show all three steps. Worked example (Pamela): drawn 26.44 kWh/day → 27.83 →
  34.79 → 38.65 kWh → 8 units = 40.96 kWh installed.
- State-of-charge walk through the day must not go below the DoD floor
  (min SoC = 100% − DoD; 10% at 90% DoD); load below the floor is unmet.
- Starting-charge field/slider/presets, saved with the project. Intended default
  80% (older saved projects show 50% — verify the default in the rebuild; Amos
  complained on 28 Nov that the overnight check "defaults to 50%" again).
- Optional overnight stretch check 18:00–06:00 (toggle, saved). Pamela passed:
  22.99 kWh needed; at 80% start, 40.96 kWh at 18:00, 35.02 kWh available.
- Also carried in the data model: autonomy days (default 1), C-rate (default 0.5),
  system voltage (48 V).

### Step 6 — Inverter sizing (Amos's formula, exact)
- **Continuous rating = (peak load ÷ 0.8) × 1.20.** Show both steps: peak ÷ 0.8 =
  derated load, then + margin = continuous rating, then step up to the next standard
  size. Margin editable, default 20%; the 0.8 is fixed.
- Worked examples: Acme peak 21.6 kW → 27.0 → 32.4 kW. Pamela hourly peak ~4.6 kW
  → 5.75 → 6.9 kW.
- Phase setting, default 3-phase. Optional surge / largest-motor figure (continuous
  rating alone drives sizing).
- PV input limit check: trial kWp vs inverter kW × 1.30 kWp/kW. A breach is
  **highlighted and the user decides** how to proceed (pick a different inverter and
  re-run, reduce the override, or proceed with a model whose datasheet allows a
  higher ratio). It never caps or changes the recommendation silently. Same for the
  battery discharge check against peak load.
- Catalogue includes the Livoltek 3 kW **off-grid** inverter (KES 32,000, EPC L2),
  labelled clearly as off-grid, not hybrid, in Steps 6 and 8 — for small systems
  (e.g. fridge/freezer, peak 511 W, continuous ~0.77 kW) where the smallest hybrid
  is 5 kW. Auto-suggest it when it covers the continuous rating and is cheapest.
- Last change before handover (v17): Amos reported the inverter size defaulting to
  30 kW again; a fix was built. Verify the default behaviour in the rebuild.

### Step 7 — Solar panel selection
- Manufacturers: Jinko, LONGi, Canadian Solar, Trina, JA Solar.
- Wattage bins 595–630 W per manufacturer, 620 W default; plus a 420–450 W
  residential range (added 28 Nov). No 320/350/400 W bins (discontinued). A lower
  range down to 280 W is **unresolved** — Amos replied "Only twenty eight." and it
  was never settled. Ask him before building it.
- Verified 620 W specs: Jinko Tiger Neo JKM620N-66HL4M-BDV — Vmp 40.74 V,
  Imp 15.22 A, Voc 49.08 V, Isc 16.08 A, 22.95%, 2382×1134×30 mm, 32.4 kg.
  LONGi Hi-MO 7 LR8-66HGD-620M — 40.91 V, 15.16 A, 48.78 V, 16.05 A, 23.0%,
  2382×1134×30, 33.5 kg. Canadian Solar TOPBiHiKu6 CS6.2-66TB-620 — 41.2 V,
  15.06 A, 48.4 V, 16.08 A, 23.0%, 2382×1134×30, 32.8 kg. Trina Vertex N
  TSM-NEG19RC.20 620W — 41.4 V, 15.0 A, 49.6 V, 15.91 A, 23.0%, 2382×1134×30,
  33.0 kg. JA Solar JAM66D45 620/LB — Vmp 40.21 V, Voc 48.5 V, 2382×1134, 33.1 kg.
- Show Vmp, Voc, Imp, Isc, size, weight for the selected module.
- Modules = CEILING(trial kWp × 1000 ÷ module watts); installed kWp =
  modules × watts ÷ 1000.

### Step 8 — Priced BoQ
- Catalogue from the two pricelists. **RETAIL prices only, never discounted:**
  GX retail column (not reseller); Livoltek EPC Price L2 (not Distributor L1).
- Panels: flat **KES 19/W** for any make/model (620 W = KES 11,780).
- Inverters: Sunsynk from GX; Livoltek HP3/HP1/Hyper (plus the 3 kW off-grid) from
  Livoltek. Batteries: Freedom Won, ATESS (GX), Livoltek.
- Mounting: GX WOCHN aluminium per Wp — pitched roof KES 12.06/Wp, flat/tilted
  KES 15.08/Wp, ground KES 28.65/Wp, with mounting-type choice.
- VAT: inverters, batteries and charge controllers are VAT-exempt; mounting and
  accessories VAT-inclusive. **No blanket 16% on the BoQ total.**
- Show price source and date per line (GX effective 01.10.2026; Livoltek
  September 2026). Save BoQ picks with the project; include in CSV export.
- Validation: the Acme case BoQ totalled **KES 7,256,771** — use it as a regression
  check for the rebuild.
- **Open pricing decision:** Amos has a Livoltek pricelist marked up +30% (his
  selling sheet). The app still prices Livoltek at EPC L2 list, i.e. 30% below his
  selling sheet on Livoltek lines. Options put to him: app to +30%, keep list, or
  show both. He has not picked. Do not change Livoltek pricing until he does, and
  never apply +30% retrospectively to the SMPI Kitui Bakery quotes.

### Projects, export
- Save/open projects with everything: site, generation, load (mode, schedule, logger
  source), design month/day, battery settings, inverter picks, module pick, BoQ
  picks, overnight toggle. CSV export includes sizing results and BoQ.
- Amos still owes a save/open round-trip confirmation on the Muse version (month,
  starting charge, logger load, Step 6/7 picks, BoQ picks, overnight toggle) — the
  rebuild must round-trip all of these; test it and show him.

## Data model (from the saved projects)

`name, siteName, lat, lon, tilt, bearing, mounting, lossPct, refKwp, trialKwp,
designDay (worst|annual), designMonth, generation {…PVGIS metadata + monthlyDays,
annualDay, monthlyYield, worstMonth}, loadMode (hourly|schedule|logger), hourlyLoad[24],
schedule[{id,name,qty,watts,mode(window|ticks),startHour,endHour,hours[24],duty}],
loadSource {kind, fileName, instrument, description, dates, days[], averageDay,
peakDay…, selectedDay}, batteryUnitKwh, batterySystemVoltage, batteryDodPct,
batteryInvEffPct, batteryMarginPct, batteryAutonomyDays, batteryCRate,
batteryStartSocPct, overnightCheckEnabled, inverterMarginPct, inverterPhase,
inverterPvRatio, inverterSurgeKw, inverterUnitKw, moduleManufacturer, moduleWatts,
boqInverterId, boqInverterQty, boqBatteryId, boqBatteryQty, boqMountingType,
boqControlBoxes, updatedAt`

In `saved-projects.json`, generation hourly arrays are omitted (they are PVGIS-derived
and re-fetchable from the stored coordinates/tilt/loss); metadata and monthly yields
are kept. Everything else is complete.

## Open items / decisions for Amos

1. Livoltek +30% pricing in the app (above) — his pick needed.
2. Panel range down to 280 W — unresolved.
3. PEL / Megger / HIT logger uploads — not built; Fluke is the template.
4. Step 5 starting-charge default (intended 80%) and Step 6 inverter default —
   verify in rebuild.
5. Standalone product architecture for Play Store + web + KES 1,000/month billing —
   not started; this is the main build.
6. Installer-request feature (client requests installer via app) — roadmap, not built.

## Amos's working rules (apply throughout)

- Show the working behind every figure; verify before presenting anything as done.
- Retail prices only in BoQs. Never silently substitute data (no fake generation,
  no capped recommendations) — highlight the problem and let the user decide.
- Kenya defaults: tilt 10–15°, north-facing, 230 V / 50 Hz context, KES.
- Fast, direct communication. Answer the exact question first. Every correction he
  gives becomes a standing standard.
- Agree scope/format before building big pieces; build in the chunk size he asks for.

## Suggested first prompt for Claude

"Read HANDOVER-BRIEF.md and the other files in this folder. This is my hybrid solar
sizing app, currently running as a Muse-hosted app that can't be sold. I want a
standalone product: web first, then Android on Play Store, 7-day free trial then
KES 1,000/month. Before writing code: (1) confirm you understand every sizing rule
and formula in the brief, (2) propose the tech stack and architecture, (3) tell me
how you'll import my 5 saved projects and prove the rebuild matches the current app
— including the Acme BoQ total of KES 7,256,771 and the Pamela battery example
(26.44 → 8 × 5.12 kWh). Then we build step by step, one step at a time, and I
approve each step before the next."
