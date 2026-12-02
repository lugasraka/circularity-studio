# AGENTS.md — Circularity Studio

Project-wide guidance for agents working in this repository.
For `web/`-specific notes, see [`web/AGENTS.md`](web/AGENTS.md).
For Python generator conventions, see [`tools/AGENTS.md`](tools/AGENTS.md).

## What this project is

A reusable decision framework for circularity levers on products, plus a web app that applies it end to end. The framework decomposes virgin material per unit of service:

```text
VM / US = (VM / TM) × (TM / P) × (P / US)
```

The three factors map to 20 sub-levers in three families: I. Materials recirculation, II. Materials efficiency, III. Circular business models. Each applicable lever is quantified in kg of virgin material avoided and cost per kg avoided, then plotted as a Circularity Cost Curve (bar width = kg avoided, height = EUR/kg, negative = saving) with tiers for decision-making.

**All quantitative values in this repo are illustrative worked examples.** They are placeholders for prioritisation/screening, not LCA or certification results. Do not present them as measured data.

Live app: <https://circularity-studio.vercel.app/>

## Repository layout

| Path | Contents |
|---|---|
| `docs/circularity-decision-framework.md` | The written method (v1.3) — **source of truth** for the model and the Excel template |
| `docs/assets/` | Generated figures, incl. `ccc-drill-example.png` |
| `web/` | Next.js web app: static export, no backend |
| `templates/circularity-cost-curve-template.xlsx` | Same method as a spreadsheet template |
| `tools/` | Python generators for the derived artifacts |
| `fixtures/drill.json` | Golden fixture for the drill worked example (parity tests) |

## Web app (`web/`)

- Stack: **Next.js 16.4.6**, React 19, Tailwind CSS 4, ECharts 6, xlsx, Lucide icons, Vitest.
- Pages under `web/app/`: `profile`, `bom`, `levers`, `quantify`, `curve`, `decision`, `method`.
- Core logic lives in `web/lib/` (`model.ts`, `levers.ts`, `types.ts`, `sensitivity.ts`, `exporters.ts`, `share.ts`, `validation.ts`, `defaults.ts`); state in `AppContext.tsx`.
- Two presets exist — cordless drill (`fixtures/drill.json`, mirrored into `web/lib/fixtures/drill.json`) and ergonomic chair (`web/lib/fixtures/chair.json`). Keep both consistent with the model.
- Currency is a **single global choice** (EUR/USD) set in Profile; all curves, tables and exports follow it.
- Sessions are shareable: the full state is encoded in the URL hash (Quantify → Copy link / JSON).
- Builds are static exports to `web/out/`.

## Common commands

Run from the repo root unless noted:

```sh
cd web
npm install
npm run dev          # http://localhost:3000
npm test             # parity tests against fixtures/drill.json
npm run lint
npm run build        # static export to web/out/
```

Regenerate derived artifacts (see `tools/AGENTS.md`):

```sh
python tools/export_drill_fixture.py   # fixtures/drill.json + web/lib/fixtures/drill.json
python tools/build_ccc_template.py     # templates/circularity-cost-curve-template.xlsx
python tools/render_ccc.py             # docs/assets/ccc-drill-example.png
```

## Rules and gotchas

1. **This is Next.js 16**, which has breaking changes relative to older versions. Before writing web code, read the relevant guide in `web/node_modules/next/dist/docs/`. Heed deprecation notices; do not assume APIs from training data.
2. **`web/AGENTS.md` is generated and re-added by `next dev`.** Leave it intact; removing it from a diff only recreates an uncommitted change. Do not copy its warning block into this file.
3. **The framework doc is the spec.** Sections 4 and 6 of `docs/circularity-decision-framework.md` are the source of truth for the curve and the model; Section 5 is the drill worked example. Keep code, fixture, spreadsheet and docs in sync when changing the method.
4. **Never hand-edit generated artifacts.** Change the generator in `tools/` and re-run it instead.
5. **Parity is enforced by tests.** After changing the web model, regenerate the fixture and run `npm test`; the fixture's `expected` block is the acceptance target.
6. Outputs are consumed by both the app and the documentation — changing a number affects the README, the chart image, the spreadsheet answer key, and the fixture simultaneously. Check all of them.
