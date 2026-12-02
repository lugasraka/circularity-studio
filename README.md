<p align="center"><img src="docs/assets/logo-mark.png" width="72" alt="Circularity Studio — a broken loop"></p>

Live: <https://circularity-studio.vercel.app/> · ![CI](https://github.com/lugasraka/circularity-studio/actions/workflows/ci.yml/badge.svg)

# Circularity Studio

A decision framework for circularity levers on products, plus a web app that applies it end to end.

The method decomposes any product into virgin material per unit of service: `VM/US = (VM/TM) × (TM/P) × (P/US)`. Each factor maps to one lever family: recirculation, materials efficiency, and circular business models, with 20 sub-levers in total. For each applicable lever the app calculates kg avoided and cost per kg of virgin material avoided, then plots a Circularity Cost Curve with kg avoided on the horizontal axis and EUR per kg on the vertical, sorted cheapest first. Change an input and the whole page recomputes in the browser.

All values shown are illustrative. Two worked presets ship: a cordless drill and an ergonomic office chair. Replace the example data before using the results to make decisions.

## The method in one picture

```mermaid
flowchart LR
    VMUS["VM / US<br/>virgin per unit<br/>of service"] --> F1["Factor 1<br/>VM / TM = 0.90<br/><br/>I · Materials recirculation<br/>levers 1a–3b"]
    VMUS --> F2["Factor 2<br/>TM / P = 1.08<br/><br/>II · Materials efficiency<br/>levers 4a–5c"]
    VMUS --> F3["Factor 3<br/>P / US = 0.175<br/><br/>III · Circular business models<br/>levers 6a–8a"]
```

Multiplying the factors means a 20% improvement in each gives −48.8% overall.

## One run, seven steps

```mermaid
flowchart LR
    A["1 Profile"] --> B["2 US statement"] --> C["3 Factors"] --> D["4 Screen 20 levers"] --> E["5 Quantify kg + €"] --> F["6 Plot the curve"] --> G["7 Tier & decide"]
```

## The curve for the drill example

![Circularity Cost Curve for the drill worked example: green saving bars on the left, red cost bars on the right, cumulative kg line climbing to 525](docs/assets/ccc-drill-example.png)

Widths encode kg of virgin material avoided per 1,000 units; heights are EUR per kg avoided (negative = the lever pays for itself).

| Lever | EUR/kg | kg / 1,000 | Tier |
|---|---|---|---|
| 6b Leasing | −19.8 | 180 | 1 |
| 8a Reduce over-production | −17.5 | 95 | 1 |
| 7b Refurbish | −3.1 | 55 | 1 |
| 4b Valorize waste | −3.0 | 28 | 1 |
| 4a Reduce waste | −2.1 | 22 | 1 |
| 5a Redesign product | −2.1 | 38 | 1 |
| 6c Reuse | −1.9 | 16 | 1 |
| 7a Repair | +14.0 | 24 | 2 |
| 7c Durability | +20.8 | 18 | 2 |
| 7d Care | +33.7 | 14 | 2 |

Σ: 525 kg avoided per 1,000 units (upper bound, since levers overlap) · −€4,469 net Δcost · 1,155 kg CO₂e. Tier 1 has ten levers to implement now. Tier 2 covers 7a/7c/7d, which need deliberate investment. Tier 3 has 2a to monitor.

The Σ row is an upper bound. The base curve excludes revenue upside (green premium and share growth). Full assumptions: `docs/circularity-decision-framework.md` §5.

## What's new in the web app

The app is a static export with no backend.

- Presets: switch between drill and chair in the header or on Profile (`web/lib/fixtures/{drill,chair}.json`, `web/lib/defaults.ts`).
- Currency: set EUR or USD once on Profile; the curve, tables and exports follow.
- Summary strip (`web/components/SummaryBar.tsx`) keeps VM/US, kg avoided, Δcost, CO₂e and tier counts on every page.
- Decision page (`web/app/decision/page.tsx`) generates an executive one-pager with print/PDF and Markdown or Excel export.
- Curve extras: confidence encoding (Low shows a faded hatched bar), material-flow and € waterfall charts (`MaterialFlow.tsx`, `CostWaterfall.tsx`).
- Quantify splits Impact (kg) from Effort (€, confidence, basis), with input validation, share links, JSON import/export and a package builder for mutually exclusive bundles.
- Sensitivity: a ±20% tornado over all 16 model parameters (`web/lib/sensitivity.ts`, `TornadoChart.tsx`), plus four named scenarios (Base, Conservative, Scale-up, Regulatory push) from §6.4 (`web/lib/scenarios.ts`, `ScenarioTable.tsx`).
- Revenue overlay: add upside items on Decision (green premium, share gain, avoided fees) to see an adjusted €/kg and tier-flip preview. This stays separate from the base curve (`web/lib/overlay.ts`, `OverlayPanel.tsx`, §5.7).
- Named packages replace the upper-bound Σ with investable programmes. Conflict rules and interaction adjustments (durability × closed loop, leasing × over-production) are shown explicitly, with side-by-side comparison and share-link persistence (`web/lib/packages.ts`, `PackageBuilder.tsx`, §8.1).
- Decision to action: a sponsor-ready memo, review date and action tracker with owner, due date and status, plus CSV export and an annual-review reminder (`web/app/actions/page.tsx`, `exporters.ts`, §7 and §8.4). The Decision page shows an inline SVG of the curve on screen and in print/PDF, with a link to the interactive version.
- Data quality: the curve narrative is generated from the current run; inputs carry provenance, a readiness chip and a ranked "measure these first" list (`web/lib/narrative.ts`, `readiness.ts`, `DataGaps.tsx`).
- Glossary tooltips (`web/components/Glossary.tsx`) explain VM/TM, P/US, cohort, EBIT and upper bound.

## What's here

- `docs/circularity-decision-framework.md`: the written method (identity, taxonomy, CCC variants, worked examples)
- `web/`: Circularity Studio, a Next.js web app (static export, no backend)
- `templates/circularity-cost-curve-template.xlsx`: the same method as a spreadsheet template
- `tools/`: Python generators `export_drill_fixture.py`, `build_ccc_template.py`, `render_ccc.py`
- `fixtures/drill.json`: the worked example as a golden fixture for parity tests
- `web/lib/fixtures/chair.json`: second illustrative preset (chair, 11.4 kg, 10-yr US)

## Quick start

```sh
cd web
npm install
npm run dev    # http://localhost:3000
npm test       # parity tests against fixtures/drill.json
npm run build  # static export to web/out/
```

Share a session: Quantify → Copy link / JSON. The link encodes the full state in the URL hash.

## Regenerating artifacts

```sh
python tools/export_drill_fixture.py   # fixtures/drill.json + web/lib/fixtures/drill.json
python tools/build_ccc_template.py     # templates/circularity-cost-curve-template.xlsx
python tools/render_ccc.py             # docs/assets/ccc-drill-example.png
```
