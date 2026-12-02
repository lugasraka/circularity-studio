# AGENTS.md — `tools/`

Conventions for the Python generators in this directory. Project-wide context lives in [`../AGENTS.md`](../AGENTS.md).

## Purpose

These scripts are the **reproducible source** for all derived artifacts in the repo. Generated files are checked in, but they must never be edited by hand: change the generator, re-run it, and commit both.

| Script | Output |
|---|---|
| `export_drill_fixture.py` | `fixtures/drill.json` and `web/lib/fixtures/drill.json` |
| `build_ccc_template.py` | `templates/circularity-cost-curve-template.xlsx` |
| `render_ccc.py` | `docs/assets/ccc-drill-example.png` |

Run them from the **repo root** (they resolve paths relative to `__file__`):

```sh
python tools/export_drill_fixture.py
python tools/build_ccc_template.py
python tools/render_ccc.py
```

Dependencies: Python 3, `openpyxl` (template), `matplotlib` (chart). The fixture generator uses only the standard library.

## `export_drill_fixture.py` — golden fixture

- The app re-derives everything from the fixture's `inputs` + `params` + `gates`; the `expected` block is the **acceptance target** for the Vitest parity tests in `web/lib/model.test.ts`.
- BOM, 20 levers (with applicability gates), economic inputs and model parameters are defined as constants at the top of the script.
- After **any** change to the web model or its inputs, regenerate the fixture, then run `cd web && npm test`. Do not adjust `expected` by hand to make tests pass — fix the model or the generator.
- The fixture is mirrored into `web/lib/fixtures/drill.json` so the app can load it as a preset; keep both copies identical (the script writes both).
- All values remain illustrative — never replace them with real measurements without explicit instruction.

## `build_ccc_template.py` — Excel template

- Produces a **macro-free** workbook; every calculation is a native Excel formula over named ranges, so the spreadsheet uses the same method as the app.
- Avoid hardcoded results in live sheets. Sheet `09` intentionally holds a static answer key with PASS/FAIL checks — only that sheet may contain literal expected values.
- Cell colouring is semantic: yellow = analyst input, white = formula/calculation, blue-grey = totals/emphasis, grey = notes/answer key, pale red = screened-out lever rows. Preserve this convention when adding cells.
- The drill worked example from framework §5 is pre-filled; if method parameters change, update them here too and re-run the generator.

## `render_ccc.py` — example chart

- Renders **Variant B** of the Circularity Cost Curve from `fixtures/drill.json` (it reads `expected`, not the web app).
- Bar width = kg of virgin material avoided, bar height = EUR per kg avoided; green = saving, red = cost; the cumulative line climbs to the total kg avoided.
- The PNG is embedded in the root `README.md` and the framework doc, so re-run this script after regenerating the fixture to keep documentation and data in sync.

## Cross-cutting

- The written method (`docs/circularity-decision-framework.md`, especially §4–§6) is the specification. When in doubt, match it rather than inventing new behaviour.
- A numeric change typically requires updating: the generator, the fixture (both copies), the Excel answer key, the chart image, the docs and `README.md`, then `npm test`. Do them together.
