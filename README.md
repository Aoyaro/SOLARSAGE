# SolarSage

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

## Assumptions to confirm with Amos

- Schedule windows are start-inclusive and end-exclusive, and wrap past midnight: 18 → 7 runs 18:00–06:59.
- In the SoC walk, surplus charges the bank 1:1 (no charge loss) and discharge is ÷ inverter efficiency.
- The HEAD OFFICE logger data is labelled Africa/Nairobi but stores UTC offset 1 h. Its night-time peaks may be shifted by 2 h.
