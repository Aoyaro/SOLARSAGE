# SolarSage PV Studio

Hybrid, off-grid and commercial solar PV sizing for the Kenyan market, rebuilt as a standalone product from the Muse prototype. The spec is in `docs/handover/HANDOVER-BRIEF.md`; every formula there is kept exactly.

## Layout

- `packages/engine`: the sizing engine, pure TypeScript with no UI. It is shared by the web and Android apps.
  - `load.ts`: Step 3. Schedule → hourly kWh, and stats with the peak derived from the series.
  - `match.ts`: Steps 2 and 4. Design-day selection, hourly match (scaled / deficit / surplus) and the sensitivity curve.
  - `battery.ts`: Step 5. Drawn ÷ η → × (1 + margin) → ÷ DoD → units, plus the SoC walk and the overnight check.
  - `inverter.ts`: Step 6. (Peak ÷ 0.8) × (1 + margin), next standard size, and the PV ratio check.
  - `modules.ts`: Step 7. Verified 620 W datasheets, wattage bins and module count.
  - `project.ts`: the data model, the Muse import/export, and which load the design uses.
- `packages/engine/fixtures`: the Acme day (from Amos's workbooks) and the 5 saved Muse projects.

- `packages/web`: the web app (React + Vite). Steps 1–2 so far: site and PVGIS generation.
- `supabase/functions/pvgis`: server function that forwards PVGIS requests, because PVGIS blocks browser calls. It works on the Supabase free plan.

## Run the web app

```
npm install
npm run dev -w @solarsage/web     # http://localhost:5173; /api/pvgis runs locally through packages/web/api/pvgis.ts
```

## Deploy (Vercel Hobby, free)

Import this repo in Vercel with **Root Directory `packages/web`** (framework Vite). `packages/web/api/pvgis.ts` runs as a server function: it calls PVGIS
seriescalc (v5_3, aspect = bearing − 180), averages by Nairobi hour per month and returns a small summary.
Browsers cannot call PVGIS directly, so the app always goes through this function. To host the web app elsewhere,
build with `VITE_API_BASE=https://<vercel-app>/api/`. `supabase/functions/pvgis` is an older passthrough, kept for reference.

## Load (step 3 in the brief)

Three ways in: appliance schedule (windows include both end hours), 24 typed or pasted hourly values, or a logger file.
Fluke `.fel` project files are read in the browser (`packages/engine/src/fluke.ts`: OLE container, parquet `_71` 5-minute
demand, fallback `_70` 10-second power). PEL, Megger, HIT and other loggers come in as CSV with a column check
(`logger.ts`: separate date/time columns, W/kW/Wh/kWh, meter registers). Everything is put on Nairobi time (GMT+3);
average day = all logged energy ÷ days logged, partial days included, as in the Muse app.

## Tests

```
npm install
npm test
```

The regression tests pin Amos's worked examples:

- Acme at 86 kWp: deficit 186.71, surplus 188.44 kWh.
- Inverter: 21.6 → 27.0 → 32.4 kW.
- Pamela battery: 26.44 → 27.83 → 34.79 → 38.65 kWh, 8 × 5.12 kWh.
- Overnight check: 35.02 kWh available.
- Logger: 48.24 kWh average day.
- A full round trip of all 5 saved projects.

## Confirmed by Amos (12 Dec 2026)

- Schedule windows include both the start and the end hour. Hours are labelled 00:00–23:00, so 0 → 23 is the whole day.
- All times are Nairobi time (GMT+3). Logger data decoded at another offset is moved to Nairobi time on import, with a visible note.

## Assumptions to confirm with Amos

- In the SoC walk, surplus charges the bank 1:1 (no charge loss) and discharge is ÷ inverter efficiency.

