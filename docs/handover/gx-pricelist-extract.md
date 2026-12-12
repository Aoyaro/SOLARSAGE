# GX Kenya pricelist — extracted catalogue for the hybrid solar sizing software

**Source file:** `GX_KE_Energy_Price_List_WEF_01.10.2026_Reseller.pdf` — Gadgetronix Energy Price List, Kenya, **all prices valid from 1st October 2026**, 85 pages, 17 MB, sent by Vincent Gadgetronix (Ronald Langat, Sales Engineer, +254 711 194637) on WhatsApp, 7 Nov 2026.

**Extracted:** 2026-11-27, by table extraction from the PDF text layer (pdfplumber). **571 priced rows found, 570 distinct SKUs** (one row on p. 40 is a garbled duplicate of another row and was dropped — see §11). Every price below is copied from the PDF; nothing was invented. Product names are as printed in the PDF, including its spelling (e.g. "PHEONIX" for Phoenix).

## Summary — counts

| Category | Models found in the GX file |
|---|---|
| **Solar panels** | **0** — see note below |
| **Hybrid inverters (PV hybrid, with MPPT)** | **30** — Sunsynk 14 + ATESS HPS 12 + Victron EasySolar/Multi RS Solar 4 |
| Sunsynk all-in-one inverter + battery units | 5 (LifeLynk 3, Contour 2) — counted separately, not in the 30 |
| Battery inverters (PCS, no PV input) | 7 — ATESS PCS 100–1000 kW |
| Inverter-chargers (no built-in MPPT) | 35 — Victron MultiPlus 29 + Quattro 6 |
| Standalone inverters | 22 — Victron Phoenix / Smart |
| **Batteries** | **42** — Freedom Won 11 + ATESS kits 25 + ATESS modules 4 + Eternity gel 2 |
| **Charge controllers** | **35** — Victron PWM 3 + BlueSolar MPPT 12 + SmartSolar MPPT 17 + ATESS 3 |
| **Mounting (WOCHN aluminium)** | **50** — 6 per-Wp rates + 44 parts/accessories |
| **Protection, combiner boxes, cables (Suntree)** | **125** |
| Victron cables, fuses, monitoring, accessories, chargers, DC-DC | 120 (cables 19 + fuses 27 + monitoring 28 + accessories 46) + chargers 20 (Blue Power 13 + Skylla 7) + Orion DC-DC 17 + Phoenix charger 1 + EV charger 1 (see §8) |
| ATESS battery racks, cabinets, BMS, bypass cabinets, accessories | 18 + 5 + 2 |
| **Total priced rows in the PDF** | **571 rows / 570 distinct SKUs** |

> **Headline finding — no solar panels in this file.** A search of all 571 rows for panel, Jinko, LONGi, Trina, Canadian Solar, JA Solar and "solar module" finds no PV module at all. The only hit for "panel" is a Victron GX panel enclosure (10-VIC-1124, p. 56, KES 4,222.40 retail). **Panel prices for the BoQ must come from another pricelist** — for comparison, the Livoltek pricelist (§12) lists a TW 625 W bifacial panel at KES 10,000 and a Renesola 610 W bifacial panel at KES 9,760.

## Price basis — read this before using the prices in a BoQ

- **Two prices per item.** Every table has a **Retail** price and a **Reseller** price. The reseller price is the retail price less **15% discount** (reseller ÷ retail = 0.85, checked across the file, apart from rounding to the nearest 10 cents). This file is the *reseller* pricelist, so the Reseller KES column is the price Amos as a reseller would pay GX; the Retail KES column is the list price to an end customer. Which one goes into a client BoQ — reseller cost, retail, or reseller plus a margin — is a decision for Amos; it is **not** decided in this extract.
- **Currency.** Each price is given in USD and in KES. KES ≈ USD × 130 in this file (e.g. $1,240.00 = Ksh161,200.00). The KES figures below are the PDF's own KES figures, not recomputed from USD.
- **VAT.** The PDF states the VAT treatment **per table**, in the column headings. Two treatments occur: **"VAT Exempt"** (all inverters, inverter-chargers, batteries and charge controllers in this file) and **"VAT Inclusive"** (mounting, Suntree protection/cables, Victron accessories/cables/fuses/monitoring, water heaters). The VAT column in every table below is the PDF's own statement for that item's table. **Do not add VAT on top of a "VAT Inclusive" price, and do not add VAT to a "VAT Exempt" item** — the PDF gives no VAT rate or ex-VAT base to recompute from.
- **Prices are per unit** as listed, except the six WOCHN mounting rates in §6, which are **per watt-peak (KES/Wp)** for the whole mounting system, and the per-Wp panel price in the Livoltek comparison (§12).
- **Anomalies in the PDF (reported as printed, not corrected).** (1) Sunsynk 8 kW single-phase (Ksh144,430 retail) is cheaper than Sunsynk 5.5 kW (Ksh161,200) and cheaper than Sunsynk Compact 5 kW (Ksh146,120). (2) ATESS PCS500 (Ksh4,048,200) is cheaper than ATESS PCS250 (Ksh4,722,900). (3) Victron MultiPlus-II 5 kVA 48 V (Ksh89,050) is cheaper than several smaller MultiPlus-II models. Confirm these with GX before quoting them to a client.

## 1. Solar panels — 0 models

None listed in this file. See the summary note above. Do not use a panel price from this file in a BoQ.

## 2. Hybrid inverters — 30 models (PV hybrid, with MPPT)

Peak load in the sizing app is in kW; these are the GX hybrid inverters the app can select from. All are **VAT Exempt**. Phase is as named in the product name: "SINGLE PHASE" = 1-phase, "THREE PHASE" / "3P" = 3-phase. Battery voltage is 48 V unless the name says HV (high voltage, Sunsynk 20/30/50/80 kW and ATESS HPS).

### 2.1 Sunsynk single-phase hybrid — 9 models (p. 29)

| SKU | Product (as in PDF) | Retail KES | Reseller KES | VAT | p. |
| --- | --- | --- | --- | --- | --- |
| 10-SUNS-0100 | SUNSYNK 5.5KW 48V SINGLE PHASE HYBRID INVERTER | Ksh161,200.00 | Ksh137,020.00 | VAT Exempt | 29 |
| 10-SUNS-0107 | SUNSYNK COMPACT 5KW 48V SINGLE PHASE HYBRID INVERTER | Ksh146,120.00 | Ksh124,202.00 | VAT Exempt | 29 |
| 10-SUNS-0101 | SUNSYNK 8KW 48V SINGLE PHASE HYBRID INVERTER | Ksh144,430.00 | Ksh122,765.50 | VAT Exempt | 29 |
| 10-SUNS-0108 | SUNSYNK COMPACT 8KW 48V SINGLE PHASE HYBRID INVERTER | Ksh185,640.00 | Ksh157,794.00 | VAT Exempt | 29 |
| 10-SUNS-0103 | SUNSYNK 12KW 48V SINGLE PHASE HYBRID INVERTER | Ksh244,270.00 | Ksh207,629.50 | VAT Exempt | 29 |
| 10-SUNS-0102 | SUNSYNK 16KW 48V SINGLE PHASE HYBRID INVERTER | Ksh309,660.00 | Ksh263,211.00 | VAT Exempt | 29 |
| 10-SUNS-0104 | SUNSYNK LYNKS 3.6KW 48V IP41 SINGLE PHASE HYBRID INVERTER | Ksh89,570.00 | Ksh76,134.50 | VAT Exempt | 29 |
| 10-SUNS-0105 | SUNSYNK LYNKS 6KW 48V IP41 SINGLE PHASE HYBRID INVERTER | Ksh107,510.00 | Ksh91,383.50 | VAT Exempt | 29 |
| 10-SUNS-0106 | SUNSYNK LYNKS 8KW 48V IP41 SINGLE PHASE HYBRID INVERTER | Ksh126,750.00 | Ksh107,737.50 | VAT Exempt | 29 |

### 2.2 Sunsynk 3-phase hybrid — 5 models (p. 29)

| SKU | Product (as in PDF) | Retail KES | Reseller KES | VAT | p. |
| --- | --- | --- | --- | --- | --- |
| 10-SUNS-0200 | SUNSYNK 12KW 48V THREE PHASE HYBRID INVERTER | Ksh259,870.00 | Ksh220,889.50 | VAT Exempt | 29 |
| 10-SUNS-0203 | SUNSYNK 20KW HV THREE PHASE HYBRID INVERTER | Ksh306,930.00 | Ksh260,890.50 | VAT Exempt | 29 |
| 10-SUNS-0202 | SUNSYNK 30KW HV THREE PHASE HYBRID INVERTER | Ksh422,240.00 | Ksh358,904.00 | VAT Exempt | 29 |
| 10-SUNS-0201 | SUNSYNK 50KW HV THREE PHASE HYBRID INVERTER | Ksh670,020.00 | Ksh569,517.00 | VAT Exempt | 29 |
| 10-SUNS-0204 | SUNSYNK 80KW HV THREE PHASE HYBRID INVERTER | Ksh1,150,110.00 | Ksh977,593.50 | VAT Exempt | 29 |

### 2.3 Sunsynk all-in-one / portable — 5 models (p. 30)

| SKU | Product (as in PDF) | Retail KES | Reseller KES | VAT | p. |
| --- | --- | --- | --- | --- | --- |
| 10-SUNS-0300 | SUNSYNK LIFELYNK S ALL-IN-ONE 48V INVERTER C/W 2.5kW AC OUTPUT & 2kWh LiFePO4 BATTERY | Ksh174,070.00 | Ksh147,959.50 | VAT Exempt | 30 |
| 10-SUNS-0301 | SUNSYNK LIFELYNK L ALL-IN-ONE 48V INVERTER C/W 3.6kW AC OUTPUT & 3.84kWh LiFePO4 BATTERY | Ksh242,060.00 | Ksh205,751.00 | VAT Exempt | 30 |
| 10-SUNS-0302 | SUNSYNK LIFELYNK XL ALL-IN-ONE 48V INVERTER C/W 5.5kW AC OUTPUT & 5.22kWh LiFePO4 BATTERY | Ksh262,990.00 | Ksh223,541.50 | VAT Exempt | 30 |
| 10-SUNS-0303 | SUNSYNK CONTOUR 1000 - 1000W AC OUTPUT C/W 921.6Wh CAPACITY | Ksh65,910.00 | Ksh56,023.50 | VAT Exempt | 30 |
| 10-SUNS-0304 | SUNSYNK CONTOUR 2000 - 1000W AC OUTPUT C/W 1843.1Wh CAPACITY | Ksh88,010.00 | Ksh74,808.50 | VAT Exempt | 30 |

These 5 are not counted in the 30 hybrid inverters above: each unit is an inverter with a built-in LiFePO4 battery, so the battery kWh is fixed to the unit and they do not fit the app's separate battery-bank sizing.

### 2.4 ATESS HPS large 3-phase hybrid — 5 models (p. 32)

| SKU | Product (as in PDF) | Retail KES | Reseller KES | VAT | p. |
| --- | --- | --- | --- | --- | --- |
| 10-ATT-0100 | ATESS HPS30 (30kw/33kVA) - 3P HYBRID INVERTER | Ksh1,012,050.00 | Ksh860,242.50 | VAT Exempt | 32 |
| 10-ATT-0101 | ATESS HPS50 (50kw/65kVA) - 3P HYBRID INVERTER | Ksh1,518,140.00 | Ksh1,290,419.00 | VAT Exempt | 32 |
| 10-ATT-0102 | ATESS HPS100 (100kw/110kVA) - 3P HYBRID INVERTER | Ksh2,857,140.00 | Ksh2,428,569.00 | VAT Exempt | 32 |
| 10-ATT-0103 | ATESS HPS120 (120kw/132kVA) - 3P HYBRID INVERTER | Ksh3,238,560.00 | Ksh2,752,776.00 | VAT Exempt | 32 |
| 10-ATT-0104 | ATESS HPS150 (150kw/165kVA) - 3P HYBRID INVERTER | Ksh3,643,380.00 | Ksh3,096,873.00 | VAT Exempt | 32 |

### 2.5 ATESS HPS TL 3-phase hybrid — 7 models (p. 32)

| SKU | Product (as in PDF) | Retail KES | Reseller KES | VAT | p. |
| --- | --- | --- | --- | --- | --- |
| 10-ATT-0200 | ATESS HPS15000TL (15KW) - 3P HYBRID INVERTER | Ksh404,820.00 | Ksh344,097.00 | VAT Exempt | 32 |
| 10-ATT-0201 | ATESS HPS20000TL (20KW) - 3P HYBRID INVERTER | Ksh449,800.00 | Ksh382,330.00 | VAT Exempt | 32 |
| 10-ATT-0202 | ATESS HPS30000TL (30KW) - 3P HYBRID INVERTER | Ksh494,780.00 | Ksh420,563.00 | VAT Exempt | 32 |
| 10-ATT-0203 | ATESS HPS40000TL (40kw) - 3P HYBRID INVERTER | Ksh629,720.00 | Ksh535,262.00 | VAT Exempt | 32 |
| 10-ATT-0204 | ATESS HPS50000TL (50kw) - 3P HYBRID INVERTER | Ksh674,700.00 | Ksh573,495.00 | VAT Exempt | 32 |
| 10-ATT-0205 | ATESS HPS100000TL (100kw) - 3P HYBRID INVERTER | Ksh1,349,400.00 | Ksh1,146,990.00 | VAT Exempt | 32 |
| 10-ATT-0206 | ATESS HPS125000TL (125kw) - 3P HYBRID INVERTER | Ksh1,560,000.00 | Ksh1,326,000.00 | VAT Exempt | 32 |

### 2.6 Victron EasySolar / Multi RS Solar hybrid — 4 models (p. 15)

| SKU | Product (as in PDF) | Retail KES | Reseller KES | VAT | p. |
| --- | --- | --- | --- | --- | --- |
| 10-VIC-0404 | VICTRON EASYSOLAR-II 3kVA 24V MPPT 250/70 GX | Ksh186,680.00 | Ksh158,678.00 | VAT Exempt | 15 |
| 10-VIC-0405 | VICTRON EASYSOLAR-II 3kVA 48V MPPT 250/70 GX | Ksh168,480.00 | Ksh143,208.00 | VAT Exempt | 15 |
| 10-VIC-0407 | VICTRON EASYSOLAR-II 5kVA 48V MPPT 250/100 GX | Ksh237,770.00 | Ksh202,104.50 | VAT Exempt | 15 |
| 10-VIC-0408 | VICTRON MULTI RS SOLAR 6kVA 48V MPPT 450/100 | Ksh258,440.00 | Ksh219,674.00 | VAT Exempt | 15 |

Sunsynk accessory: 10-SUNS-0400 SUNSYNK Wi-Fi DATA LOGGER, retail Ksh8,444.80, reseller Ksh7,178.08, **VAT Inclusive**, p. 30.

## 3. Battery inverters, inverter-chargers and standalone inverters

### 3.1 ATESS PCS battery inverters — 7 models (p. 34, VAT Exempt)

Power Conversion Systems for battery storage. They have **no PV input** — they are not hybrid inverters and should not be selected as the PV inverter in the sizing app, but they are relevant for large battery-only / C&I storage BoQs.

| SKU | Product (as in PDF) | Retail KES | Reseller KES | VAT | p. |
| --- | --- | --- | --- | --- | --- |
| 10-ATT-0500 | ATESS PCS100 (100kw/110kVA) BATTERY INVERTER C/W INBUILT TRANSFORMER | Ksh2,698,800.00 | Ksh2,293,980.00 | VAT Exempt | 34 |
| 10-ATT-0501 | ATESS PCS250 (250kw/275kVA) BATTERY INVERTER C/W INBUILT TRANSFORMER | Ksh4,722,900.00 | Ksh4,014,465.00 | VAT Exempt | 34 |
| 10-ATT-0502 | ATESS PCS500 (500kw/550kVA) BATTERY INVERTER | Ksh4,048,200.00 | Ksh3,440,970.00 | VAT Exempt | 34 |
| 10-ATT-0503 | ATESS PCS630 (630kw/693kVA) BATTERY INVERTER | Ksh4,947,800.00 | Ksh4,205,630.00 | VAT Exempt | 34 |
| 10-ATT-0504 | ATESS PCS1000 (1000kw/1100kVA) BATTERY INVERTER | Ksh8,546,200.00 | Ksh7,264,270.00 | VAT Exempt | 34 |
| 10-ATT-0505 | ATESS PCS250S (250kw/250kVA) BATTERY INVERTER C/W INBUILT TRANSFORMER & BYPASS | Ksh5,172,700.00 | Ksh4,396,795.00 | VAT Exempt | 34 |
| 10-ATT-0506 | ATESS PCS350S (350kw/350kVA) BATTERY INVERTER C/W INBUILT TRANSFORMER & BYPASS | Ksh6,072,300.00 | Ksh5,161,455.00 | VAT Exempt | 34 |

### 3.2 Victron MultiPlus inverter-chargers — 29 models (pp. 11–12, VAT Exempt)

Inverter + battery charger, no built-in MPPT. In a hybrid system they need a separate MPPT charge controller (§5). Sizes are in kVA as printed; the app's kW continuous rating is not the same number — check the Victron datasheet before mapping kVA to kW.

| SKU | Product (as in PDF) | Retail KES | Reseller KES | VAT | p. |
| --- | --- | --- | --- | --- | --- |
| 10-VIC-0200 | VICTRON MULTIPLUS 500VA 12V INVERTER CHARGER | Ksh43,420.00 | Ksh36,907.00 | VAT Exempt | 11 |
| 10-VIC-0201 | VICTRON MULTIPLUS 500VA 24V INVERTER CHARGER | Ksh43,420.00 | Ksh36,907.00 | VAT Exempt | 11 |
| 10-VIC-0202 | VICTRON MULTIPLUS 500VA 48V INVERTER CHARGER | Ksh36,400.00 | Ksh30,940.00 | VAT Exempt | 11 |
| 10-VIC-0203 | VICTRON MULTIPLUS 800VA 12V INVERTER CHARGER | Ksh56,030.00 | Ksh47,625.50 | VAT Exempt | 11 |
| 10-VIC-0204 | VICTRON MULTIPLUS 800VA 24V INVERTER CHARGER | Ksh56,030.00 | Ksh47,625.50 | VAT Exempt | 11 |
| 10-VIC-0205 | VICTRON MULTIPLUS 800VA 48V INVERTER CHARGER | Ksh42,770.00 | Ksh36,354.50 | VAT Exempt | 11 |
| 10-VIC-0208 | VICTRON MULTIPLUS 1.2kVA 12V INVERTER CHARGER | Ksh68,510.00 | Ksh58,233.50 | VAT Exempt | 11 |
| 10-VIC-0209 | VICTRON MULTIPLUS 1.2kVA 24V INVERTER CHARGER | Ksh68,510.00 | Ksh58,233.50 | VAT Exempt | 11 |
| 10-VIC-0210 | VICTRON MULTIPLUS C 1.2kVA 12V INVERTER CHARGER | Ksh127,270.00 | Ksh108,179.50 | VAT Exempt | 11 |
| 10-VIC-0212 | VICTRON MULTIPLUS 1.6kVA 12V INVERTER CHARGER | Ksh88,010.00 | Ksh74,808.50 | VAT Exempt | 11 |
| 10-VIC-0213 | VICTRON MULTIPLUS 1.6kVA 24V INVERTER CHARGER | Ksh88,010.00 | Ksh74,808.50 | VAT Exempt | 11 |
| 10-VIC-0216 | VICTRON MULTIPLUS 2kVA 12V INVERTER CHARGER | Ksh130,000.00 | Ksh110,500.00 | VAT Exempt | 11 |
| 10-VIC-0217 | VICTRON MULTIPLUS 2kVA 24V INVERTER CHARGER | Ksh115,310.00 | Ksh98,013.50 | VAT Exempt | 11 |
| 10-VIC-0220 | VICTRON MULTIPLUS 3kVA 12V INVERTER CHARGER | Ksh167,050.00 | Ksh141,992.50 | VAT Exempt | 11 |
| 10-VIC-0221 | VICTRON MULTIPLUS 3kVA 24V INVERTER CHARGER | Ksh158,210.00 | Ksh134,478.50 | VAT Exempt | 11 |
| 10-VIC-0222 | VICTRON MULTIPLUS 3kVA 48V INVERTER CHARGER | Ksh115,440.00 | Ksh98,124.00 | VAT Exempt | 11 |
| 10-VIC-0223 | VICTRON MULTIPLUS-II 3kVA 12V INVERTER CHARGER | Ksh155,090.00 | Ksh131,826.50 | VAT Exempt | 11 |
| 10-VIC-0224 | VICTRON MULTIPLUS-II 3kVA 24V INVERTER CHARGER | Ksh124,020.00 | Ksh105,417.00 | VAT Exempt | 11 |
| 10-VIC-0225 | VICTRON MULTIPLUS-II 3kVA 48V INVERTER CHARGER | Ksh82,420.00 | Ksh70,057.00 | VAT Exempt | 11 |
| 10-VIC-0226 | VICTRON MULTIPLUS-II 3kVA 24V GX INVERTER CHARGER | Ksh245,440.00 | Ksh208,624.00 | VAT Exempt | 11 |
| 10-VIC-0227 | VICTRON MULTIPLUS-II 3kVA 48V GX INVERTER CHARGER | Ksh93,860.00 | Ksh79,781.00 | VAT Exempt | 12 |
| 10-VIC-0228 | VICTRON MULTIPLUS 5kVA 24V INVERTER CHARGER | Ksh237,900.00 | Ksh202,215.00 | VAT Exempt | 12 |
| 10-VIC-0229 | VICTRON MULTIPLUS 5kVA 48V INVERTER CHARGER | Ksh163,410.00 | Ksh138,898.50 | VAT Exempt | 12 |
| 10-VIC-0230 | VICTRON MULTIPLUS-II 5kVA 24V INVERTER CHARGER | Ksh287,950.00 | Ksh244,757.50 | VAT Exempt | 12 |
| 10-VIC-0231 | VICTRON MULTIPLUS-II 5kVA 48V INVERTER CHARGER | Ksh89,050.00 | Ksh75,692.50 | VAT Exempt | 12 |
| 10-VIC-0232 | VICTRON MULTIPLUS-II 5kVA 48V GX INVERTER CHARGER | Ksh137,280.00 | Ksh116,688.00 | VAT Exempt | 12 |
| 10-VIC-0233 | VICTRON MULTIPLUS-II 8kVA 48V INVERTER CHARGER | Ksh204,620.00 | Ksh173,927.00 | VAT Exempt | 12 |
| 10-VIC-0234 | VICTRON MULTIPLUS-II 10kVA 48V INVERTER CHARGER | Ksh244,270.00 | Ksh207,629.50 | VAT Exempt | 12 |
| 10-VIC-0235 | VICTRON MULTIPLUS-II 15kVA 48V INVERTER CHARGER | Ksh323,830.00 | Ksh275,255.50 | VAT Exempt | 12 |

### 3.3 Victron Quattro inverter-chargers — 6 models (p. 15, VAT Exempt)

| SKU | Product (as in PDF) | Retail KES | Reseller KES | VAT | p. |
| --- | --- | --- | --- | --- | --- |
| 10-VIC-0300 | VICTRON QUATTRO 5kVA 48V INVERTER CHARGER | Ksh290,680.00 | Ksh247,078.00 | VAT Exempt | 15 |
| 10-VIC-0301 | VICTRON QUATTRO-II 5kVA 24V INVERTER CHARGER | Ksh266,760.00 | Ksh226,746.00 | VAT Exempt | 15 |
| 10-VIC-0302 | VICTRON QUATTRO-II 5kVA 48V INVERTER CHARGER | Ksh254,280.00 | Ksh216,138.00 | VAT Exempt | 15 |
| 10-VIC-0304 | VICTRON QUATTRO 8kVA 48V INVERTER CHARGER | Ksh277,030.00 | Ksh235,475.50 | VAT Exempt | 15 |
| 10-VIC-0305 | VICTRON QUATTRO 10kVA 48V INVERTER CHARGER | Ksh314,470.00 | Ksh267,299.50 | VAT Exempt | 15 |
| 10-VIC-0306 | VICTRON QUATTRO 15kVA 48V INVERTER CHARGER | Ksh392,470.00 | Ksh333,599.50 | VAT Exempt | 15 |

### 3.4 Victron Phoenix / Smart standalone inverters — 22 models (pp. 7–8, VAT Exempt)

DC-to-AC inverters only (no charger, no MPPT). Spelling "PHEONIX" is as printed in the PDF.

| SKU | Product (as in PDF) | Retail KES | Reseller KES | VAT | p. |
| --- | --- | --- | --- | --- | --- |
| 10-VIC-0100 | VICTRON PHOENIX 250VA 12V INVERTER VE DIRECT | Ksh10,920.00 | Ksh9,282.00 | VAT Exempt | 7 |
| 10-VIC-0101 | VICTRON PHOENIX 250VA 24V INVERTER VE DIRECT | Ksh12,220.00 | Ksh10,387.00 | VAT Exempt | 7 |
| 10-VIC-0102 | VICTRON PHOENIX 250VA 48V INVERTER VE DIRECT | Ksh13,520.00 | Ksh11,492.00 | VAT Exempt | 7 |
| 10-VIC-0103 | VICTRON PHOENIX 375VA 12V INVERTER VE DIRECT | Ksh14,300.00 | Ksh12,155.00 | VAT Exempt | 7 |
| 10-VIC-0104 | VICTRON PHOENIX 375VA 24V INVERTER VE DIRECT | Ksh15,860.00 | Ksh13,481.00 | VAT Exempt | 7 |
| 10-VIC-0105 | VICTRON PHOENIX 375VA 48V INVERTER VE DIRECT | Ksh15,860.00 | Ksh13,481.00 | VAT Exempt | 7 |
| 10-VIC-0106 | VICTRON PHOENIX 500VA 12V INVERTER VE DIRECT | Ksh17,680.00 | Ksh15,028.00 | VAT Exempt | 7 |
| 10-VIC-0107 | VICTRON PHOENIX 500VA 24V INVERTER VE DIRECT | Ksh19,760.00 | Ksh16,796.00 | VAT Exempt | 7 |
| 10-VIC-0108 | VICTRON PHOENIX 500VA 48V INVERTER VE DIRECT | Ksh21,970.00 | Ksh18,674.50 | VAT Exempt | 7 |
| 10-VIC-0109 | VICTRON PHOENIX 800VA 12V INVERTER VE DIRECT | Ksh28,860.00 | Ksh24,531.00 | VAT Exempt | 7 |
| 10-VIC-0110 | VICTRON PHOENIX 800VA 24V INVERTER VE DIRECT | Ksh35,620.00 | Ksh30,277.00 | VAT Exempt | 7 |
| 10-VIC-0111 | VICTRON PHOENIX 800VA 48V INVERTER VE DIRECT | Ksh32,110.00 | Ksh27,293.50 | VAT Exempt | 7 |
| 10-VIC-0112 | VICTRON PHOENIX 1.2kVA 12V INVERTER VE DIRECT | Ksh33,930.00 | Ksh28,840.50 | VAT Exempt | 7 |
| 10-VIC-0113 | VICTRON PHOENIX 1.2kVA 24V INVERTER VE DIRECT | Ksh40,300.00 | Ksh34,255.00 | VAT Exempt | 7 |
| 10-VIC-0114 | VICTRON PHOENIX 1.2kVA 48V INVERTER VE DIRECT | Ksh47,060.00 | Ksh40,001.00 | VAT Exempt | 7 |
| 10-VIC-0117 | VICTRON SMART 1.6kVA 12V INVERTER | Ksh75,790.00 | Ksh64,421.50 | VAT Exempt | 7 |
| 10-VIC-0118 | VICTRON SMART 1.6kVA 24V INVERTER | Ksh75,790.00 | Ksh64,421.50 | VAT Exempt | 7 |
| 10-VIC-0119 | VICTRON PHOENIX C 2kVA 12V INVERTER | Ksh89,050.00 | Ksh75,692.50 | VAT Exempt | 7 |
| 10-VIC-0120 | VICTRON SMART 2kVA 12V INVERTER | Ksh111,410.00 | Ksh94,698.50 | VAT Exempt | 7 |
| 10-VIC-0121 | VICTRON SMART 2kVA 24V INVERTER | Ksh90,350.00 | Ksh76,797.50 | VAT Exempt | 8 |
| 10-VIC-0124 | VICTRON SMART 3kVA 12V INVERTER | Ksh142,090.00 | Ksh120,776.50 | VAT Exempt | 8 |
| 10-VIC-0125 | VICTRON SMART 3kVA 24V INVERTER | Ksh121,420.00 | Ksh103,207.00 | VAT Exempt | 8 |

## 4. Batteries — 42 models

All batteries in this file are **VAT Exempt**. kWh is taken from the product name; where the name gives only Ah and volts, kWh is not stated in the name and is not calculated here. ATESS "kits" are complete battery systems under the section heading "LiFePO4 BATTERY KITS - COMPLETE" (pp. 17–18); the individual modules that make them up are listed separately in §4.4.

### 4.1 Freedom Won LiFePO4 — 11 models (p. 23)

| SKU | Product (as in PDF) | Retail KES | Reseller KES | VAT | p. |
| --- | --- | --- | --- | --- | --- |
| 10-FRE-0100 | FREEDOM WON AUXILLARY FW12-100 - 1.28kWh 100AH 12.8V LiFePO4 BATTERY | Ksh50,960.00 | Ksh43,316.00 | VAT Exempt | 23 |
| 10-FRE-0102 | FREEDOM WON AUXILLARY FW12-7.5 - 96Wh 7.5AH 12.8V LiFePO4 BATTERY | Ksh6,500.00 | Ksh5,525.00 | VAT Exempt | 23 |
| 10-FRE-0103 | FREEDOM WON ETOWER E5000 (INCLUDING ACCESSORIES) - 5kWh 52V LiFePO4 BATTERY | Ksh179,270.00 | Ksh152,379.50 | VAT Exempt | 23 |
| 10-FRE-0104 | FREEDOM WON LiTE MARINE 5/4 - 5kWh 26V LiFePO4 BATTERY | Ksh309,270.00 | Ksh262,879.50 | VAT Exempt | 23 |
| 10-FRE-0105 | FREEDOM WON LiTE MARINE 5/4 - 5kWh 52V LiFePO4 BATTERY | Ksh309,270.00 | Ksh262,879.50 | VAT Exempt | 23 |
| 10-FRE-0106 | FREEDOM WON LiTE MARINE 10/8 - 10kWh 26V LiFePO4 BATTERY | Ksh466,180.00 | Ksh396,253.00 | VAT Exempt | 23 |
| 10-FRE-0109 | FREEDOM WON LiTE HOME 10/8 - 10kWh 52V LiFePO4 BATTERY | Ksh453,570.00 | Ksh385,534.50 | VAT Exempt | 23 |
| 10-FRE-0110 | FREEDOM WON LiTE HOME 15/12 - 15kWh 52V LiFePO4 BATTERY | Ksh637,520.00 | Ksh541,892.00 | VAT Exempt | 23 |
| 10-FRE-0111 | FREEDOM WON LiTE HOME 20/16 - 20kWh 52V LiFePO4 BATTERY | Ksh810,160.00 | Ksh688,636.00 | VAT Exempt | 23 |
| 10-FRE-0112 | FREEDOM WON LiTE HOME 30/24 - 30kWh 52V LiFePO4 BATTERY | Ksh1,059,240.00 | Ksh900,354.00 | VAT Exempt | 23 |
| 10-FRE-0114 | FREEDOM WON LiTE BUSINESS 60/48 - 60kWh 52V LiFePO4 BATTERY | Ksh2,095,860.00 | Ksh1,781,481.00 | VAT Exempt | 23 |

### 4.2 ATESS Enerstack100 complete kits — 7 models, 30–61 kWh HV (p. 17)

| SKU | Product (as in PDF) | Retail KES | Reseller KES | VAT | p. |
| --- | --- | --- | --- | --- | --- |
| 10-ATT-03000 | ATESS ENERSTACK100 BS30N - 30kWh HV LiFePO4 BATTERY | Ksh830,180.00 | Ksh705,653.00 | VAT Exempt | 17 |
| 10-ATT-03001 | ATESS ENERSTACK100 BS35N - 35kWh HV LiFePO4 BATTERY | Ksh963,170.00 | Ksh818,694.50 | VAT Exempt | 17 |
| 10-ATT-03002 | ATESS ENERSTACK100 BS40N - 40kWh HV LiFePO4 BATTERY | Ksh1,096,160.00 | Ksh931,736.00 | VAT Exempt | 17 |
| 10-ATT-03003 | ATESS ENERSTACK100 BS46N - 46kWh HV LiFePO4 BATTERY | Ksh1,293,630.00 | Ksh1,099,585.50 | VAT Exempt | 17 |
| 10-ATT-03004 | ATESS ENERSTACK100 BS51N - 51kWh HV LiFePO4 BATTERY | Ksh1,426,620.00 | Ksh1,212,627.00 | VAT Exempt | 17 |
| 10-ATT-03005 | ATESS ENERSTACK100 BS56N - 56kWh HV LiFePO4 BATTERY | Ksh1,559,610.00 | Ksh1,325,668.50 | VAT Exempt | 17 |
| 10-ATT-03006 | ATESS ENERSTACK100 BS61N - 61kWh HV LiFePO4 BATTERY | Ksh1,692,600.00 | Ksh1,438,710.00 | VAT Exempt | 17 |

### 4.3 ATESS Enerstack314 complete kits — 10 models, 96–241 kWh HV (pp. 17–18)

| SKU | Product (as in PDF) | Retail KES | Reseller KES | VAT | p. |
| --- | --- | --- | --- | --- | --- |
| 10-ATT-04000 | ATESS ENERSTACK314 BS96R - 96kWh HV LiFePO4 BATTERY | Ksh2,091,440.00 | Ksh1,777,724.00 | VAT Exempt | 17 |
| 10-ATT-04001 | ATESS ENERSTACK314 BS112R - 112kWh HV LiFePO4 BATTERY | Ksh2,434,640.00 | Ksh2,069,444.00 | VAT Exempt | 17 |
| 10-ATT-04002 | ATESS ENERSTACK314 B128R - 128kWh HV LiFePO4 BATTERY | Ksh2,777,840.00 | Ksh2,361,164.00 | VAT Exempt | 17 |
| 10-ATT-04003 | ATESS ENERSTACK314 BS144R - 144kWh HV LiFePO4 BATTERY | Ksh3,217,630.00 | Ksh2,734,985.50 | VAT Exempt | 17 |
| 10-ATT-04004 | ATESS ENERSTACK314 BS160R - 160kWh HV LiFePO4 BATTERY | Ksh3,560,830.00 | Ksh3,026,705.50 | VAT Exempt | 17 |
| 10-ATT-04005 | ATESS ENERSTACK314 BS176R - 176kWh HV LiFePO4 BATTERY | Ksh3,904,030.00 | Ksh3,318,425.50 | VAT Exempt | 17 |
| 10-ATT-04006 | ATESS ENERSTACK314 BS192R - 192kWh HV LiFePO4 BATTERY | Ksh4,247,230.00 | Ksh3,610,145.50 | VAT Exempt | 18 |
| 10-ATT-04007 | ATESS ENERSTACK314 BS208R - 208kWh HV LiFePO4 BATTERY | Ksh4,590,430.00 | Ksh3,901,865.50 | VAT Exempt | 18 |
| 10-ATT-04008 | ATESS ENERSTACK314 BS225R - 225kWh HV LiFePO4 BATTERY | Ksh4,933,630.00 | Ksh4,193,585.50 | VAT Exempt | 18 |
| 10-ATT-04009 | ATESS ENERSTACK314 BS241R - 241kWh HV LiFePO4 BATTERY | Ksh5,276,830.00 | Ksh4,485,305.50 | VAT Exempt | 18 |

### 4.4 ATESS BR complete kits — 8 models, 128–241 kWh HV (p. 18)

| SKU | Product (as in PDF) | Retail KES | Reseller KES | VAT | p. |
| --- | --- | --- | --- | --- | --- |
| 10-ATT-05000 | ATESS BR128R - 128kWh HV LiFePO4 BATTERY | Ksh3,082,820.00 | Ksh2,620,397.00 | VAT Exempt | 18 |
| 10-ATT-05001 | ATESS BR144R - 144kWh HV LiFePO4 BATTERY | Ksh3,441,360.00 | Ksh2,925,156.00 | VAT Exempt | 18 |
| 10-ATT-05002 | ATESS BR160R - 160kWh HV LiFePO4 BATTERY | Ksh3,799,900.00 | Ksh3,229,915.00 | VAT Exempt | 18 |
| 10-ATT-05003 | ATESS BR176R - 176kWh HV LiFePO4 BATTERY | Ksh4,158,440.00 | Ksh3,534,674.00 | VAT Exempt | 18 |
| 10-ATT-05004 | ATESS BR192R - 192kWh HV LiFePO4 BATTERY | Ksh4,516,980.00 | Ksh3,839,433.00 | VAT Exempt | 18 |
| 10-ATT-05005 | ATESS BR208R - 208kWh HV LiFePO4 BATTERY | Ksh4,875,520.00 | Ksh4,144,192.00 | VAT Exempt | 18 |
| 10-ATT-05006 | ATESS BR225R - 225kWh HV LiFePO4 BATTERY | Ksh5,234,060.00 | Ksh4,448,951.00 | VAT Exempt | 18 |
| 10-ATT-05007 | ATESS BR241R - 241kWh HV LiFePO4 BATTERY | Ksh5,592,600.00 | Ksh4,753,710.00 | VAT Exempt | 18 |

### 4.5 ATESS battery modules (packs) — 4 models (p. 19)

| SKU | Product (as in PDF) | Retail KES | Reseller KES | VAT | p. |
| --- | --- | --- | --- | --- | --- |
| 10-ATT-0400 | ATESS Enerstack100 HV BATTERY MODULE - 5.12kWh 100Ah LiFePO4 BATTERY | Ksh132,990.00 | Ksh113,041.50 | VAT Exempt | 19 |
| 10-ATT-0401 | ATESS Enerstack314 HV BATTERY MODULE - 16.076kWh 314Ah LiFePO4 BATTERY | Ksh343,200.00 | Ksh291,720.00 | VAT Exempt | 19 |
| 10-ATT-0402 | ATESS BR-314 HV BATTERY MODULE A - 16.076kWh LiFePO4 BATTERY | Ksh337,090.00 | Ksh286,526.50 | VAT Exempt | 19 |
| 10-ATT-0403 | ATESS BR-314 HV BATTERY MODULE B - 16.076kWh LiFePO4 BATTERY | Ksh337,090.00 | Ksh286,526.50 | VAT Exempt | 19 |

### 4.6 Eternity deep-cycle gel — 2 models (p. 25)

| SKU | Product (as in PDF) | Retail KES | Reseller KES | VAT | p. |
| --- | --- | --- | --- | --- | --- |
| 10-ETE-0102 | ETERNITY S06-12-220 12V/212AH GEL SOLAR BATTERY | Ksh48,360.00 | Ksh41,106.00 | VAT Exempt | 25 |
| 10-ETE-0103 | ETERNITY S06-12-100 12V/100AH GEL SOLAR BATTERY | Ksh34,450.00 | Ksh29,282.50 | VAT Exempt | 25 |

Note: the app's battery unit is 5.12 kWh. The closest GX equivalents by unit size are the ATESS Enerstack100 HV module at 5.12 kWh / 100 Ah (10-ATT-0400, retail Ksh132,990.00, reseller Ksh113,041.50, p. 19) and the Freedom Won eTower E5000 at 5 kWh (10-FRE-0103, retail Ksh179,270.00, reseller Ksh152,379.50, p. 23).

## 5. Charge controllers — 35 models (all VAT Exempt)

### Victron Bluesolar Pwm Charge Controllers — 3 models (p. 43)

| SKU | Product (as in PDF) | Retail KES | Reseller KES | VAT | p. |
| --- | --- | --- | --- | --- | --- |
| 10-VIC-0500 | VICTRON BLUESOLAR PWM LIGHT - 12/24v 10A CHARGE CONTROLLER | Ksh2,860.00 | Ksh2,431.00 | VAT Exempt | 43 |
| 10-VIC-0501 | VICTRON BLUESOLAR PWM LIGHT - 12/24v 20A CHARGE CONTROLLER | Ksh3,900.00 | Ksh3,315.00 | VAT Exempt | 43 |
| 10-VIC-0502 | VICTRON BLUESOLAR PWM LIGHT - 12/24V-30A CHARGE CONTROLLER | Ksh5,460.00 | Ksh4,641.00 | VAT Exempt | 43 |

### Victron Bluesolar Mppt Charge Controllers — 12 models (p. 43)

| SKU | Product (as in PDF) | Retail KES | Reseller KES | VAT | p. |
| --- | --- | --- | --- | --- | --- |
| 10-VIC-0601 | VICTRON BLUESOLAR MPPT 75/15 CHARGE CONTROLLER | Ksh6,110.00 | Ksh5,193.50 | VAT Exempt | 43 |
| 10-VIC-0602 | VICTRON BLUESOLAR MPPT 100/15 CHARGE CONTROLLER | Ksh7,800.00 | Ksh6,630.00 | VAT Exempt | 43 |
| 10-VIC-0603 | VICTRON BLUESOLAR MPPT 100/30 CHARGE CONTROLLER | Ksh14,170.00 | Ksh12,044.50 | VAT Exempt | 43 |
| 10-VIC-0604 | VICTRON BLUESOLAR MPPT 100/50 CHARGE CONTROLLER | Ksh21,190.00 | Ksh18,011.50 | VAT Exempt | 43 |
| 10-VIC-0605 | VICTRON BLUESOLAR MPPT 150/35 CHARGE CONTROLLER | Ksh21,190.00 | Ksh18,011.50 | VAT Exempt | 43 |
| 10-VIC-0606 | VICTRON BLUESOLAR MPPT 150/45 CHARGE CONTROLLER | Ksh25,480.00 | Ksh21,658.00 | VAT Exempt | 43 |
| 10-VIC-0608 | VICTRON BLUESOLAR MPPT 150/60 Tr CHARGE CONTROLLER | Ksh40,430.00 | Ksh34,365.50 | VAT Exempt | 43 |
| 10-VIC-0609 | VICTRON BLUESOLAR MPPT 150/70 Tr CHARGE CONTROLLER | Ksh44,460.00 | Ksh37,791.00 | VAT Exempt | 43 |
| 10-VIC-0616 | VICTRON BLUESOLAR MPPT 150/85 Tr CHARGE CONTROLLER | Ksh63,830.00 | Ksh54,255.50 | VAT Exempt | 43 |
| 10-VIC-0610 | VICTRON BLUESOLAR MPPT 150/100 VE.CAN CHARGE CONTROLLER | Ksh63,050.00 | Ksh53,592.50 | VAT Exempt | 43 |
| 10-VIC-0611 | VICTRON BLUESOLAR MPPT 250/70 VE.CAN CHARGE CONTROLLER | Ksh70,070.00 | Ksh59,559.50 | VAT Exempt | 44 |
| 10-VIC-0613 | VICTRON BLUESOLAR MPPT 250/100 Tr CHARGE CONTROLLER | Ksh77,220.00 | Ksh65,637.00 | VAT Exempt | 44 |

### Victron Smartsolar Mppt Charge Controllers — 17 models (p. 44)

| SKU | Product (as in PDF) | Retail KES | Reseller KES | VAT | p. |
| --- | --- | --- | --- | --- | --- |
| 10-VIC-0700 | VICTRON SMARTSOLAR MPPT 75/15 CHARGE CONTROLLER | Ksh8,060.00 | Ksh6,851.00 | VAT Exempt | 44 |
| 10-VIC-0701 | VICTRON SMARTSOLAR MPPT 100/15 Tr CHARGE CONTROLLER | Ksh11,050.00 | Ksh9,392.50 | VAT Exempt | 44 |
| 10-VIC-0702 | VICTRON SMARTSOLAR MPPT 100/20 Tr CHARGE CONTROLLER | Ksh11,310.00 | Ksh9,613.50 | VAT Exempt | 44 |
| 10-VIC-0703 | VICTRON SMARTSOLAR MPPT 100/30 Tr CHARGE CONTROLLER | Ksh16,250.00 | Ksh13,812.50 | VAT Exempt | 44 |
| 10-VIC-0704 | VICTRON SMARTSOLAR MPPT 100/50 Tr CHARGE CONTROLLER | Ksh23,400.00 | Ksh19,890.00 | VAT Exempt | 44 |
| 10-VIC-0705 | VICTRON SMARTSOLAR MPPT 150/35 Tr CHARGE CONTROLLER | Ksh23,400.00 | Ksh19,890.00 | VAT Exempt | 44 |
| 10-VIC-0706 | VICTRON SMARTSOLAR MPPT 150/45 CHARGE CONTROLLER | Ksh27,690.00 | Ksh23,536.50 | VAT Exempt | 44 |
| 10-VIC-0707 | VICTRON SMARTSOLAR MPPT 150/60 Tr CHARGE CONTROLLER | Ksh44,460.00 | Ksh37,791.00 | VAT Exempt | 44 |
| 10-VIC-0708 | VICTRON SMARTSOLAR MPPT 150/70 Tr/VE.CAN CHARGE CONTROLLER | Ksh48,490.00 | Ksh41,216.50 | VAT Exempt | 44 |
| 10-VIC-0709 | VICTRON SMARTSOLAR MPPT 150/85 Tr/VE.CAN CHARGE CONTROLLER | Ksh57,460.00 | Ksh48,841.00 | VAT Exempt | 44 |
| 10-VIC-0711 | VICTRON SMARTSOLAR MPPT 150/100 Tr/VE.CAN CHARGE CONTROLLER | Ksh65,390.00 | Ksh55,581.50 | VAT Exempt | 44 |
| 10-VIC-0712 | VICTRON SMARTSOLAR MPPT 250/60 Tr/VE.CAN CHARGE CONTROLLER | Ksh52,520.00 | Ksh44,642.00 | VAT Exempt | 45 |
| 10-VIC-0713 | VICTRON SMARTSOLAR MPPT 250/70 Tr/VE.CAN CHARGE CONTROLLER | Ksh60,580.00 | Ksh51,493.00 | VAT Exempt | 45 |
| 10-VIC-0714 | VICTRON SMARTSOLAR MPPT 250/85 Tr/VE.CAN CHARGE CONTROLLER | Ksh69,550.00 | Ksh59,117.50 | VAT Exempt | 45 |
| 10-VIC-0716 | VICTRON SMARTSOLAR MPPT 250/100 Tr/VE.CAN CHARGE CONTROLLER | Ksh78,780.00 | Ksh66,963.00 | VAT Exempt | 45 |
| 10-VIC-0717 | VICTRON SMARTSOLAR MPPT RS 450/100 Tr CHARGE CONTROLLER | Ksh155,870.00 | Ksh132,489.50 | VAT Exempt | 45 |
| 10-VIC-0718 | VICTRON SMARTSOLAR MPPT RS 450/200 Tr CHARGE CONTROLLER | Ksh272,870.00 | Ksh231,939.50 | VAT Exempt | 45 |

### Atess Charge Controllers — 3 models (p. 34)

| SKU | Product (as in PDF) | Retail KES | Reseller KES | VAT | p. |
| --- | --- | --- | --- | --- | --- |
| 10-ATT-0600 | ATESS PBD250 (250kw/575A) CHARGE CONTROLLER | Ksh1,911,650.00 | Ksh1,624,902.50 | VAT Exempt | 34 |
| 10-ATT-0601 | ATESS SMC200 (200kw) CHARGE CONTROLLER | Ksh629,720.00 | Ksh535,262.00 | VAT Exempt | 34 |
| 10-ATT-0602 | ATESS SMC200HV (200kw) CHARGE CONTROLLER | Ksh764,660.00 | Ksh649,961.00 | VAT Exempt | 34 |

## 6. Mounting — WOCHN aluminium, 50 items (all VAT Inclusive)

### 6.1 Mounting rates, per watt-peak — 6 rates (p. 2)

These are the rates to use in a BoQ when the mounting is priced per Wp: multiply the rate by the installed array watts. Pitched roof KES 12.06/Wp retail (KES 10.25 reseller) for 1–99 kWp, KES 10.56/Wp retail (KES 8.97 reseller) for 100+ kWp; flat/tilted roof KES 15.08/Wp retail (KES 12.82 reseller) for 1–99 kWp, KES 13.57/Wp retail (KES 11.54 reseller) for 100+ kWp; ground mount KES 28.65/Wp retail (KES 24.35 reseller) for 1–99 kWp, KES 27.14/Wp retail (KES 23.07 reseller) for 100+ kWp.

| SKU | Product (as in PDF) | Retail KES | Reseller KES | VAT | p. |
| --- | --- | --- | --- | --- | --- |
| 10-WOC-0100 | WOCHN PITCHED ROOF MOUNTS - PER WATT PEAK (1-99 kWp) | Ksh12.06 | Ksh10.25 | VAT Inclusive | 2 |
| 10-WOC-0101 | WOCHN PITCHED ROOF MOUNTS - PER WATT PEAK (100+ kWp) | Ksh10.56 | Ksh8.97 | VAT Inclusive | 2 |
| 10-WOC-0102 | WOCHN FLAT/TILTED ROOF MOUNTS - PER WATT PEAK (1-99 kWp) | Ksh15.08 | Ksh12.82 | VAT Inclusive | 2 |
| 10-WOC-0103 | WOCHN FLAT/TILTED ROOF MOUNTS - PER WATT PEAK (100+ kWp) | Ksh13.57 | Ksh11.54 | VAT Inclusive | 2 |
| 10-WOC-0104 | WOCHN GROUND MOUNTS - PER WATT PEAK (1-99 kWp) | Ksh28.65 | Ksh24.35 | VAT Inclusive | 2 |
| 10-WOC-0105 | WOCHN GROUND MOUNTS - PER WATT PEAK (100+ kWp) | Ksh27.14 | Ksh23.07 | VAT Inclusive | 2 |

### 6.2 Mounting parts and accessories — 44 items (pp. 2–5)

Individual rails, legs, clamps, feet, bolts and beams, for a BoQ priced by parts rather than per Wp. (The app's SMPI BoQ used a per-Wp mounting rate; these parts are the alternative.)

#### ALUMINIUM PV MOUNTS - PITCHED ROOF ITEMS & MOUNTING ACCESSORIES — 4 items

| SKU | Product (as in PDF) | Retail KES | Reseller KES | VAT | p. |
| --- | --- | --- | --- | --- | --- |
| 10-WOC-0200 | WOCHN - ALUMINIUM 80mm L FEET (WQ-AH-01-80) | Ksh208.10 | Ksh176.89 | VAT Inclusive | 2 |
| 10-WOC-0201 | WOCHN - ALUMINIUM 105mm L FEET (WQ-AH-01-105) | Ksh408.67 | Ksh347.37 | VAT Inclusive | 2 |
| 10-WOC-0202 | WOCHN - ALUMINIUM 125mm L FEET (WOCHN-WQ-AH-01-125) | Ksh336.28 | Ksh285.84 | VAT Inclusive | 2 |
| 10-WOC-0203 | WOCHN - ALUMINIUM NUT KITS 1, 1# RAIL (WQ-AR-RNK1) | Ksh60.32 | Ksh51.27 | VAT Inclusive | 2 |

#### ALUMINIUM PV MOUNTS - FLAT/TILTED ROOF ITEMS & MOUNTING ACCESSORIES — 2 items

| SKU | Product (as in PDF) | Retail KES | Reseller KES | VAT | p. |
| --- | --- | --- | --- | --- | --- |
| 10-WOC-0300 | WOCHN TILT MOUNT FRONT LEG (WQ-AD2-F) | Ksh607.72 | Ksh516.57 | VAT Inclusive | 3 |
| 10-WOC-0301 | WOCHN TILT MOUNT BACK LEG 10-15 DEGREE ADJUSTABLE (WQ-AD2-1015) | Ksh1,135.52 | Ksh965.20 | VAT Inclusive | 3 |

#### ALUMINIUM PV MOUNTS - GROUND MOUNT ITEMS & MOUNTING ACCESSORIES — 32 items

| SKU | Product (as in PDF) | Retail KES | Reseller KES | VAT | p. |
| --- | --- | --- | --- | --- | --- |
| 10-WOC-0400 | WOCHN - ALUMINIUM TUBE FOR W SUPPORT LEG 2017mm | Ksh5,015.61 | Ksh4,263.27 | VAT Inclusive | 3 |
| 10-WOC-0401 | WOCHN - ALUMINIUM TUBE FOR W SUPPORT LEG 2541mm | Ksh5,015.61 | Ksh4,263.27 | VAT Inclusive | 3 |
| 10-WOC-0402 | WOCHN - ALUMINIUM TUBE FOR W SUPPORT LEG 1803mm | Ksh5,015.61 | Ksh4,263.27 | VAT Inclusive | 3 |
| 10-WOC-0403 | WOCHN - ALUMINIUM TUBE FOR W SUPPORT LEG 2448mm | Ksh5,015.61 | Ksh4,263.27 | VAT Inclusive | 3 |
| 10-WOC-0404 | WOCHN - ALUMINIUM TUBE FOR W SUPPORT LEG 3041mm | Ksh3,350.78 | Ksh2,848.16 | VAT Inclusive | 3 |
| 10-WOC-0405 | WOCHN - ALUMINIUM TUBE FOR W SUPPORT LEG 2976mm | Ksh3,279.90 | Ksh2,787.91 | VAT Inclusive | 3 |
| 10-WOC-0406 | WOCHN - ALUMINIUM TUBE FOR W SUPPORT LEG 2962mm | Ksh2,537.96 | Ksh2,157.27 | VAT Inclusive | 3 |
| 10-WOC-0407 | WOCHN - ALUMINIUM TUBE FOR W SUPPORT LEG 2303mm | Ksh3,264.82 | Ksh2,775.10 | VAT Inclusive | 3 |
| 10-WOC-0408 | WOCHN - ALUMINIUM BEAM FOR W SUPPORT LEG | Ksh23,104.07 | Ksh19,638.46 | VAT Inclusive | 3 |
| 10-WOC-0410 | WOCHN - ALUMINIUM STRENGTH KITS 45 - 3840mm (WQ-45JL) | Ksh3,082.35 | Ksh2,620.00 | VAT Inclusive | 3 |
| 10-WOC-0411 | WOCHN - ALUMINIUM STRENGTH KITS 45 - 4280mm (WQ-45JL) | Ksh3,368.87 | Ksh2,863.54 | VAT Inclusive | 3 |
| 10-WOC-0412 | WOCHN - ALUMINIUM STRENGTH KITS 35 - 3971mm (WQ-45JL) | Ksh3,260.30 | Ksh2,771.25 | VAT Inclusive | 4 |
| 10-WOC-0413 | WOCHN - ALUMINIUM G-RAIL 3# - 4500mm (WQ-GR-03) | Ksh3,724.76 | Ksh3,166.05 | VAT Inclusive | 4 |
| 10-WOC-0414 | WOCHN - ALUMINIUM G-RAIL 3# - 3700mm (WQ-GR-03) | Ksh6,979.02 | Ksh5,932.17 | VAT Inclusive | 4 |
| 10-WOC-0415 | WOCHN - ALUMINIUM G-RAIL 3# RAIL JOINER (WQ-GR3-RSK) | Ksh399.62 | Ksh339.68 | VAT Inclusive | 4 |
| 10-WOC-0416 | WOCHN - ALUMINIUM G-RAIL 3# FIX KIT (WQ-G3-RFK) | Ksh79.92 | Ksh67.94 | VAT Inclusive | 4 |
| 10-WOC-0417 | WOCHN - ALUMINIUM G-RAIL 3# MID CLAMP 35mm WITH EARTHING CLIP | Ksh122.15 | Ksh103.83 | VAT Inclusive | 4 |
| 10-WOC-0418 | WOCHN - ALUMINIUM G-RAIL 3# END CLAMP KIT 35mm (WQ-GRE-3#-35) | Ksh102.54 | Ksh87.16 | VAT Inclusive | 4 |
| 10-WOC-0419 | WOCHN - ALUMINIUM G-RAIL 9# - 4500mm (WQ-GR-9R) | Ksh6,802.59 | Ksh5,782.20 | VAT Inclusive | 4 |
| 10-WOC-0420 | WOCHN - ALUMINIUM G-RAIL 9# - 3700mm (WQ-GR-9R) | Ksh5,754.53 | Ksh4,891.35 | VAT Inclusive | 4 |
| 10-WOC-0421 | WOCHN - ALUMINIUM G-RAIL 9# RAIL JOINER (WQ-GR9-RSK) | Ksh422.24 | Ksh358.90 | VAT Inclusive | 4 |
| 10-WOC-0422 | WOCHN - ALUMINIUM G-RAIL 9# FIX KIT (WQ-G-RFK) | Ksh79.92 | Ksh67.94 | VAT Inclusive | 4 |
| 10-WOC-0423 | WOCHN - ALUMINIUM G-RAIL 9# END CLAMP KIT 35mm | Ksh102.54 | Ksh87.16 | VAT Inclusive | 4 |
| 10-WOC-0424 | WOCHN - ALUMINIUM EXPAND BOLT M12*150 (WQ-EB-M12*150) | Ksh205.09 | Ksh174.32 | VAT Inclusive | 4 |
| 10-WOC-0425 | WOCHN - ALUMINIUM BEAM FOR W SUPPORT LEG (15 DEGREE, 2.5M HEIGHT) | Ksh8,318.13 | Ksh7,070.41 | VAT Inclusive | 4 |
| 10-WOC-0426 | WOCHN - ALUMINIUM BASE FOR W SUPPORT LEG | Ksh716.30 | Ksh608.86 | VAT Inclusive | 4 |
| 10-WOC-0427 | WOCHN - SELF DRILLING SCREW 603*19 | Ksh12.06 | Ksh10.25 | VAT Inclusive | 5 |
| 10-WOC-0428 | WOCHN - M10*75 BOLT FOR TRANSFER KITS ON W SUPPORT LEG | Ksh102.54 | Ksh87.16 | VAT Inclusive | 5 |
| 10-WOC-0429 | WOCHN - ALUMINIUM BEAM FOR W SUPPORT LEG (15 DEGREE, 3M HEIGHT) | Ksh26,711.20 | Ksh22,704.52 | VAT Inclusive | 5 |
| 10-WOC-0430 | WOCHN - ALUMINIUM TUBE FOR W SUPPORT LEG 3550MM | Ksh3,913.26 | Ksh3,326.27 | VAT Inclusive | 5 |
| 10-WOC-0431 | WOCHN - ALUMINIUM TUBE FOR W SUPPORT LEG 3440MM | Ksh3,791.11 | Ksh3,222.45 | VAT Inclusive | 5 |
| 10-WOC-0432 | WOCHN - ALUMINIUM TUBE FOR W SUPPORT LEG 2810MM | Ksh3,097.43 | Ksh2,632.82 | VAT Inclusive | 5 |

#### ALUMINIUM PV MOUNTS - UNIVERSAL MOUNTING ACCESSORIES — 6 items

| SKU | Product (as in PDF) | Retail KES | Reseller KES | VAT | p. |
| --- | --- | --- | --- | --- | --- |
| 10-WOC-0500 | WOCHN - ALUMINIUM RAIL5# 4550mm (WQ-5R-4550) | Ksh4,204.30 | Ksh3,573.66 | VAT Inclusive | 5 |
| 10-WOC-0501 | WOCHN - ALUMINIUM RAIL5# 4200mm (WQ-5R-4200) | Ksh7,684.77 | Ksh6,532.05 | VAT Inclusive | 5 |
| 10-WOC-0502 | WOCHN - ALUMINIUM RAIL5# SPLICE KIT FOR 5# RAIL SYSTEM (WQ-SFR-5) | Ksh79.92 | Ksh67.94 | VAT Inclusive | 5 |
| 10-WOC-0503 | WOCHN - ALUMINIUM UNIVERSAL MID CLAMP 30-40mm WITH EARTHING CLIP (WQ-EIC-30-40) | Ksh105.56 | Ksh89.73 | VAT Inclusive | 5 |
| 10-WOC-0504 | WOCHN - ALUMINIUM UNIVERSAL END CLAMP 30-40mm (WQ-AEC-30-40) | Ksh102.54 | Ksh87.16 | VAT Inclusive | 5 |
| 10-WOC-0505 | WOCHN - ALUMINIUM GROUNDING LUG (WQ-GL-R2) | Ksh111.59 | Ksh94.85 | VAT Inclusive | 5 |

## 7. Protection, combiner boxes and cables — Suntree, 125 items (all VAT Inclusive)

Suntree is the GX protection brand in this file. All Suntree prices are VAT Inclusive. The tables below are grouped by the PDF's own sections.

### SUNTREE AC COMBINER BOXES & LV BOARDS (COMPLETE) — 5 items (pp. 76–76)

| SKU | Product (as in PDF) | Retail KES | Reseller KES | VAT | p. |
| --- | --- | --- | --- | --- | --- |
| 10-SUN-0700 | SUNTREE SHLX-AC4/1 4 WAY 1 OUTPUT AC COMBINER BOX 200A | Ksh79,019.20 | Ksh67,166.32 | VAT Inclusive | 76 |
| 10-SUN-0701 | SUNTREE SHLX-AC6/1 6 WAY 1 OUTPUT AC COMBINER BOX 400A | Ksh90,480.00 | Ksh76,908.00 | VAT Inclusive | 76 |
| 10-SUN-0702 | SUNTREE SHLX-AC8/1 8 WAY 1 OUTPUT AC COMBINER BOX 800A | Ksh211,421.60 | Ksh179,708.36 | VAT Inclusive | 76 |
| 10-SUN-0703 | SUNTREE LV BOARD - 250A INCOMER | Ksh168,594.40 | Ksh143,305.24 | VAT Inclusive | 76 |
| 10-SUN-0704 | SUNTREE LV BOARD - 160A INCOMER | Ksh168,594.40 | Ksh143,305.24 | VAT Inclusive | 76 |

### SUNTREE AC MCCB & RCBO — 20 items (pp. 73–74)

| SKU | Product (as in PDF) | Retail KES | Reseller KES | VAT | p. |
| --- | --- | --- | --- | --- | --- |
| 10-SUN-0500 | SUNTREE SM8E-100 AC MCCB 4P 32A CIRCUIT BREAKER | Ksh13,805.74 | Ksh11,734.88 | VAT Inclusive | 73 |
| 10-SUN-0501 | SUNTREE SM8E-100 AC MCCB 4P 63A CIRCUIT BREAKER | Ksh13,805.74 | Ksh11,734.88 | VAT Inclusive | 73 |
| 10-SUN-0502 | SUNTREE SM8E-100 AC MCCB 4P 100A CIRCUIT BREAKER | Ksh13,805.74 | Ksh11,734.88 | VAT Inclusive | 73 |
| 10-SUN-0503 | SUNTREE SM8E-125 AC MCCB 4P 32A CIRCUIT BREAKER | Ksh13,685.10 | Ksh11,632.33 | VAT Inclusive | 73 |
| 10-SUN-0504 | SUNTREE SM8E-125 AC MCCB 4P 63A CIRCUIT BREAKER | Ksh13,685.10 | Ksh11,632.33 | VAT Inclusive | 73 |
| 10-SUN-0505 | SUNTREE SM8E-125 AC MCCB 4P 100A CIRCUIT BREAKER | Ksh13,685.10 | Ksh11,632.33 | VAT Inclusive | 73 |
| 10-SUN-0506 | SUNTREE SM8E-250 AC MCCB 4P 160A CIRCUIT BREAKER | Ksh16,489.98 | Ksh14,016.48 | VAT Inclusive | 73 |
| 10-SUN-0507 | SUNTREE SM8E-250 AC MCCB 4P 250A CIRCUIT BREAKER | Ksh16,489.98 | Ksh14,016.48 | VAT Inclusive | 73 |
| 10-SUN-0513 | SUNTREE SM8E-400M AC MCCB 4P 320A CIRCUIT BREAKER | Ksh28,094.04 | Ksh23,879.93 | VAT Inclusive | 73 |
| 10-SUN-0514 | SUNTREE SM8E-400M AC MCCB 4P 400A CIRCUIT BREAKER | Ksh28,094.04 | Ksh23,879.93 | VAT Inclusive | 73 |
| 10-SUN-0515 | SUNTREE SM8E-630M AC MCCB 4P 630A CIRCUIT BREAKER | Ksh28,094.04 | Ksh23,879.93 | VAT Inclusive | 73 |
| 10-SUN-0508 | SUNTREE SCB8LE-63 CIRCUIT BREAKER (RCBO+OVD+SPD) 2P 40A 30mA | Ksh1,470.30 | Ksh1,249.76 | VAT Inclusive | 73 |
| 10-SUN-0509 | SUNTREE SCB8LE-63 CIRCUIT BREAKER (RCBO+OVD+SPD) 2P 63A 30mA | Ksh1,470.30 | Ksh1,249.76 | VAT Inclusive | 73 |
| 10-SUN-0510 | SUNTREE SCB8LE-63 CIRCUIT BREAKER (RCBO+OVD+SPD) 4P 63A 30mA | Ksh2,262.00 | Ksh1,922.70 | VAT Inclusive | 73 |
| 10-SUN-0511 | SUNTREE SCB8LE-63 CIRCUIT BREAKER (RCBO+OVD+SPD) 4P 100A 30mA | Ksh3,005.44 | Ksh2,554.63 | VAT Inclusive | 74 |
| 10-SUN-0512 | SUNTREE SCB8LE-63 CIRCUIT BREAKER (RCBO+OVD+SPD) 4P 125A 30mA | Ksh3,005.44 | Ksh2,554.63 | VAT Inclusive | 74 |
| 10-SUN-0516 | SUNTREE SCB8-63 AC MCB 4P 400V 16A CIRCUIT BREAKER | Ksh761.54 | Ksh647.31 | VAT Inclusive | 74 |
| 10-SUN-0517 | SUNTREE SCB8-63 AC MCB 4P 400V 32A CIRCUIT BREAKER | Ksh761.54 | Ksh647.31 | VAT Inclusive | 74 |
| 10-SUN-0518 | SUNTREE SCB8-63 AC MCB 4P 400V 40A CIRCUIT BREAKER | Ksh800.75 | Ksh680.64 | VAT Inclusive | 74 |
| 10-SUN-0519 | SUNTREE SCB8-63 AC MCB 4P 400V 63A CIRCUIT BREAKER | Ksh800.75 | Ksh680.64 | VAT Inclusive | 74 |

### SUNTREE ACCESSORIES — 19 items (pp. 77–79)

| SKU | Product (as in PDF) | Retail KES | Reseller KES | VAT | p. |
| --- | --- | --- | --- | --- | --- |
| 10-SUN-01000 | SUNTREE MC4 CONNECTOR PAIR 4mm (1M/1F) | Ksh122.15 | Ksh103.83 | VAT Inclusive | 77 |
| 10-SUN-01001 | SUNTREE MC6 CONNECTOR PAIR 6mm (1M/1F) | Ksh122.15 | Ksh103.83 | VAT Inclusive | 77 |
| 10-SUN-01002 | SUNTREE MC10 CONNECTOR PAIR 10mm (1M/1F) | Ksh208.10 | Ksh176.89 | VAT Inclusive | 78 |
| 10-SUN-01003 | SUNTREE MCY CONNECTOR PAIR | Ksh648.44 | Ksh551.17 | VAT Inclusive | 78 |
| 10-SUN-01004 | SUNTREE BATTERY SWITCH 275A | Ksh1,636.18 | Ksh1,390.75 | VAT Inclusive | 78 |
| 10-SUN-01005 | SUNTREE SISO-40 DC ISOLATOR 4P 1000V 32A | Ksh4,154.54 | Ksh3,531.36 | VAT Inclusive | 78 |
| 10-SUN-01006 | SUNTREE LW26 ROTARY SWITCH WITH ENCLOSURE 63A 2 POLE 1-0-2 | Ksh3,317.60 | Ksh2,819.96 | VAT Inclusive | 78 |
| 10-SUN-01007 | SUNTREE LW26 ROTARY SWITCH WITH ENCLOSURE 63A 4 POLE 1-0-2 | Ksh5,376.02 | Ksh4,569.62 | VAT Inclusive | 78 |
| 10-SUN-01008 | SUNTREE LW26 ROTARY SWITCH WITH ENCLOSURE 125A 4 POLE 1-0-2 | Ksh8,799.18 | Ksh7,479.30 | VAT Inclusive | 78 |
| 10-SUN-01009 | SUNTREE SGL8N DC 1000V 250A 2P LOAD ISOLATION SWITCH | Ksh13,436.28 | Ksh11,420.84 | VAT Inclusive | 78 |
| 10-SUN-01010 | SUNTREE SQ5 4P 100A AUTOMATIC CHANGE-OVER SWITCH WITH METAL BOX | Ksh29,406.00 | Ksh24,995.10 | VAT Inclusive | 78 |
| 10-SUN-01011 | SUNTREE SQ5 4P 160A AUTOMATIC CHANGE-OVER SWITCH WITH METAL BOX | Ksh40,414.40 | Ksh34,352.24 | VAT Inclusive | 78 |
| 10-SUN-01012 | SUNTREE SQ5 4P 250A AUTOMATIC CHANGE-OVER SWITCH WITH METAL BOX | Ksh46,446.40 | Ksh39,479.44 | VAT Inclusive | 78 |
| 10-SUN-01017 | SUNTREE SQ8P-100 4P 100A AUTOMATIC CHANGE-OVER SWITCH (ATS) WITH METAL BOX | Ksh22,016.80 | Ksh18,714.28 | VAT Inclusive | 78 |
| 10-SUN-01018 | SUNTREE SQ8P-250 4P 250A AUTOMATIC CHANGE-OVER SWITCH (ATS) WITH METAL BOX | Ksh36,644.40 | Ksh31,147.74 | VAT Inclusive | 78 |
| 10-SUN-01013 | SUNTREE PORTABLE POWER DB - STW008 (2X16A 1P IP67 IEC SOCKET WITH 3 HOLES) | Ksh15,984.80 | Ksh13,587.08 | VAT Inclusive | 78 |
| 10-SUN-01014 | SUNTREE PORTABLE POWER DB - STW005 (2X32A 3P IP44 IEC SOCKET WITH 5 HOLE + 3X16A 1P IP44 IEC SOCKET WITH 3 HOLE) | Ksh30,612.40 | Ksh26,020.54 | VAT Inclusive | 79 |
| 10-SUN-01015 | SUNTREE 3P 16A INDUSTRIAL PLUG | Ksh369.46 | Ksh314.04 | VAT Inclusive | 79 |
| 10-SUN-01016 | SUNTREE 5P 32A INDUSTRIAL PLUG | Ksh738.92 | Ksh628.08 | VAT Inclusive | 79 |

### SUNTREE DC CABLES — 17 items (pp. 70–71)

| SKU | Product (as in PDF) | Retail KES | Reseller KES | VAT | p. |
| --- | --- | --- | --- | --- | --- |
| 10-SUN-0200 | SUNTREE SOLAR/PV CABLE SINGLE CORE 6MM2 - RED | Ksh185.48 | Ksh157.66 | VAT Inclusive | 70 |
| 10-SUN-0201 | SUNTREE SOLAR/PV CABLE SINGLE CORE 6MM2 - BLACK | Ksh185.48 | Ksh157.66 | VAT Inclusive | 70 |
| 10-SUN-0202 | SUNTREE SOLAR/PV CABLE SINGLE CORE 10MM2 - RED | Ksh349.86 | Ksh297.38 | VAT Inclusive | 70 |
| 10-SUN-0203 | SUNTREE SOLAR/PV CABLE SINGLE CORE 10MM2 - BLACK | Ksh349.86 | Ksh297.38 | VAT Inclusive | 70 |
| 10-SUN-0204 | SUNTREE SOLAR/PV CABLE SINGLE CORE 16MM2 - RED | Ksh557.96 | Ksh474.27 | VAT Inclusive | 70 |
| 10-SUN-0205 | SUNTREE SOLAR/PV CABLE SINGLE CORE 16MM2 - BLACK | Ksh557.96 | Ksh474.27 | VAT Inclusive | 70 |
| 10-SUN-0206 | SUNTREE SOLAR/PV CABLE SINGLE CORE 25MM2 - RED | Ksh769.08 | Ksh653.72 | VAT Inclusive | 70 |
| 10-SUN-0207 | SUNTREE SOLAR/PV CABLE SINGLE CORE 25MM2 - BLACK | Ksh769.08 | Ksh653.72 | VAT Inclusive | 70 |
| 10-SUN-0208 | SUNTREE SOLAR/PV CABLE SINGLE CORE 35MM2 - RED | Ksh1,251.64 | Ksh1,063.89 | VAT Inclusive | 71 |
| 10-SUN-0209 | SUNTREE SOLAR/PV CABLE SINGLE CORE 35MM2 - BLACK | Ksh1,251.64 | Ksh1,063.89 | VAT Inclusive | 71 |
| 10-SUN-0210 | SUNTREE SOLAR/PV CABLE SINGLE CORE 50MM2 - RED | Ksh1,771.90 | Ksh1,506.12 | VAT Inclusive | 71 |
| 10-SUN-0211 | SUNTREE SOLAR/PV CABLE SINGLE CORE 50MM2 - BLACK | Ksh1,771.90 | Ksh1,506.12 | VAT Inclusive | 71 |
| 10-SUN-0212 | SUNTREE SOLAR/PV CABLE SINGLE CORE 70MM2 - RED | Ksh2,467.09 | Ksh2,097.02 | VAT Inclusive | 71 |
| 10-SUN-0213 | SUNTREE SOLAR/PV CABLE SINGLE CORE 70MM2 - BLACK | Ksh2,467.09 | Ksh2,097.02 | VAT Inclusive | 71 |
| 10-SUN-0214 | SUNTREE SOLAR/PV CABLE TWIN CORE 4MM2 - RED | Ksh268.42 | Ksh228.16 | VAT Inclusive | 71 |
| 10-SUN-0215 | SUNTREE SOLAR/PV CABLE TWIN CORE 6MM2 - BLACK | Ksh377.00 | Ksh320.45 | VAT Inclusive | 71 |
| 10-SUN-0216 | SUNTREE SOLAR/PV CABLE TWIN CORE 10MM2 - BLACK | Ksh610.74 | Ksh519.13 | VAT Inclusive | 71 |

### SUNTREE DC COMBINER BOXES (COMPLETE) — 15 items (pp. 74–75)

| SKU | Product (as in PDF) | Retail KES | Reseller KES | VAT | p. |
| --- | --- | --- | --- | --- | --- |
| 10-SUN-0600 | SUNTREE SHLX-PV1/1 DC 1 Way 1 OUTPUT DC COMBINER BOX (1000V 20A FUSE 32A ISOLATION SWITCH) | Ksh12,516.40 | Ksh10,638.94 | VAT Inclusive | 74 |
| 10-SUN-0601 | SUNTREE SHLX-PV2/1 DC 2 Way 1 OUTPUT DC COMBINER BOX (1000V 20A FUSE 63A ISOLATION SWITCH) | Ksh11,762.40 | Ksh9,998.04 | VAT Inclusive | 74 |
| 10-SUN-0619 | SUNTREE SHLX-PV4/2 DC 2 WAY 2 OUTPUTS DC COMBINER BOX (1000V 20A FUSE 63A Disconnect) | Ksh20,810.40 | Ksh17,688.84 | VAT Inclusive | 74 |
| 10-SUN-0620 | SUNTREE SHLX-PV3/3 DC 3 Way 3 OUTPUT DC COMBINER BOX (3 X 1000V 20A FUSE, 3 X 20A ISOLATION SWITCH) | Ksh35,739.60 | Ksh30,378.66 | VAT Inclusive | 74 |
| 10-SUN-0603 | SUNTREE SHLX-PV4/1 DC 4 WAY 1 OUTPUT DC COMBINER BOX (1000V 20A FUSE 63A Disconnect) | Ksh15,984.80 | Ksh13,587.08 | VAT Inclusive | 75 |
| 10-SUN-0605 | SUNTREE SHLX-PV4/2 DC 2 WAY 2 OUTPUTS DC COMBINER BOX (1000V 20A FUSE 63A Disconnect) | Ksh23,977.20 | Ksh20,380.62 | VAT Inclusive | 75 |
| 10-SUN-0607 | SUNTREE SHLX-PV6/1 DC 6 WAY 1 OUTPUT DC COMBINER BOX (1000V 20A FUSE 100A Disconnect) | Ksh36,644.40 | Ksh31,147.74 | VAT Inclusive | 75 |
| 10-SUN-0609 | SUNTREE SHLX-PV6/2 DC 3 WAY 2 OUTPUTS DC COMBINER BOX (1000V 20A FUSE 63A Disconnect) | Ksh36,644.40 | Ksh31,147.74 | VAT Inclusive | 75 |
| 10-SUN-0611 | SUNTREE SHLX-PV8/1 DC 8 WAY 1 OUTPUT DC COMBINER BOX (1000V 20A FUSE 160A Disconnect) | Ksh40,414.40 | Ksh34,352.24 | VAT Inclusive | 75 |
| 10-SUN-0612 | SUNTREE SHLX-PV8/2 DC 4 WAY 2 OUTPUTS DC COMBINER BOX (1000V 20A FUSE 80A Disconnect) | Ksh66,050.40 | Ksh56,142.84 | VAT Inclusive | 75 |
| 10-SUN-0613 | SUNTREE SHLX-PV16/1 DC 16 WAY 1 OUTPUT DC COMBINER BOX (1000V 20A FUSE 300A Disconnect) | Ksh64,844.00 | Ksh55,117.40 | VAT Inclusive | 75 |
| 10-SUN-0614 | SUNTREE 2 WAY DC COMBINER BOX 1000V 125A DC MCCB 250A DISCONNECT | Ksh80,678.00 | Ksh68,576.30 | VAT Inclusive | 75 |
| 10-SUN-0615 | SUNTREE 3 WAY DC COMBINER BOX 1000V 125A DC MCCB 400A DISCONNECT | Ksh88,067.20 | Ksh74,857.12 | VAT Inclusive | 75 |
| 10-SUN-0616 | SUNTREE 4 WAY DC COMBINER BOX 1000V 125A DC MCCB 630A DISCONNECT | Ksh105,107.60 | Ksh89,341.46 | VAT Inclusive | 75 |
| 10-SUN-0618 | SUNTREE 2 WAY DC COMBINER BOX 1000V 125A DC MCCB 250A DISCONNECT | Ksh59,867.60 | Ksh50,887.46 | VAT Inclusive | 75 |

### SUNTREE DC FUSES & FUSE HOLDERS — 9 items (pp. 70–70)

| SKU | Product (as in PDF) | Retail KES | Reseller KES | VAT | p. |
| --- | --- | --- | --- | --- | --- |
| 10-SUN-0100 | SUNTREE SRD-30 DC FUSE 1000V 16A | Ksh147.78 | Ksh125.62 | VAT Inclusive | 70 |
| 10-SUN-0101 | SUNTREE SRD-30 DC FUSE 1000V 20A | Ksh147.78 | Ksh125.62 | VAT Inclusive | 70 |
| 10-SUN-0102 | SUNTREE SRD-30 DC FUSE 1000V 30A | Ksh147.78 | Ksh125.62 | VAT Inclusive | 70 |
| 10-SUN-0103 | SUNTREE SRD-30 DC FUSE HOLDER | Ksh218.66 | Ksh185.86 | VAT Inclusive | 70 |
| 10-SUN-0104 | SUNTREE SNH1 DC FUSE 1000V 200A | Ksh2,563.60 | Ksh2,179.06 | VAT Inclusive | 70 |
| 10-SUN-0105 | SUNTREE SNH1 DC FUSE 1000V 250A | Ksh3,423.16 | Ksh2,909.69 | VAT Inclusive | 70 |
| 10-SUN-0106 | SUNTREE SNH3 DC FUSE 1000V 630A | Ksh7,540.00 | Ksh6,409.00 | VAT Inclusive | 70 |
| 10-SUN-0107 | SUNTREE HR17-250 3P DC FUSE HOLDER | Ksh4,033.90 | Ksh3,428.82 | VAT Inclusive | 70 |
| 10-SUN-0108 | SUNTREE HR17-630A 3P DC FUSE HOLDER | Ksh8,671.00 | Ksh7,370.35 | VAT Inclusive | 70 |

### SUNTREE DC MCB & MCCB — 11 items (pp. 71–72)

| SKU | Product (as in PDF) | Retail KES | Reseller KES | VAT | p. |
| --- | --- | --- | --- | --- | --- |
| 10-SUN-0300 | SUNTREE SL7N-63 DC MCB 2P 550V 63A | Ksh1,832.22 | Ksh1,557.39 | VAT Inclusive | 71 |
| 10-SUN-0301 | SUNTREE SL7N-63 DC MCB 4P 1000V 63A | Ksh2,812.42 | Ksh2,390.56 | VAT Inclusive | 71 |
| 10-SUN-0302 | SUNTREE SM8-250HPV DC MCCB 2P 1000V 100A CIRCUIT BREAKER | Ksh9,289.28 | Ksh7,895.89 | VAT Inclusive | 71 |
| 10-SUN-0303 | SUNTREE SM8-250HPV DC MCCB 2P 1000V 250A CIRCUIT BREAKER | Ksh9,289.28 | Ksh7,895.89 | VAT Inclusive | 71 |
| 10-SUN-0304 | SUNTREE SL7N-63 DC MCB 1P 250V 6A | Ksh830.91 | Ksh706.27 | VAT Inclusive | 71 |
| 10-SUN-0305 | SUNTREE SL7N-63 DC MCB 1P 250V 10A | Ksh830.91 | Ksh706.27 | VAT Inclusive | 71 |
| 10-SUN-0306 | SUNTREE SL7N-63 DC MCB 1P 250V 16A | Ksh830.91 | Ksh706.27 | VAT Inclusive | 71 |
| 10-SUN-0307 | SUNTREE SL7N-63 DC MCB 1P 250V 20A | Ksh830.91 | Ksh706.27 | VAT Inclusive | 72 |
| 10-SUN-0308 | SUNTREE SL7N-63 DC MCB 1P 250V 32A | Ksh830.91 | Ksh706.27 | VAT Inclusive | 72 |
| 10-SUN-0309 | SUNTREE SL7N-63 DC MCB 2P 550V 32A | Ksh1,832.22 | Ksh1,557.39 | VAT Inclusive | 72 |
| 10-SUN-0310 | SUNTREE SL7N-125D DC MCB 2P 600V 100A | Ksh2,933.06 | Ksh2,493.10 | VAT Inclusive | 72 |

### SUNTREE DC MCCB WITH ENCLOSURE — 9 items (pp. 72–72)

| SKU | Product (as in PDF) | Retail KES | Reseller KES | VAT | p. |
| --- | --- | --- | --- | --- | --- |
| 10-SUN-0400 | SUNTREE SHXC-125PV DC MCCB 500V 20A C/W IP65 ENCLOSURE | Ksh12,704.90 | Ksh10,799.17 | VAT Inclusive | 72 |
| 10-SUN-0401 | SUNTREE SHXC-125PV DC MCCB 500V 32A C/W IP65 ENCLOSURE | Ksh12,704.90 | Ksh10,799.17 | VAT Inclusive | 72 |
| 10-SUN-0402 | SUNTREE SHXC-125PV DC MCCB 500V 50A C/W IP65 ENCLOSURE | Ksh12,704.90 | Ksh10,799.17 | VAT Inclusive | 72 |
| 10-SUN-0403 | SUNTREE SHXC-125PV DC MCCB 500V 63A C/W IP65 ENCLOSURE | Ksh13,195.00 | Ksh11,215.75 | VAT Inclusive | 72 |
| 10-SUN-0404 | SUNTREE SHXC-125PV DC MCCB 500V 100A C/W IP65 ENCLOSURE | Ksh13,195.00 | Ksh11,215.75 | VAT Inclusive | 72 |
| 10-SUN-0405 | SUNTREE SHXC-125PV DC MCCB 500V 125A C/W IP65 ENCLOSURE | Ksh13,195.00 | Ksh11,215.75 | VAT Inclusive | 72 |
| 10-SUN-0406 | SUNTREE SHXC-125PV DC MCCB 500V 160A C/W IP65 ENCLOSURE | Ksh13,195.00 | Ksh11,215.75 | VAT Inclusive | 72 |
| 10-SUN-0407 | SUNTREE SHXC-125PV DC MCCB 500V 200A C/W IP65 ENCLOSURE | Ksh13,195.00 | Ksh11,215.75 | VAT Inclusive | 72 |
| 10-SUN-0408 | SUNTREE SHXC-125PV DC MCCB 500V 250A C/W IP65 ENCLOSURE | Ksh13,195.00 | Ksh11,215.75 | VAT Inclusive | 72 |

### SUNTREE DISTRIBUTION & ENCLOSURE BOXES — 13 items (pp. 77–77)

| SKU | Product (as in PDF) | Retail KES | Reseller KES | VAT | p. |
| --- | --- | --- | --- | --- | --- |
| 10-SUN-0900 | SUNTREE 56CB4N 4 WAYS DISTRIBUTION BOX | Ksh1,269.74 | Ksh1,079.28 | VAT Inclusive | 77 |
| 10-SUN-0912 | SUNTREE 56CB8N 8 WAYS DISTRIBUTION BOX | Ksh2,442.96 | Ksh2,076.52 | VAT Inclusive | 77 |
| 10-SUN-0901 | SUNTREE STSM 8 WAY DISTRIBUTION BOX - (IRON BASE) SURFACE MOUNTED | Ksh1,147.59 | Ksh975.45 | VAT Inclusive | 77 |
| 10-SUN-0902 | SUNTREE STSM 8 WAY DISTRIBUTION BOX - (PLASTIC BASE) SURFACE MOUNTED | Ksh634.87 | Ksh539.64 | VAT Inclusive | 77 |
| 10-SUN-0903 | SUNTREE STQ3 WATER-PROOF JUNCTION BOX | Ksh318.19 | Ksh270.46 | VAT Inclusive | 77 |
| 10-SUN-0904 | SUNTREE SMEP PLEXIGLASS DOOR BOX 600 X 400 X 250 | Ksh11,159.20 | Ksh9,485.32 | VAT Inclusive | 77 |
| 10-SUN-0905 | SUNTREE SME SINGLE DOOR BOX 600 X 400 X 350 | Ksh11,159.20 | Ksh9,485.32 | VAT Inclusive | 77 |
| 10-SUN-0906 | SUNTREE PMH4PN 4 WAYS DISTRIBUTION BOX | Ksh922.90 | Ksh784.46 | VAT Inclusive | 77 |
| 10-SUN-0907 | SUNTREE PMH6PN 6 WAYS DISTRIBUTION BOX | Ksh1,271.24 | Ksh1,080.56 | VAT Inclusive | 77 |
| 10-SUN-0908 | SUNTREE PMH9PN 9 WAYS DISTRIBUTION BOX | Ksh1,465.78 | Ksh1,245.91 | VAT Inclusive | 77 |
| 10-SUN-0909 | SUNTREE PMH12PN 12 WAYS DISTRIBUTION BOX | Ksh2,078.02 | Ksh1,766.32 | VAT Inclusive | 77 |
| 10-SUN-0910 | SUNTREE SME METAL BOX 400*350*250 IP65 1.2mm thickness | Ksh6,107.40 | Ksh5,191.29 | VAT Inclusive | 77 |
| 10-SUN-0911 | SUNTREE SME METAL BOX 300*250*200 IP65 1.2mm thickness | Ksh4,275.18 | Ksh3,633.90 | VAT Inclusive | 77 |

### SUNTREE SURGE PROTECTORS (DC & AC) — 7 items (pp. 76–76)

| SKU | Product (as in PDF) | Retail KES | Reseller KES | VAT | p. |
| --- | --- | --- | --- | --- | --- |
| 10-SUN-0800 | SUNTREE SUP2H-PV DC SURGE PROTECTIVE DEVICE (SPD) 2P 500V 20-40KA | Ksh2,322.32 | Ksh1,973.97 | VAT Inclusive | 76 |
| 10-SUN-0801 | SUNTREE SUP2H-PV DC SURGE PROTECTIVE DEVICE (SPD) 2P 800V 20-40KA | Ksh2,812.42 | Ksh2,390.56 | VAT Inclusive | 76 |
| 10-SUN-0802 | SUNTREE SUP2H-PV DC SURGE PROTECTIVE DEVICE (SPD) 3P 1000V 20-40KA | Ksh3,592.06 | Ksh3,053.25 | VAT Inclusive | 76 |
| 10-SUN-0803 | SUNTREE SUP2-PV DC SURGE PROTECTIVE DEVICE (SPD) 3P 1500V 20-40KA | Ksh4,397.33 | Ksh3,737.73 | VAT Inclusive | 76 |
| 10-SUN-0804 | SUNTREE SUP1-C4 AC SURGE PROTECTIVE DEVICE (SPD) 2P 275V 20-40KA | Ksh1,002.82 | Ksh852.40 | VAT Inclusive | 76 |
| 10-SUN-0805 | SUNTREE SUP1-C4 AC SURGE PROTECTIVE DEVICE (SPD) 4P 385V 20-40KA | Ksh1,978.50 | Ksh1,681.72 | VAT Inclusive | 76 |
| 10-SUN-0806 | SUNTREE SUP1-40 AC SURGE PROTECTIVE DEVICE (SPD) 4P 420V 20-40KA | Ksh1,978.50 | Ksh1,681.72 | VAT Inclusive | 76 |

## 8. Victron cables, fuses, monitoring, accessories, chargers and DC-DC converters

All items in this section are **VAT Inclusive** except where a table says otherwise. These are BoQ accessories rather than core sizing items; they are listed in full so a BoQ can price them.

### VICTRON CABLES — 19 items (pp. 58–59)

| SKU | Product (as in PDF) | Retail KES | Reseller KES | VAT | p. |
| --- | --- | --- | --- | --- | --- |
| 10-VIC-1200 | VICTRON INTERFACE MK3-USB (VE Bus to USB-A) | Ksh11,159.20 | Ksh9,485.32 | VAT Inclusive | 58 |
| 10-VIC-1201 | VICTRON INTERFACE MK3-USB (VE Bus to USB-C) | Ksh9,802.00 | Ksh8,331.70 | VAT Inclusive | 58 |
| 10-VIC-1203 | VICTRON VE DIRECT TO USB-A INTERFACE | Ksh4,524.00 | Ksh3,845.40 | VAT Inclusive | 58 |
| 10-VIC-1204 | VICTRON VE DIRECT TO BMV 60xS CABLE 3m | Ksh3,920.80 | Ksh3,332.68 | VAT Inclusive | 58 |
| 10-VIC-1205 | VICTRON VE DIRECT TO BMV 60xS CABLE 1.5m | Ksh3,317.60 | Ksh2,819.96 | VAT Inclusive | 58 |
| 10-VIC-1206 | VICTRON RS485 TO USB interface cable 5m | Ksh5,127.20 | Ksh4,358.12 | VAT Inclusive | 58 |
| 10-VIC-1207 | VICTRON VE DIRECT CABLE 0.3m | Ksh1,809.60 | Ksh1,538.16 | VAT Inclusive | 58 |
| 10-VIC-1208 | VICTRON VE DIRECT CABLE 0.9m | Ksh1,809.60 | Ksh1,538.16 | VAT Inclusive | 58 |
| 10-VIC-1209 | VICTRON VE DIRECT CABLE 1.8m | Ksh1,809.60 | Ksh1,538.16 | VAT Inclusive | 58 |
| 10-VIC-1210 | VICTRON VE DIRECT CABLE 3m | Ksh1,960.40 | Ksh1,666.34 | VAT Inclusive | 58 |
| 10-VIC-1211 | VICTRON VE DIRECT CABLE 5m | Ksh3,016.00 | Ksh2,563.60 | VAT Inclusive | 58 |
| 10-VIC-1212 | VICTRON VE DIRECT CABLE 10m | Ksh3,619.20 | Ksh3,076.32 | VAT Inclusive | 58 |
| 10-VIC-1213 | VICTRON VE DIRECT CABLE RIGHT ANGLE 0.3m ONE SIDE RIGHT ANGLE | Ksh2,714.40 | Ksh2,307.24 | VAT Inclusive | 58 |
| 10-VIC-1214 | VICTRON VE DIRECT CABLE RIGHT ANGLE 0.9m ONE SIDE RIGHT ANGLE | Ksh1,960.40 | Ksh1,666.34 | VAT Inclusive | 58 |
| 10-VIC-1215 | VICTRON VE DIRECT CABLE RIGHT ANGLE 1.8m ONE SIDE RIGHT ANGLE | Ksh1,809.60 | Ksh1,538.16 | VAT Inclusive | 58 |
| 10-VIC-1216 | VICTRON VE DIRECT CABLE RIGHT ANGLE 3.0m ONE SIDE RIGHT ANGLE | Ksh1,960.40 | Ksh1,666.34 | VAT Inclusive | 58 |
| 10-VIC-1217 | VICTRON VE DIRECT CABLE RIGHT ANGLE 5.0m ONE SIDE RIGHT ANGLE | Ksh3,016.00 | Ksh2,563.60 | VAT Inclusive | 59 |
| 10-VIC-1218 | VICTRON VE DIRECT CABLE RIGHT ANGLE 10.0m ONE SIDE RIGHT ANGLE | Ksh3,619.20 | Ksh3,076.32 | VAT Inclusive | 59 |
| 10-VIC-1219 | VICTRON RS485 VE DIRECT TO USB INTERFACE CABLE 1.8M | Ksh4,524.00 | Ksh3,845.40 | VAT Inclusive | 59 |

### VICTRON FUSES — 27 items (pp. 61–62)

| SKU | Product (as in PDF) | Retail KES | Reseller KES | VAT | p. |
| --- | --- | --- | --- | --- | --- |
| 10-VIC-1300 | VICTRON MIDI FUSE 100A/32V | Ksh301.60 | Ksh256.36 | VAT Inclusive | 61 |
| 10-VIC-1301 | VICTRON MIDI FUSE 150A/32V | Ksh452.40 | Ksh384.54 | VAT Inclusive | 61 |
| 10-VIC-1302 | VICTRON MIDI FUSE 200A/32V | Ksh452.40 | Ksh384.54 | VAT Inclusive | 61 |
| 10-VIC-1303 | VICTRON MEGA FUSE 100A/32V | Ksh452.40 | Ksh384.54 | VAT Inclusive | 61 |
| 10-VIC-1304 | VICTRON MEGA FUSE 125A/32V | Ksh452.40 | Ksh384.54 | VAT Inclusive | 61 |
| 10-VIC-1305 | VICTRON MEGA FUSE 150A/32V | Ksh452.40 | Ksh384.54 | VAT Inclusive | 61 |
| 10-VIC-1306 | VICTRON MEGA FUSE 175A/32V | Ksh452.40 | Ksh384.54 | VAT Inclusive | 61 |
| 10-VIC-1307 | VICTRON MEGA FUSE 200A/32V | Ksh452.40 | Ksh384.54 | VAT Inclusive | 61 |
| 10-VIC-1308 | VICTRON MEGA FUSE 225A/32V | Ksh452.40 | Ksh384.54 | VAT Inclusive | 61 |
| 10-VIC-1309 | VICTRON MEGA FUSE 250A/32V | Ksh452.40 | Ksh384.54 | VAT Inclusive | 61 |
| 10-VIC-1310 | VICTRON MEGA FUSE 400A/32V | Ksh754.00 | Ksh640.90 | VAT Inclusive | 61 |
| 10-VIC-1311 | VICTRON MEGA FUSE 125A/58V | Ksh4,825.60 | Ksh4,101.76 | VAT Inclusive | 61 |
| 10-VIC-1312 | VICTRON MEGA FUSE 200A/58V | Ksh4,825.60 | Ksh4,101.76 | VAT Inclusive | 61 |
| 10-VIC-1313 | VICTRON MEGA FUSE 250A/58V | Ksh4,825.60 | Ksh4,101.76 | VAT Inclusive | 61 |
| 10-VIC-1314 | VICTRON MEGA FUSE 300A/58V | Ksh4,825.60 | Ksh4,101.76 | VAT Inclusive | 61 |
| 10-VIC-1315 | VICTRON FUSE CNN 325A/80V for LYNX SHUNT | Ksh9,048.00 | Ksh7,690.80 | VAT Inclusive | 61 |
| 10-VIC-1316 | VICTRON FUSE HOLDER FOR MIDI-FUSE | Ksh1,206.40 | Ksh1,025.44 | VAT Inclusive | 61 |
| 10-VIC-1317 | VICTRON FUSE HOLDER FOR MEGA-FUSE | Ksh1,508.00 | Ksh1,281.80 | VAT Inclusive | 61 |
| 10-VIC-1318 | VICTRON MODULAR FUSE HOLDER FOR MEGA-FUSE | Ksh1,508.00 | Ksh1,281.80 | VAT Inclusive | 61 |
| 10-VIC-1319 | VICTRON MEGA FUSE 500A/32V | Ksh754.00 | Ksh640.90 | VAT Inclusive | 61 |
| 10-VIC-1320 | VICTRON MEGA FUSE 300A/32V | Ksh452.40 | Ksh384.54 | VAT Inclusive | 61 |
| 10-VIC-1321 | VICTRON FUSE HOLDER 6-WAY FOR MEGA-FUSE | Ksh5,730.40 | Ksh4,870.84 | VAT Inclusive | 62 |
| 10-VIC-1322 | VICTRON MIDI FUSE 125A/32V | Ksh301.60 | Ksh256.36 | VAT Inclusive | 62 |
| 10-VIC-1323 | VICTRON MEGA FUSE 125A/80V | Ksh1,206.40 | Ksh1,025.44 | VAT Inclusive | 62 |
| 10-VIC-1324 | VICTRON MEGA FUSE 225A/80V | Ksh1,206.40 | Ksh1,025.44 | VAT Inclusive | 62 |
| 10-VIC-1325 | VICTRON MEGA FUSE 250A/80V | Ksh1,206.40 | Ksh1,025.44 | VAT Inclusive | 62 |
| 10-VIC-1326 | VICTRON MEGA FUSE 200A/80V | Ksh1,206.40 | Ksh1,025.44 | VAT Inclusive | 62 |

### VICTRON REMOTE MONITORING — 28 items (pp. 55–56)

| SKU | Product (as in PDF) | Retail KES | Reseller KES | VAT | p. |
| --- | --- | --- | --- | --- | --- |
| 10-VIC-1101 | VICTRON EKRANO GX | Ksh82,789.20 | Ksh70,370.82 | VAT Inclusive | 55 |
| 10-VIC-1103 | VICTRON CERBO GX MK2 | Ksh36,493.60 | Ksh31,019.56 | VAT Inclusive | 55 |
| 10-VIC-1104 | VICTRON CERBO-S GX | Ksh42,676.40 | Ksh36,274.94 | VAT Inclusive | 55 |
| 10-VIC-1105 | VICTRON OCTO GX | Ksh49,764.00 | Ksh42,299.40 | VAT Inclusive | 55 |
| 10-VIC-1106 | VICTRON MAXI GX | Ksh175,832.80 | Ksh149,457.88 | VAT Inclusive | 55 |
| 10-VIC-1107 | VICTRON GX 4G LTE | Ksh32,572.80 | Ksh27,686.88 | VAT Inclusive | 55 |
| 10-VIC-1108 | VICTRON GLOBAL LINK 520 | Ksh35,438.00 | Ksh30,122.30 | VAT Inclusive | 55 |
| 10-VIC-1109 | VICTRON GX TOUCH 50 | Ksh36,041.20 | Ksh30,635.02 | VAT Inclusive | 55 |
| 10-VIC-1110 | VICTRON GX TOUCH 50 ADAPTER FOR CCGX CUTOUT | Ksh4,071.60 | Ksh3,460.86 | VAT Inclusive | 55 |
| 10-VIC-1111 | VICTRON CCGX WiFi MODULE SIMPLE (NANO USB) | Ksh3,619.20 | Ksh3,076.32 | VAT Inclusive | 55 |
| 10-VIC-1112 | VICTRON CCGX WiFi MODULE LONG RANGE | Ksh12,818.00 | Ksh10,895.30 | VAT Inclusive | 55 |
| 10-VIC-1113 | VICTRON VE DIRECT LoRaWAN MODULE EU863-870 | Ksh14,476.80 | Ksh12,305.28 | VAT Inclusive | 55 |
| 10-VIC-1114 | VICTRON OUTDOOR 2G & 3G GSM ANTENNA | Ksh6,484.40 | Ksh5,511.74 | VAT Inclusive | 55 |
| 10-VIC-1115 | VICTRON OUTDOOR LTE-M WALL-MOUNT ANTENNA | Ksh8,897.20 | Ksh7,562.62 | VAT Inclusive | 55 |
| 10-VIC-1116 | VICTRON OUTDOOR LTE-M PUCK ANTENNA | Ksh9,651.20 | Ksh8,203.52 | VAT Inclusive | 55 |
| 10-VIC-1117 | VICTRON BATTERY MONITOR BMV-700 | Ksh17,945.20 | Ksh15,253.42 | VAT Inclusive | 55 |
| 10-VIC-1118 | VICTRON BATTERY MONITOR BMV-702 | Ksh21,262.80 | Ksh18,073.38 | VAT Inclusive | 55 |
| 10-VIC-1119 | VICTRON BATTERY MONITOR BMV 712 SMART | Ksh22,167.60 | Ksh18,842.46 | VAT Inclusive | 55 |
| 10-VIC-1120 | VICTRON RUBBER BUMPER FOR BLUE SMART IP65 CHARGER | Ksh1,055.60 | Ksh897.26 | VAT Inclusive | 55 |
| 10-VIC-1121 | VICTRON WALL MOUNT FOR BLUE SMART IP65 CHARGER | Ksh904.80 | Ksh769.08 | VAT Inclusive | 55 |
| 10-VIC-1122 | VICTRON TEMPERATURE SENSOR FOR BMV 702/712 | Ksh4,071.60 | Ksh3,460.86 | VAT Inclusive | 55 |
| 10-VIC-1123 | VICTRON TEMPERATURE SENSOR FOR QUA/PMP/Venus GX | Ksh4,071.60 | Ksh3,460.86 | VAT Inclusive | 55 |
| 10-VIC-1124 | VICTRON ENCLOSURE WALL MOUNT OF 65X120mm GX PANEL | Ksh4,222.40 | Ksh3,589.04 | VAT Inclusive | 56 |
| 10-VIC-1125 | VICTRON ENCLOSURE WALL MOUNT FOR BMV OR MPPT CONTROL | Ksh3,468.40 | Ksh2,948.14 | VAT Inclusive | 56 |
| 10-VIC-1126 | VICTRON ENCLOSURE WALL MOUNT CCGX | Ksh6,786.00 | Ksh5,768.10 | VAT Inclusive | 56 |
| 10-VIC-1127 | VICTRON ENCLOSURE WALL MOUNT CCGX and BMV OR MPPT CONTROL | Ksh5,881.20 | Ksh4,999.02 | VAT Inclusive | 56 |
| 10-VIC-1128 | VICTRON GX TOUCH 50 WALL MOUNT | Ksh2,412.80 | Ksh2,050.88 | VAT Inclusive | 56 |
| 10-VIC-1129 | VICTRON DIN35 ADAPTER FOR CERBO GX | Ksh2,563.60 | Ksh2,179.06 | VAT Inclusive | 56 |

### VICTRON ACCESSORIES — 46 items (pp. 66–68)

| SKU | Product (as in PDF) | Retail KES | Reseller KES | VAT | p. |
| --- | --- | --- | --- | --- | --- |
| 10-VIC-1400 | VICTRON ENERGY METER ET112 - 1 PHASE - MAX 100A | Ksh14,175.20 | Ksh12,048.92 | VAT Inclusive | 66 |
| 10-VIC-1401 | VICTRON ENERGY METER ET340 - 3 PHASE - MAX 65A/PHASE | Ksh27,747.20 | Ksh23,585.12 | VAT Inclusive | 66 |
| 10-VIC-1402 | VICTRON ENERGY METER EM24 - 3 PHASE - MAX 65A/PHASE Ethernet | Ksh45,390.80 | Ksh38,582.18 | VAT Inclusive | 66 |
| 10-VIC-1403 | VICTRON SHUNT 500A/50mV | Ksh3,619.20 | Ksh3,076.32 | VAT Inclusive | 66 |
| 10-VIC-1404 | VICTRON SHUNT 1000A/50mV-0,5 / 2xM10 | Ksh19,302.40 | Ksh16,407.04 | VAT Inclusive | 66 |
| 10-VIC-1405 | VICTRON SHUNT 2000A/50mV-0,5 / 3xM10 | Ksh30,461.60 | Ksh25,892.36 | VAT Inclusive | 66 |
| 10-VIC-1406 | VICTRON SMARTSHUNT 500A/50mV | Ksh16,286.40 | Ksh13,843.44 | VAT Inclusive | 66 |
| 10-VIC-1407 | VICTRON SMARTSHUNT 1000A/50mV | Ksh35,287.20 | Ksh29,994.12 | VAT Inclusive | 66 |
| 10-VIC-1408 | VICTRON SMARTSHUNT 2000A/50mV | Ksh48,105.20 | Ksh40,889.42 | VAT Inclusive | 66 |
| 10-VIC-1409 | VICTRON VE.DIRECT BLUETOOTH SMART DONGLE | Ksh6,484.40 | Ksh5,511.74 | VAT Inclusive | 66 |
| 10-VIC-1410 | VICTRON SMARTSOLAR PLUGGABLE DISPLAY | Ksh7,992.40 | Ksh6,793.54 | VAT Inclusive | 66 |
| 10-VIC-1411 | VICTRON VE.BUS SMART DONGLE | Ksh12,818.00 | Ksh10,895.30 | VAT Inclusive | 66 |
| 10-VIC-1412 | VICTRON SOLAR SPLITTER PAIR MC4-Y, 1XM-2F / 1XF-2M | Ksh4,222.40 | Ksh3,589.04 | VAT Inclusive | 66 |
| 10-VIC-1413 | VICTRON BATTERY PROTECT 12/24V 65A - SMART | Ksh8,746.40 | Ksh7,434.44 | VAT Inclusive | 66 |
| 10-VIC-1414 | VICTRON BATTERY PROTECT 12/24V 100A - SMART | Ksh24,882.00 | Ksh21,149.70 | VAT Inclusive | 66 |
| 10-VIC-1415 | VICTRON BATTERY PROTECT 12/24V 220A - SMART | Ksh19,151.60 | Ksh16,278.86 | VAT Inclusive | 66 |
| 10-VIC-1416 | VICTRON BATTERY BALANCER | Ksh8,294.00 | Ksh7,049.90 | VAT Inclusive | 66 |
| 10-VIC-1417 | VICTRON CYRIX-CT 12/24V-120A BATTERY COMBINER KIT | Ksh15,834.00 | Ksh13,458.90 | VAT Inclusive | 66 |
| 10-VIC-1418 | VICTRON AC CURRENT SENSOR - SINGLE PHASE - max 40A | Ksh7,992.40 | Ksh6,793.54 | VAT Inclusive | 66 |
| 10-VIC-1419 | VICTRON SOLAR ZIGBEE TO USB CONVERTER | Ksh15,984.80 | Ksh13,587.08 | VAT Inclusive | 67 |
| 10-VIC-1420 | VICTRON SOLAR ZIGBEE TO RS485 CONVERTER | Ksh18,548.40 | Ksh15,766.14 | VAT Inclusive | 67 |
| 10-VIC-1421 | VICTRON MPPT CONTROL | Ksh8,294.00 | Ksh7,049.90 | VAT Inclusive | 67 |
| 10-VIC-1422 | VICTRON MPPT WireBox-XL MC4 150-85/100 & 250-85/100 | Ksh4,825.60 | Ksh4,101.76 | VAT Inclusive | 67 |
| 10-VIC-1423 | VICTRON MPPT WireBox-XL Tr 150-85/100 & 250-85/100 | Ksh4,825.60 | Ksh4,101.76 | VAT Inclusive | 67 |
| 10-VIC-1424 | VICTRON VE.BUS BMS | Ksh19,302.40 | Ksh16,407.04 | VAT Inclusive | 67 |
| 10-VIC-1426 | VICTRON 12 VOLT PLUG (CIGARETTE PLUG WITH 16A FUSE) | Ksh2,111.20 | Ksh1,794.52 | VAT Inclusive | 67 |
| 10-VIC-1427 | VICTRON M6 EYELET CONNECTOR (WITH 30A ATO FUSE) | Ksh1,055.60 | Ksh897.26 | VAT Inclusive | 67 |
| 10-VIC-1428 | VICTRON M8 EYELET CONNECTOR (WITH 30A ATO FUSE) | Ksh1,206.40 | Ksh1,025.44 | VAT Inclusive | 67 |
| 10-VIC-1429 | VICTRON CLAMP CONNECTOR (WITH 30A ATO FUSE) | Ksh1,809.60 | Ksh1,538.16 | VAT Inclusive | 67 |
| 10-VIC-1430 | VICTRON BUSBAR TO CONNECT 5 CIP100200100 (500 A) | Ksh6,333.60 | Ksh5,383.56 | VAT Inclusive | 67 |
| 10-VIC-1431 | VICTRON BUSBAR TO CONNECT 6 CIP100200100 (1500 A) | Ksh7,238.40 | Ksh6,152.64 | VAT Inclusive | 67 |
| 10-VIC-1432 | VICTRON BUSBAR 250A 4P + COVER | Ksh9,349.60 | Ksh7,947.16 | VAT Inclusive | 67 |
| 10-VIC-1433 | VICTRON BUSBAR 250A 6P + COVER | Ksh10,103.60 | Ksh8,588.06 | VAT Inclusive | 67 |
| 10-VIC-1434 | VICTRON BUSBAR 600A 4P + COVER | Ksh19,151.60 | Ksh16,278.86 | VAT Inclusive | 67 |
| 10-VIC-1435 | VICTRON BUSBAR 600A 8P + COVER | Ksh29,707.60 | Ksh25,251.46 | VAT Inclusive | 67 |
| 10-VIC-1438 | VICTRON LYNX SMART BMS 500 | Ksh155,927.20 | Ksh132,538.12 | VAT Inclusive | 67 |
| 10-VIC-1439 | VICTRON LYNX DISTRIBUTOR | Ksh31,215.60 | Ksh26,533.26 | VAT Inclusive | 67 |
| 10-VIC-1440 | VICTRON LYNX POWER IN | Ksh23,072.40 | Ksh19,611.54 | VAT Inclusive | 67 |
| 10-VIC-1441 | VICTRON LYNX SHUNT VE.CAN | Ksh57,907.20 | Ksh49,221.12 | VAT Inclusive | 67 |
| 10-VIC-1442 | VICTRON BATTERY ON/OFF SWITCH 275A | Ksh5,730.40 | Ksh4,870.84 | VAT Inclusive | 68 |
| 10-VIC-1443 | VICTRON CURRENT TRANSFORMER 100A:50mA for MULTIPLUS-II (1m) | Ksh7,238.40 | Ksh6,152.64 | VAT Inclusive | 68 |
| 10-VIC-1447 | VICTRON VE.CAN TO CAN-BUS BMS TYPE A CABLE 1.8M | Ksh2,111.20 | Ksh1,794.52 | VAT Inclusive | 68 |
| 10-VIC-1448 | VICTRON VE.CAN TO CAN-BUS BMS TYPE A CABLE 5M | Ksh2,111.20 | Ksh1,794.52 | VAT Inclusive | 68 |
| 10-VIC-1449 | VICTRON VE.CAN TO CAN-BUS BMS TYPE B CABLE 1.8M | Ksh2,111.20 | Ksh1,794.52 | VAT Inclusive | 68 |
| 10-VIC-1450 | VICTRON VE.CAN TO CAN-BUS BMS TYPE B CABLE 5M | Ksh2,111.20 | Ksh1,794.52 | VAT Inclusive | 68 |
| 10-VIC-1458 | VICTRON CCGX DONGLE | Ksh6,484.40 | Ksh5,511.74 | VAT Inclusive | 68 |

### VICTRON BLUE POWER CHARGERS — 13 items (pp. 49–49)

| SKU | Product (as in PDF) | Retail KES | Reseller KES | VAT | p. |
| --- | --- | --- | --- | --- | --- |
| 10-VIC-0800 | VICTRON BLUE SMART POWER IP65 CHARGER - 12V/7A | Ksh16,286.40 | Ksh13,843.44 | VAT Inclusive | 49 |
| 10-VIC-0801 | VICTRON BLUE SMART POWER IP65 CHARGER - 12V/10A | Ksh19,302.40 | Ksh16,407.04 | VAT Inclusive | 49 |
| 10-VIC-0802 | VICTRON BLUE SMART POWER IP65 CHARGER - 12V/15A | Ksh22,318.40 | Ksh18,970.64 | VAT Inclusive | 49 |
| 10-VIC-0803 | VICTRON BLUE SMART POWER IP22 CHARGER - 12V/20A (1) | Ksh22,469.20 | Ksh19,098.82 | VAT Inclusive | 49 |
| 10-VIC-0804 | VICTRON BLUE SMART POWER IP22 CHARGER - 12V/20A (3) | Ksh25,183.60 | Ksh21,406.06 | VAT Inclusive | 49 |
| 10-VIC-0805 | VICTRON BLUE SMART POWER IP22 CHARGER - 12V/30A (1) | Ksh26,842.40 | Ksh22,816.04 | VAT Inclusive | 49 |
| 10-VIC-0806 | VICTRON BLUE SMART POWER IP22 CHARGER - 12V/30A (3) | Ksh30,310.80 | Ksh25,764.18 | VAT Inclusive | 49 |
| 10-VIC-0807 | VICTRON BLUE SMART POWER IP22 CHARGER - 24V/8A (1) | Ksh20,659.60 | Ksh17,560.66 | VAT Inclusive | 49 |
| 10-VIC-0808 | VICTRON BLUE SMART POWER IP22 CHARGER - 24V/16A (1) | Ksh27,596.40 | Ksh23,456.94 | VAT Inclusive | 49 |
| 10-VIC-0809 | VICTRON BLUE SMART POWER IP65 CHARGER - 24V/8A | Ksh22,318.40 | Ksh18,970.64 | VAT Inclusive | 49 |
| 10-VIC-0810 | VICTRON BLUE SMART POWER IP22 CHARGER - 24V/16A (3) | Ksh31,215.60 | Ksh26,533.26 | VAT Inclusive | 49 |
| 10-VIC-0811 | VICTRON BLUE SMART POWER IP22 CHARGER - 24V/12A (1) | Ksh23,072.40 | Ksh19,611.54 | VAT Inclusive | 49 |
| 10-VIC-0812 | VICTRON BLUE SMART POWER IP65 CHARGER - 12V/5A | Ksh13,873.60 | Ksh11,792.56 | VAT Inclusive | 49 |

### VICTRON SKYLLA CHARGERS — 7 items (pp. 50–50)

| SKU | Product (as in PDF) | Retail KES | Reseller KES | VAT | p. |
| --- | --- | --- | --- | --- | --- |
| 10-VIC-0900 | VICTRON SKYLLA TG 24/50 (1+1) CHARGER | Ksh108,274.40 | Ksh92,033.24 | VAT Inclusive | 50 |
| 10-VIC-0901 | VICTRON SKYLLA TG 24/80 (1+1) CHARGER | Ksh200,865.60 | Ksh170,735.76 | VAT Inclusive | 50 |
| 10-VIC-0902 | VICTRON SKYLLA TG 24/100 (1+1) CHARGER | Ksh203,580.00 | Ksh173,043.00 | VAT Inclusive | 50 |
| 10-VIC-0903 | VICTRON SKYLLA TG 48/25 (1) CHARGER | Ksh147,180.80 | Ksh125,103.68 | VAT Inclusive | 50 |
| 10-VIC-0904 | VICTRON SKYLLA TG 48/50 (1) CHARGER | Ksh261,487.20 | Ksh222,264.12 | VAT Inclusive | 50 |
| 10-VIC-0905 | VICTRON SKYLLA-i 24/80 (3) CHARGER | Ksh219,564.80 | Ksh186,630.08 | VAT Inclusive | 50 |
| 10-VIC-0906 | VICTRON SKYLLA IP65 12/70 (1+1) CHARGER | Ksh130,442.00 | Ksh110,875.70 | VAT Inclusive | 50 |

### VICTRON ORION DC TO DC CONVERTERS — 17 items (pp. 52–53)

| SKU | Product (as in PDF) | Retail KES | Reseller KES | VAT | p. |
| --- | --- | --- | --- | --- | --- |
| 10-VIC-1000 | VICTRON ORION DC-DC CONVERTER 12V/24V 8A - (NON-ISOLATED) | Ksh9,802.00 | Ksh8,331.70 | VAT Inclusive | 52 |
| 10-VIC-1001 | VICTRON ORION-TR DC-DC CONVERTER 24V/12V 9A (110W) - ISOLATED | Ksh10,405.20 | Ksh8,844.42 | VAT Inclusive | 52 |
| 10-VIC-1002 | VICTRON ORION-TR DC-DC CONVERTER 24V/48V 2.5A (120W) - ISOLATED | Ksh10,405.20 | Ksh8,844.42 | VAT Inclusive | 52 |
| 10-VIC-1003 | VICTRON ORION-TR DC-DC CONVERTER 48V/24V 5A (120W) - ISOLATED | Ksh10,405.20 | Ksh8,844.42 | VAT Inclusive | 52 |
| 10-VIC-1004 | VICTRON ORION-TR DC-DC CONVERTER 12V/12V 18A (220W) - ISOLATED | Ksh18,699.20 | Ksh15,894.32 | VAT Inclusive | 52 |
| 10-VIC-1005 | VICTRON ORION-TR DC-DC CONVERTER 12V/24V 10A (240W) - ISOLATED | Ksh18,699.20 | Ksh15,894.32 | VAT Inclusive | 52 |
| 10-VIC-1006 | VICTRON ORION-TR DC-DC CONVERTER 24V/12V 20A (240W) - ISOLATED | Ksh18,699.20 | Ksh15,894.32 | VAT Inclusive | 52 |
| 10-VIC-1007 | VICTRON ORION-TR DC-DC CONVERTER 48V/12V 20A (240W) - ISOLATED | Ksh18,699.20 | Ksh15,894.32 | VAT Inclusive | 52 |
| 10-VIC-1008 | VICTRON ORION-TR DC-DC CONVERTER 48V/12V 30A (360W) - ISOLATED | Ksh32,723.60 | Ksh27,815.06 | VAT Inclusive | 52 |
| 10-VIC-1009 | VICTRON ORION-TR DC-DC CONVERTER 48V/24V 12A (280W) - ISOLATED | Ksh18,699.20 | Ksh15,894.32 | VAT Inclusive | 52 |
| 10-VIC-1010 | VICTRON ORION-TR DC-DC CONVERTER 12V/12V 30A (360W) - ISOLATED | Ksh35,136.40 | Ksh29,865.94 | VAT Inclusive | 52 |
| 10-VIC-1011 | VICTRON ORION-TR DC-DC CONVERTER 12V/24V 15A (360W) - ISOLATED | Ksh35,136.40 | Ksh29,865.94 | VAT Inclusive | 52 |
| 10-VIC-1012 | VICTRON ORION-TR DC-DC CONVERTER 48V/48V 8A (380W) - ISOLATED | Ksh35,136.40 | Ksh29,865.94 | VAT Inclusive | 52 |
| 10-VIC-1013 | VICTRON ORION-TR DC-DC CONVERTER 24V/24V-17A (400W) - ISOLATED | Ksh32,723.60 | Ksh27,815.06 | VAT Inclusive | 52 |
| 10-VIC-1014 | VICTRON ORION-TR DC-DC CONVERTER 48V/48V-6A (280W) - ISOLATED | Ksh18,699.20 | Ksh15,894.32 | VAT Inclusive | 52 |
| 10-VIC-1015 | VICTRON ORION-TR DC-DC CONVERTER 48V/48V-2.5A (120W) - ISOLATED | Ksh10,405.20 | Ksh8,844.42 | VAT Inclusive | 53 |
| 10-VIC-1017 | VICTRON ORION-TR DC-DC CONVERTER 24V/48V-8.5A (400W) - ISOLATED | Ksh18,699.20 | Ksh15,894.32 | VAT Inclusive | 53 |

### VICTRON PHEONIX CHARGER — 1 items (pp. 50–50)

| SKU | Product (as in PDF) | Retail KES | Reseller KES | VAT | p. |
| --- | --- | --- | --- | --- | --- |
| 10-VIC-01600 | VICTRON PHOENIX SMART CHARGER IP43 12/50 (3) | Ksh86,106.80 | Ksh73,190.78 | VAT Inclusive | 50 |

### VICTRON EV CHARGERS — 1 items (pp. 53–53)

| SKU | Product (as in PDF) | Retail KES | Reseller KES | VAT | p. |
| --- | --- | --- | --- | --- | --- |
| 10-VIC-01500 | VICTRON SOLAR EV CHARGING STATION | Ksh82,940.00 | Ksh70,499.00 | VAT Inclusive | 53 |

## 9. ATESS battery racks, cabinets, BMS, bypass cabinets and accessories

### ATESS LiFePO4 BATTERY RACKS, DC CABINETS, BMS/MBMS/BMU, & RACK ACCESSORIES — 18 items (pp. 19–20)

| SKU | Product (as in PDF) | Retail KES | Reseller KES | VAT | p. |
| --- | --- | --- | --- | --- | --- |
| 10-ATT-0900 | ATESS Enerstack100 TC100N-S TOP COVER | Ksh32,240.00 | Ksh27,404.00 | VAT Inclusive | 19 |
| 10-ATT-0901 | ATESS Enerstack100 BCS100-S BASE | Ksh32,240.00 | Ksh27,404.00 | VAT Inclusive | 19 |
| 10-ATT-0902 | ATESS Enerstack314 TC314-S TOP COVER | Ksh64,350.00 | Ksh54,697.50 | VAT Inclusive | 19 |
| 10-ATT-0903 | ATESS Enerstack314 BS314-S BASE | Ksh32,240.00 | Ksh27,404.00 | VAT Inclusive | 19 |
| 10-ATT-0904 | ATESS BR-314 SLAVE BATTERY RACK BR128RAB | Ksh386,100.00 | Ksh328,185.00 | VAT Inclusive | 19 |
| 10-ATT-0905 | ATESS BR-314 SLAVE BATTERY RACK BR144RAB | Ksh407,550.00 | Ksh346,417.50 | VAT Inclusive | 19 |
| 10-ATT-0906 | ATESS BR-314 SLAVE BATTERY RACK BR160RAB | Ksh429,000.00 | Ksh364,650.00 | VAT Inclusive | 19 |
| 10-ATT-0907 | ATESS BR-314 SLAVE BATTERY RACK BR176RAB | Ksh450,450.00 | Ksh382,882.50 | VAT Inclusive | 19 |
| 10-ATT-0908 | ATESS BR-314 SLAVE BATTERY RACK BR192RAB | Ksh471,900.00 | Ksh401,115.00 | VAT Inclusive | 19 |
| 10-ATT-0909 | ATESS BR-314 SLAVE BATTERY RACK BR208RAB | Ksh493,350.00 | Ksh419,347.50 | VAT Inclusive | 19 |
| 10-ATT-0910 | ATESS BR-314 SLAVE BATTERY RACK BR225RAB | Ksh514,800.00 | Ksh437,580.00 | VAT Inclusive | 19 |
| 10-ATT-0911 | ATESS BR-314 SLAVE BATTERY RACK BR241RAB | Ksh536,250.00 | Ksh455,812.50 | VAT Inclusive | 19 |
| 10-ATT-0912 | ATESS BR-314 BATTERY MASTER CABINET 9R-314 | Ksh429,000.00 | Ksh364,650.00 | VAT Inclusive | 20 |
| 10-ATT-0913 | ATESS BR-314 BATTERY MASTER CABINET 15R-314 | Ksh815,100.00 | Ksh692,835.00 | VAT Inclusive | 20 |
| 10-ATT-0914 | ATESS BR-314 BATTERY FRONT COVER | Ksh13,000.00 | Ksh11,050.00 | VAT Inclusive | 20 |
| 10-ATT-0915 | ATESS Enerstack100 BPU100PB-S BATTERY MANAGEMENT UNIT | Ksh150,150.00 | Ksh127,627.50 | VAT Inclusive | 20 |
| 10-ATT-0916 | ATESS Enerstack314 BPU314PB-S BATTERY MANAGEMENT UNIT | Ksh150,150.00 | Ksh127,627.50 | VAT Inclusive | 20 |
| 10-ATT-0917 | ATESS BR-314 MBMS WITH SCREEN | Ksh59,280.00 | Ksh50,388.00 | VAT Inclusive | 20 |

### ATESS BYPASS CABINETS — 5 items (pp. 35–35)

| SKU | Product (as in PDF) | Retail KES | Reseller KES | VAT | p. |
| --- | --- | --- | --- | --- | --- |
| 10-ATT-0700 | ATESS BYPASS100 (400V/144A) BYPASS CABINET | Ksh756,563.60 | Ksh643,079.06 | VAT Inclusive | 35 |
| 10-ATT-0701 | ATESS BYPASS250 (400V/360A) BYPASS CABINET | Ksh1,565,304.00 | Ksh1,330,508.40 | VAT Inclusive | 35 |
| 10-ATT-0702 | ATESS BYPASS500 (400V/722A) BYPASS CABINET | Ksh3,652,376.00 | Ksh3,104,519.60 | VAT Inclusive | 35 |
| 10-ATT-0703 | ATESS BYPASS630 (400V/910A) BYPASS CABINET | Ksh4,174,144.00 | Ksh3,548,022.40 | VAT Inclusive | 35 |
| 10-ATT-0704 | ATESS BYPASS1000 (400V/1444A) BYPASS CABINET | Ksh6,782,984.00 | Ksh5,765,536.40 | VAT Inclusive | 35 |

### ATESS ACCESSORIES — 2 items (pp. 35–35)

| SKU | Product (as in PDF) | Retail KES | Reseller KES | VAT | p. |
| --- | --- | --- | --- | --- | --- |
| 10-ATT-0800 | ATESS ENERLOG REMOTE MONITORING DEVICE | Ksh130,442.00 | Ksh110,875.70 | VAT Inclusive | 35 |
| 10-ATT-0803 | ATESS PV-CB8M 8 WAY PV COMBINER BOX | Ksh91,384.80 | Ksh77,677.08 | VAT Inclusive | 35 |

## 10. In the GX file but not extracted in detail (not hybrid-solar BoQ items)

| Section in PDF | Items | Pages | Retail KES range | Note |
|---|---|---|---|---|
| CALPAK SOLAR WATER HEATERS C/W CALPAK GROUND / ROOF SLAB MOUNTS | 6 | 38–38 | Ksh168,443.60 – Ksh264,352.40 | Solar water heaters, 160/200/300 L, open/closed loop, with ground mount |
| CALPAK SOLAR WATER HEATERS C/W CALPAK SLOPPED ROOF MOUNTS | 6 | 38–39 | Ksh168,443.60 – Ksh264,352.40 | Solar water heaters, 160/200/300 L, with sloped-roof mount |
| CALPAK SOLAR WATER HEATER - CONSUMABLES & ACCESSORIES | 4 | 39–39 | Ksh4,160.00 – Ksh32,240.00 | Water-heater consumables/accessories |
| ANERN SOLAR/LED GARDEN/STREET LIGHTS | 9 | 83–83 | Ksh4,901.00 – Ksh23,374.00 | Solar street/garden lights |
| SUNDANZER SOLAR FRIDGE/FREEZER | 4 | 85–85 | Ksh12,064.00 – Ksh263,900.00 | Solar fridges/freezers |

Energie solar water heaters (p. 40) are in §11 — that page could not be read clearly.

## 11. Sections that could not be read clearly

- **Page 40 — Energie solar water heaters / DHW (20-ENE-xxxx).** The text layer on this page is garbled/overlapping, so most product names are unreadable and one row is duplicated with scrambled prices. Do **not** use p. 40 prices from this extract. What could be read: 20-ENE-0100 "ENERGIE SOLAR WATER" (full name not readable), retail $2,744.56 / **Ksh356,792.80**, reseller $2,332.88 / **Ksh303,273.88**, VAT not stated on the readable layer; and 20-ENE-0207 "ENERGIE AIR RELEASE VALVE 3/4\" (SAFETY GROUP)", retail $65.00 / **Ksh8,450.00**, reseller $55.25 / **Ksh7,182.50**. Three further rows on the page (20-ENE-0200, -0201, -0202) have readable prices ($35.00 / Ksh4,550.00; $74.00 / Ksh9,620.00; $60.00 / Ksh7,800.00, reseller $29.75 / Ksh3,867.50; $62.90 / Ksh8,177.00; $51.00 / Ksh6,630.00) but their product names are scrambled in the text layer, so they are not listed as products here. This page needs a visual check of the original PDF, or a re-export from GX.
- **All other pages** read cleanly: every other priced row has a complete name and all four prices. The only other oddity is the PDF's own spelling "PHEONIX" (Victron Phoenix) and "POTABLE" for the Sunsynk portable/all-in-one section heading — both kept as printed.
- **No contents/index page** was found in the PDF; section order above follows the PDF's page order. Pages 1, 6, 9, 10, 13, 14, 16, 21, 22, 24, 26–28, 31, 33, 36, 37, 41, 42, 46–48, 51, 54, 57, 60, 63–65, 69, 80–82 and 84 are product brochure pages with no prices.

## 12. Comparison — Livoltek pricelist (separate file, for panel prices the GX file lacks)

Source: `Updated_Livoltek_Pricelist.pdf`, 2 pages, 73 kB, titled in its metadata "Livoltek Pricelist - 2026 Q3", dated in the sheet "W4, September, 2026", marked **"FOR INTERNAL SALE REP. ONLY"**. Two price columns: **EPC Price - L2** and **Distributor - L1**. VAT column is per item: **0%** for most solar items (inverters, batteries, panels) and **16%** for accessories, control boxes and EV chargers. This file is included here only because the GX file has no panels; it is not the GX catalogue.

### 12.1 Livoltek solar panels — the panel prices the GX file does not have

| Product (as in PDF) | Product ID | EPC price KES | Distributor price KES | VAT |
|---|---|---|---|---|
| 625 Wp bifacial solar panel, TW | 8040101120 | KES 10,000.00 | KES 9,687.50 | 0% |
| 610 Wp bifacial solar panel, Renesola | 8040101050 | KES 9,760.00 | KES 9,455.00 | 0% |

The sheet heads this section "Solar Panel (16 Ksh/Watt)" — 625 W × KES 16/W = KES 10,000, which matches the EPC price. Per-watt: TW 625 W = KES 16.00/W EPC, KES 15.50/W distributor; Renesola 610 W = KES 16.00/W EPC, KES 15.50/W distributor.

### 12.2 Livoltek inverters

| Product (as in PDF) | Product ID | EPC price KES | Distributor price KES | VAT |
|---|---|---|---|---|
| Hyper 5000 — hybrid inverter, 5 kW, IP65, 2 MPPT, with WiFi | HYPER-5000R31003 | KES 90,000.00 | KES 70,000.00 | 0% |
| Hybrid inverter, 220/230/240 Vac, 12.0 kW, with WiFi/CT, AFCI, parallelable (3 pcs) | HP1-12KS2R11007 | KES 200,000.00 | KES 180,000.00 | 0% |
| Off-grid inverter, 3 kW, 24 VDC, low frequency, no dongle | 6001013150 | KES 32,000.00 | KES 26,000.00 | 0% |
| Off-grid inverter, 3.5 kW, 24 VDC, high frequency | 6001014720 | KES 33,500.00 | KES 26,000.00 | 0% |
| Off-grid inverter, 6.2 kW, 48 VDC, high frequency, no dongle | 6001014740 | KES 45,000.00 | KES 39,500.00 | 0% |
| Grid-tied inverter, 380/400 Vac, 15.0 kW, IEC, with WiFi/AFCI | GT3-15KD1R11008 | KES 85,800.00 | KES 80,000.00 | 0% |
| Grid-tied inverter, 380/400 Vac, 25.0 kW, IEC, with WiFi/AFCI | GT3-25KD1R11008 | KES 114,400.00 | KES 100,000.00 | 0% |
| Grid-tied inverter, 380/400 Vac, 30 kW, 3 MPPT, IEC, with WiFi/AFCI | GT3-30KT1R11002 | KES 143,000.00 | KES 105,000.00 | 0% |
| Grid-tied inverter, 380/400 Vac, 50 kW, 4 MPPT, IEC, with WiFi/AFCI | GT3-50KQ1R11002 | KES 235,000.00 | KES 180,000.00 | 0% |
| Grid-tied inverter, 380/400 Vac, 60 kW, 4 MPPT, IEC, with WiFi/AFCI | GT3-60KQ1R11002 | KES 240,000.00 | KES 185,000.00 | 0% |
| Grid-tied inverter, 380/400/415 Vac, 125 kW, 10 MPPT, IEC, with WiFi/AFCI | GT3-125K-1R11002 | KES 508,000.00 | KES 420,000.00 | 0% |
| Hybrid inverter, 380/400/415 Vac, 15.0 kW, with WiFi/meter, EU version, AFCI, non-parallelable (off-grid), G1 | HP3-15KT2R11002 | KES 225,000.00 | KES 215,000.00 | 0% |
| Hybrid inverter, 380/400/415 Vac, 15.0 kW, EU version, parallelable, G2 | HP3-15KT2R12002 | KES 225,000.00 | KES 215,000.00 | 0% |
| Hybrid inverter, 380/400/415 Vac, 30.0 kW, Afro-Asian-Latin version, parallelable (6 pcs) | HP3-30KT2R13001 | KES 390,000.00 | KES 350,000.00 | 0% |

Note: Ursulla Jeruto quoted Amos the HP3-30 kW at KES 330,000 on WhatsApp (18 Nov 2026, "Black November" offer) — **below** both the EPC price (KES 390,000) and the distributor price (KES 350,000) in this pricelist. Use the quoted price for that job, not the pricelist figure, and confirm with her before quoting it to a client.

### 12.3 Livoltek batteries and integrated systems

| Product (as in PDF) | Product ID | EPC price KES | Distributor price KES | VAT |
|---|---|---|---|---|
| LV Li-ion battery, 2.4 kWh, 24 V, 100 Ah, IP54 | BLF-24100R11001 | KES 36,000.00 | KES 32,000.00 | 0% |
| LV Li-ion battery, 5.12 kWh, 51.2 V, 100 Ah, IP21 | BLF-B51100R29001 | KES 85,000.00 | KES 80,000.00 | 0% |
| LV Li-ion battery, 5.12 kWh, 51.2 V, 100 Ah, IP21 — special offer for Hyper 5000 only | BLF-B51100R29001 | KES 90,000.00 | KES 70,000.00 | 0% |
| Homcellar series 16 kWh battery, 51.2 V, 314 Ah, IP21, with LED | HC-16-E1R12001 | KES 220,000.00 | KES 210,000.00 | 0% |
| Control Box Generation 3 (for 60 kWh HV battery) | BHF-C04ZYR12003 | KES 80,000.00 | KES 80,000.00 | 16% |
| HV Li-ion battery pack, white, 5.12 kWh, 51.2 V, 100 Ah, IP20, includes a rack, Gen 3 | BHF-B51100R31002 | KES 95,000.00 | KES 90,000.00 | 0% |
| Lumin Block H Series — C&I solar-storage integrated cabinet, 60 kW / 120 kWh, 380/400/415 V, IP55 | BES-H60X120R11001 | KES 3,000,000.00 | KES 2,900,000.00 | 0% |
| Accessory pack for single BESS 60 kW / 120 kWh (meter, CT, communication dongle) | HP3-HX-PMR11001 | KES 5,000.00 | KES 5,000.00 | 16% |
| IEMS for Lumin Block parallel (HEM100, 16-port switch, DTSU208 meter) | HXEM2000R10002 | KES 200,000.00 | KES 195,000.00 | 16% |
| Datalogger — PowerScope | HXEDE081R10002 | KES 122,000.00 | KES 122,000.00 | 16% |
| Middle Cover (Hyper 5000 accessory) | AC1-AIOR11001 | KES 8,000.00 | KES 7,000.00 | 16% |

The Livoltek file also lists DC/AC EV chargers (30–240 kW DC, 7.3–22 kW AC, KES 23,000–1,800,000 EPC) and accessories (DC/AC combiner boxes, changeover switch, SPDs, breakers, mounting clamps/feet — KES 15–8,000 EPC). Those are not reproduced in full here; see the original PDF.

## 13. Notes for building the BoQ / catalogue in the sizing app

1. **Panels:** the GX file gives no panel price. Use the Livoltek panel prices above (TW 625 W / Renesola 610 W at KES 16/W EPC) until a GX panel pricelist is supplied, and label the panel source in the BoQ.
2. **Which GX price?** Retail vs Reseller (15% apart) is a business decision for Amos — the extract does not choose. A client-facing BoQ normally starts from the price Amos actually pays (Reseller) plus his margin, or from Retail; mixing the two columns in one BoQ would double-count the discount.
3. **VAT in the BoQ total:** because the PDF mixes VAT Exempt and VAT Inclusive tables, the BoQ must carry the VAT status per line (given in the tables above) and must not apply a blanket 16% to the total.
4. **Inverter selection:** the app's Step 6 sizes a continuous kW rating and steps up to a standard size. The GX hybrid list that matches it directly is Sunsynk (5.5–80 kW) and ATESS HPS TL (15–125 kW) and HPS (30–150 kW); Victron EasySolar tops out at 5 kVA and Multi RS Solar at 6 kVA, so they only fit small systems. Sunsynk 20 kW HV 3-phase (reseller Ksh260,890.50) cross-checks exactly with the price Vincent gave Amos by WhatsApp text on 7 Nov 2026.
5. **Batteries:** the app sizes a kWh bank and rounds up to 5.12 kWh units. GX has no 5.12 kWh Freedom Won unit; the ATESS Enerstack100 HV module is exactly 5.12 kWh (Ksh113,041.50 reseller). The ATESS complete kits (30–241 kWh) and Freedom Won LiTE Home/Business (5–60 kWh) are the alternative for larger banks — they are priced as complete systems, not per module, so the BoQ must not also add the individual modules for the same bank.
6. **Mounting:** use the per-Wp rates in §6.1 for a BoQ priced by array size (e.g. 43.40 kWp pitched roof, 1–99 kWp: 43,400 × Ksh12.06 = Ksh523,404 retail, or × Ksh10.25 = Ksh444,850 reseller), or the parts list in §6.2 — not both.
7. **Validity:** GX prices are valid from 1 Oct 2026; the Livoltek sheet is W4, September 2026. Both should be re-checked with the supplier before a client quote is issued, and the extract should be re-run when a new pricelist arrives.

