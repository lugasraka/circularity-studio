# Design System — Circularity Studio

Incumbent world, refined (editorial/confident). Product truth lives in `PRODUCT.md`; method truth in `docs/circularity-decision-framework.md`.

## Colour tokens (`web/app/globals.css` `@theme`)

| Token | Value | Role |
|---|---|---|
| `--color-ink` | `#0e1f38` | Primary text, headings, active states |
| `--color-steel` / `steel2` / `steel3` / `steel4` | `#1f3252` / `#2e5077` / `#43638c` / `#55688a` | Dark surfaces; secondary text ramp (tint from steel, never neutral grey) |
| `--color-paper` | `#f7f5f0` | Page ground |
| `--color-mist` / `--color-line` | `#e7e4db` / `#cdc5b0` | Hairlines inside surfaces / structural borders |
| `--color-amber` / `amber2` | `#e3b23c` / `#c99b2a` | Action & focus accent only (primary buttons, active-step rule, focus rings) — not decoration |
| `--color-save` / `savebg` | `#157347` / `#e7f4ed` | Semantic: below-zero / saving data only |
| `--color-cost` / `costbg` | `#b23a22` / `#f8e9e5` | Semantic: above-zero / cost data only |

Save/Cost values are dark enough for AA text on white/paper. Chart code duplicates these hex values (`app/curve/page.tsx`, `components/CostWaterfall.tsx`) — change tokens and chart constants together. On dark steel/ink surfaces, use tints of the same hue (e.g. `#7fd6a8` for PASS on steel), never the dark token.

## Typography

- Display: Fraunces (`--font-display`, `.h-display`, `opsz` 144, tracking −0.02em, `text-wrap: balance`).
- Sans: Inter (`--font-sans`). Body floor 16px on marketing copy; dense tool copy 12–14px with tabular numerals (`.kpi`) for all figures.
- Roles: display headline → section title (Fraunces 30–36px) → body → label (11–12px uppercase, `#3d4a5c`) → hint (`steel4`, AA on white/paper).
- Interior page head: oversized tabular step numeral (`.page-title-num`, Fraunces) beside the H1, group closed by a 2px ink rule. Steps 1–7 are real sequence information, so numerals are structural, not ornament. No eyebrow/kicker above headings. Method (non-step page) uses the same ruled heading without a numeral.

## Layout & surfaces

- One elevation declaration: 1px border (`--color-line`), radius 1rem on cards, no soft shadow. Pills reserved for small controls (buttons, chips, toggles).
- Sequence content (factors, steps) is set as ruled ledger/index rows, not same-size icon+heading+text card grids.
- Semantic callouts use full-surface tints (`bg-savebg`, `#faf0d3`), never one-sided border bars.
- Shell: solid paper header (no blur/glass). Step rail = text links with tabular numerals; active step marked by 3px amber bottom rule. `SummaryBar` is a white ledger strip: Fraunces VM/US figure, tabular kg/Δ€/CO₂e, tier dots (Save/Amber/Steel4).
- Charts: Inter axis type via shared `FONT_STACK`, axis labels `--color-steel4`-equivalent `#55606e`, zero line ink 1.6px. Confidence encodes by opacity (High 100 / Medium 80 / Low 45 + dashed ink stroke).

## Interaction

- `:focus-visible` = 2px ink outline, 2px offset, everywhere. Fields: ink border + amber 45% ring on focus, amber caret.
- Buttons change colour on hover only (no translate motion).
- Print: Decision one-pager rules in `globals.css` `@media print` (hide header/footer/nav, flat cards) must keep working.

## Voice in UI

Direct, quantitative, honest about bounds: label upper bounds, separate base curve from revenue overlay, name the action on controls ("Chair example" not "Drill ▾").
