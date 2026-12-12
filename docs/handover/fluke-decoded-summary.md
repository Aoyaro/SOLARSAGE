# Fluke logged-data file — decoded summary

Source file supplied by Amos via Google Drive, 2026-11-26.
Drive file ID 1KktJJl5Xu7GKp42kf2yLSdXkHLJdA-m7, downloaded 83,755,008 bytes.
Local copy: `~/workspace/solar-sizing-software/fluke-sample/fluke-export2.xls`
(Note: the name ends .xls but it is NOT an Excel workbook.)

## What the file actually is
- Fluke Energy Analyze Plus project file, original name `ES.121.fel`
- App version 3.11.2.0, build 2024-04-24
- Instrument: FLUKE 1734, serial 60593502, probes iFlex1500-12
- Description in project: `PAMELA MWANGO`
- Location in file: `Africa/Nairobi`
- Study type: 1 (Energy Study)
- Container: OLE2 Compound Document, NOT Excel. xlrd / LibreOffice fail on it.
  Inside it:
  - `project.xml` (3,658 bytes) — metadata, dates, cursors
  - `session#1/session#1.fel` (1,320 bytes) — session header
  - `session#1/session#1.fel.raw` (43,870,208 bytes)
  - `session#1/session#1_70.parquet` (39,593,867 bytes) — main trend data
  - `session#1/session#1_71.parquet` (182,024 bytes) — demand data

Extracted streams are in `~/workspace/solar-sizing-software/fluke-sample/extracted/`.

## Dates
- Project TimeRange (Excel serial): 46303.025418 to 46309.818085
  = 2026-10-08 00:36 to 2026-10-14 19:38, span 6.79 days
- Timestamps in parquet are Windows FILETIME (100 ns since 1601-01-01).
  First timestamp_start = 2026-10-07 23:36:36 UTC.
- Cursor hints in project.xml: 10/9/2026 11:15 (P Avg Total 0.952 kW),
  10/13/2026 13:04 (0.413 kW). Consistent with the 8–14 Oct 2026 range.

## Parquet 70 — trend, 10-second intervals
- 58,690 rows, 183 columns, trend_period = 10 seconds
- Key columns (all power in Watts, energy in Wh per interval):
  - `timestamp_start`, `timestamp_end`
  - `power_rms_active_total_avg` / `_min` / `_max`
  - `power_rms_active_a_avg`, `_b_avg`, `_c_avg`
  - `energy_active_total`, `energy_consumed_total` (Wh in that 10 s interval)
  - voltage_rms_an/bn/cn_avg, current_rms_a/b/c_avg, frequency, THD, etc.
- Total active power: mean 2,071 W, median ~1,145 W, max 12,816 W
- Per phase mean: A 1,567 W, B 292 W, C 212 W — heavily unbalanced, load is
  mainly on Phase A. Phase A max 12,056 W, B max 5,358 W, C max 2,410 W.
- Voltage mean: A-N 240.9 V, B-N 242.4 V, C-N 244.4 V
- Current mean: A 6.86 A, B 1.45 A, C 1.14 A

## Parquet 71 — demand, 5-minute intervals (easiest for sizing)
- 1,957 rows, 23 columns, demand_period = 300 seconds
- Key columns:
  - `timestamp_start`, `timestamp_end`
  - `energy_active_total` (Wh in that 5 min interval)
  - `energy_consumed_total` (same values in this file)
  - voltage_rms_an/bn/cn, current_rms_a/b/c, energy per phase
- Total energy in file: 337.68 kWh over 6.79 days
- Daily kWh (dates as grouped from the Excel start, local):
  - 2026-10-08: 48.67
  - 2026-10-09: 44.24
  - 2026-10-10: 49.91
  - 2026-10-11: 51.48
  - 2026-10-12: 55.61 (peak day)
  - 2026-10-13: 45.13
  - 2026-10-14: 42.63 (partial day, to 19:38)
- Average day: 48.24 kWh/day
- Peak 5-min energy: 1,025 Wh = about 12.3 kW average over that 5 min
- Average-day hourly kWh (kWh used in that hour, averaged over the logged days):
  - 00: 0.88, 01: 1.45, 02: 2.81, 03: 2.92, 04: 2.76, 05: 4.55,
  - 06: 2.86, 07: 1.07, 08: 0.78, 09: 0.69, 10: 0.66, 11: 0.65,
  - 12: 0.88, 13: 4.34, 14: 4.59, 15: 3.89, 16: 2.53, 17: 1.91,
  - 18: 0.79, 19: 0.77, 20: 0.95, 21: 1.13, 22: 3.31, 23: 1.07
  - Total: 48.24 kWh/day
- Note: the hourly pattern has large loads at night / early morning
  (02:00–05:00, 13:00–15:00, 22:00). Confirm with Amos whether that is
  the real site pattern (e.g. pumping) or a timezone / phase issue.

## How the sizing app should use this file
- Accept the Fluke Energy Analyze Plus project file itself (.fel container),
  not only a CSV/Excel export. Amos does not have Energy Analyze Plus to
  re-export it, and the file he has is this format.
- Parse, in order of preference:
  1. Parquet 71 (5-min demand): `timestamp_start` (FILETIME) +
     `energy_active_total` (Wh per 5 min). Sum into hourly kWh.
  2. Parquet 70 (10-s trend): `power_rms_active_total_avg` (W) as fallback,
     energy = power × interval / 3600.
- Show after upload: instrument (FLUKE 1734), description (PAMELA MWANGO),
  date range, days logged, interval, total kWh, average kWh/day, peak day,
  peak kW, missing hours, and the resulting 24-hour load profile, labelled
  with source file and dates.
- Let the user pick the design day: average day, peak day (12 Oct 2026,
  55.61 kWh), or a specific logged day.
- The 75 MB size comes from 183 columns × 58,690 rows at 10 s, plus the
  raw stream. The app must parse it client-side / server-side and keep
  only timestamp + total energy, discarding the other ~180 columns.
- Other files in the shared KNX Drive folder are NOT part of this:
  recovery-code text files and a Schneider PDF. Do not use or disclose them.
