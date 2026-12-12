# Decoded: M5L6 Case Study Acme — Complex Design
Source: `M5L6_Case_Study_Acme_-_Complex_Design.xlsx` (shared by Amos, 2026-10-31)
Status: Muse's decode, awaiting Amos's confirmation/correction.

## Workbook at a glance
3 sheets, no named ranges, no data validation, no hidden sheets.
Colour code (from the Battery sheet legend): **green = user input, red = auto-calculated, blue = result/conclusion.**

| Sheet | Role |
|---|---|
| Solar Generation | 8,760 hourly PV generation values (W, plus a kW column = W/1000). A reference generation profile library — only the first day is actually used by the rest of the workbook. Timestamps in the file are jumbled across years (1982–1999 blocks), which does not affect the calculation because only rows 2–25 (day 1) are copied across. |
| Typical Load | One typical day, hour by hour (00:00–23:00): load, solar, surplus/deficit split. This is the engine of the workbook. |
| Battery Sizing Complex Method | Converts the daytime solar surplus into a battery bank: Ah, kWh, series/parallel count, plus a C-rate discharge check. |

## The calculation chain (step by step)

### Step 1 — Typical day load (Typical Load, col E)
- User enters hourly load energy, E2:E25 (kWh per hour; because each step is 1 hour, Load kW in col D is just `=E`, with one exception — see Quirks).
- Totals: `E26 = SUM(E2:E25) = 353.6 kWh/day`; `D26 = MAX(D2:D25) = 20 kW peak`.

### Step 2 — Solar generation for the day (col F)
- User pastes one day's hourly generation (kW) from the Solar Generation sheet — in this case day 1 values exactly.
- That pasted profile corresponds to an array of **84 kWp** (`F29 = 84`, "Solar Capacity").

### Step 3 — Scale solar to the trial array size (col G)
- `G = F × F30 / F29` — linear scaling to the "Solar Capacity override" `F30 = 86 kWp`.
- Scaled day total: `G26 = 355.32 kWh` (vs 347.06 kWh unscaled).

### Step 4 — Hourly surplus / deficit split
- Deficit from battery: `H = IF(E − G < 0, 0, E − G)` → total `H26 = 186.71 kWh/day`.
- Surplus into battery / export: `I = IF(G > E, G − E, 0)` → total `I26 = 188.44 kWh/day`.
- Note: each hour is treated independently. There is **no state-of-charge tracking** — no running battery level, no capacity limit on charging, no charging efficiency, no separation of grid export vs battery charging.

### Step 5 — Battery Ah required (Battery sheet, block 1)
Inputs (green): Usable storage required `G4 = 'Typical Load'!I26 = 188.44 kWh` (the **surplus**, not the deficit),
DoD `G6 = 0.6`, Autonomy `G8 = 1 day`, Maximum load `G10 = 22 kW` (manual — see Quirks),
System voltage `G12 = 120 Vdc`, Inverter efficiency `G14 = 0.972`.

- `Battery Ah required G18 = G4 × G8 × 1000 / G6 / G14 / G12 = 2,692.6 Ah`
- `Battery kWh required G20 = G18 × G12 / 1000 = 323.11 kWh`

### Step 6 — Build the bank from a real battery (block 2)
Inputs: battery unit `L4 = 300 Ah`, `L6 = 12 V` (i.e. a 12 V 300 Ah block).
- Batteries in series: `L10 = G12 / L6 = 120 / 12 = 10`
- Total batteries: `L8 = ROUNDUP(G20 × 1000 / L6 / L4, 0) = 90`
- Parallel banks: `L12 = L8 / L10 = 9` — and a manual override `L15 = 9` (green) is what later formulas actually use.
- Total Ah: `L18 = L4 × L15 = 2,700 Ah` → check `IF(G18 > L18, "Less than Required", "Sufficient")` → **Sufficient**
- Total kWh: `L20 = L18 × L10 × L6 / 1000 = 324 kWh`
- Total batteries: `L22 = L15 × L10 = 90`

### Step 7 — C-rate / discharge-current check (block 3)
Inputs: `R4 = 10` (the C-rate basis, i.e. C10).
- Current the load demands: `R6 = G10 × 1000 / G12 / G14 = 22,000 / 120 / 0.972 = 188.6 A`
- Max current per bank: `R8 = L4 / R4 = 300 / 10 = 30 A`
- Combined banks: `R10 = R8 × L15 = 270 A`
- Verdict: `IF(R6 < R10, "C-Rating of Battery is Sufficient", "...Insufficient — select a lower C rating battery or increase the bank size")` → **Sufficient**
- Loose end: cells Q16:R20 hold a separate, unconnected scratch check (2500 Ah / 10 = 250 A max, × 2 banks = 500 A) that feeds nothing.

## Design summary of the Acme case as the sheet sizes it
Load 353.6 kWh/day, peak 20 kW (22 kW used for the current check) · PV 86 kWp (scaled from an 84 kWp profile) ·
Solar day yield 355.3 kWh · Daily surplus 188.44 kWh · Battery required 323.1 kWh / 2,692.6 Ah @ 120 V ·
Selected: 90 × 12 V 300 Ah (10 in series × 9 parallel) = 324 kWh / 2,700 Ah · C-rate check passes (189 A needed vs 270 A available).

## What this method does NOT do
- No PSH / yield method for PV sizing — PV size is a trial value (the "override"); the sheet tests a chosen size, it does not calculate the optimum.
- No inverter sizing (inverter appears only as an efficiency figure), no string/MPPT sizing, no cable or protection sizing.
- No hourly state-of-charge simulation, charge efficiency, or export limiting.
- Battery model is lead-acid style (12 V blocks, series/parallel to a high DC voltage, DoD 60%, C10 check) — not modern 48 V / 51.2 V LiFePO₄ hybrid units, which parallel in kWh modules and are limited by BMS discharge current (A) and C-rate in a different way.

## Quirks / possible errors to confirm
1. **Battery is sized on surplus (188.44 kWh), not on the load deficit (186.71 kWh).** The two are close here only because PV was chosen to roughly match the load. With a much larger array, surplus — and therefore the battery — would balloon; with a smaller array, the battery would undersize against the night load.
2. **Maximum load mismatch:** Typical Load peak is 20 kW, but the Battery sheet manually uses 22 kW for the current check. Intentional margin, or a stale input?
3. **Typical Load row 18 (16:00):** Load kW is hard-typed as 19 while Load kWh is 21.6 — the `D=E` pattern is broken in that one cell.
4. The Date column is `=TODAY()` in every row — cosmetic only, no effect on sizing.
5. Solar Generation timestamps are out of chronological order in blocks of years — harmless here (only day 1 is used) but it means the sheet cannot do a genuine full-year simulation as pasted.

## Implication for our software
This workbook gives us the **complex (hourly simulation) battery-sizing method**: hourly load vs hourly solar → surplus → Ah → bank build-up → C-rate check.
To become a hybrid sizing tool it still needs: a PV sizing step (PSH or full profile), inverter sizing, string sizing, a proper SOC walk through the day, and a LiFePO₄ battery model.
