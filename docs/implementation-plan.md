# Circularity Studio — Implementation Plan

**Purpose:** close the loop from *analysis* → *decision* → *action* → *review*.
**Method reference:** `docs/circularity-decision-framework.md` v1.3 (the spec; §5.7, §6.4, §7, §8.1, §8.5, §10).
**Location:** `docs/implementation-plan.md` — keep the progress tracker below updated as work lands.
**Rough sizes:** S = small, contained change; M = a few connected files; L = new page + state model work.

## Current-state corrections (verified while planning)

- There **is** already single-slot autosave (`STORAGE_KEY = "circularity-studio-state-v1"` in `web/lib/AppContext.tsx:28`). The gap is *multiple named studies + version history*, not persistence per se.
- `AppContext.tsx:67–88` re-implements URL-hash decoding inline instead of using `stateFromHash` from `web/lib/share.ts`. Clean this up when touching state hydration.
- `web/app/quantify/page.tsx:17,43–45` uses an `@ts-ignore` cast to reach `setStateDirect`. The context actually exports it — remove the cast.
- `web/app/curve/page.tsx:265–279` contains hardcoded drill copy (`6b leasing (−€19.7/kg)`, `7a repair, 7c durability, 7d care`) that is wrong for the chair preset and all user data.
- Base model outputs (525 kg / −4,469 € / 1,155 kg CO₂e for the drill) are locked by `web/lib/model.test.ts` against `fixtures/drill.json`. Phases 0–3 must **not** change base outputs.

## Progress tracker

| Phase | Scope | Size | Status | Owner | Notes / PR |
|---|---|---|---|---|---|
| 0 | Trust: dynamic narrative + data readiness | S–M | Done | | `npm test` 15/15, `npm run build` OK; parity unchanged. Lint: 4 pre-existing errors remain, no new ones |
| 1 | Revenue overlay + named scenarios | M | Done | | `npm test` 22/22, `npm run build` OK; base outputs unchanged. Framework doc bumped to v1.4; README updated |
| 2 | Named packages + comparison | M–L | Done | | `npm test` 28/28, `npm run build` OK; base outputs unchanged. Lint down to 3 pre-existing errors |
| 3 | Decision memo + action tracker | M | Done | | `npm test` 31/31, `npm run build` OK; `/actions` route generated. Manual print-to-PDF not exercised in this environment |
| 4 | Multi-study workspace + benchmarks + presets | L | Not started | | |
| 5 | Optional breadth (CO₂ factors, regulation, onboarding, tests) | L | Backlog | | |

Status values: `Not started` → `In progress` → `In review` → `Done`. Update this table and the decision log below with every commit/PR.

---

## Phase 0 — Trust before persuasion

**Goal:** nothing on screen contradicts the user's own data, and uncertainty is visible as an action.

### 0.1 Dynamic curve narrative

- Add `web/lib/narrative.ts` exporting `buildCurveNarrative(sorted: LeverComputation[], summary: Summary, currency: "EUR" | "USD", fx: number): { belowZero: string; aboveZero: string }`.
  - Derive names, codes, €/kg and kg from `sorted`; pick the widest negative lever and the widest positive lever; mention the top 2–3 by kg, not fixed codes.
  - Use `fmtForCurrency` from `web/lib/exporters.ts` for display so EUR/USD is respected.
  - Handle empty / all-negative / all-positive cases explicitly (no crash, no nonsense sentence).
- Replace the two static cards in `web/app/curve/page.tsx:265–279` with the generated text.
- Add `web/lib/narrative.test.ts`: drill and chair fixtures produce text containing their *own* lever names; changing a cost changes the quoted €/kg (proving nothing is hardcoded); assert all-positive, empty and USD cases.
- Acceptance: switching presets changes the narrative; parity tests still pass.

### 0.2 Data provenance & readiness

- In `web/lib/types.ts` add:
  ```ts
  export type Provenance = "illustrative" | "estimated" | "measured" | "sourced";
  // StudioState gains: provenance: Record<string, Provenance>
  ```
  Keys: `inputs.<field>`, `bom[i].<field>`, `costs.<code>`, `params.<key>`, `overrides.<code>`.
- `web/lib/defaults.ts`: seed all preset values as `"illustrative"`; user-entered values default to `"estimated"` on first edit.
- `web/lib/AppContext.tsx`: add `setProvenance(key, value)`; extend hydration merge in both hash/localStorage paths so older states without `provenance` inherit defaults.
- Minimal UI for the highest-leverage fields only (avoid a checkbox explosion):
  - `web/app/quantify/page.tsx` Effort view: a `Provenance` select next to each Δcost input.
  - `web/app/profile/page.tsx`: one select for the five Essentials inputs.
  - `web/app/bom/page.tsx`: one select per BOM mass row.
- `web/components/SummaryBar.tsx`: add a small chip `Data readiness: X/Y measured or sourced` (computed in a new pure helper in `web/lib/readiness.ts`).
- `web/app/decision/page.tsx`: on Tier 1 rows, show a `Verify first` badge when a lever's cost provenance is `illustrative`/`estimated` **and** confidence is `Low` or `—`. Do not change the tier itself — keep the framework's §7 rules intact.
- Add `web/components/DataGaps.tsx` (Decision page): rank levers by exposure = `|costEurPer1000| × kg` where confidence ≠ High or provenance not measured/sourced; output "Measure these first: 6b leasing, 7d care…" with the basis field from state.
- Acceptance: both presets open with readiness = 0/Y; changing a provenance to `measured` updates the chip and the gaps list; no base outputs change.

### 0.3 Small cleanups (bundle here)

- `web/lib/AppContext.tsx`: replace the inline hash decode with `stateFromHash` from `web/lib/share.ts`; keep the SSR-safe mount-only hydration.
- `web/app/quantify/page.tsx`: remove the `@ts-ignore` cast and the optional-chaining on `setStateDirect`.
- Checklist: [x] narrative [x] provenance model [x] UI selects [x] readiness chip [x] data-gaps panel [x] tests [x] docs.
- Implementation notes: BOM provenance lives on `BomComponent.provenance` (not an index-keyed map) so add/remove rows can't misalign it; `mergeState()` fills missing fields for old share links and saved states.

---

## Phase 1 — The revenue overlay and named scenarios

**Goal:** make the §5.7 decision that is currently only described in prose actually computable, without contaminating the base curve.

### 1.1 Data model (pure, additive)

In `web/lib/types.ts`:
```ts
export interface OverlayItem {
  id: string;
  label: string;
  amountEurPer1000: number;   // positive = revenue/cost avoided
  appliesTo: string[];        // lever codes, e.g. ["6b"] or ["7a","7c","7d"]
  basis: string;
}
export interface OverlayState { enabled: boolean; items: OverlayItem[] }
export interface Scenario {
  id: string;
  name: string;
  description: string;
  params: Partial<ModelParams>;
}
```
`StudioState` gains `overlay: OverlayState` and `scenarios: Scenario[]`.
`web/lib/defaults.ts`: `overlay.enabled = false`, `items = []` (do **not** pre-fill illustrative green-premium values as if they were data; offer them as an "add example" button with a visible `illustrative` tag). Scenarios start with four built-ins (below), stored as constants not in state.

### 1.2 Pure computation modules

- New `web/lib/overlay.ts`:
  - `overlayFor(code, state): number` — sum of enabled items whose `appliesTo` includes `code`.
  - `computeOverlay(state, levers): { rows: Array<{ code, baseEurPerKg, adjustedEurPerKg, baseCost, adjustedCost, baseTier, adjustedTier }>, totalEurPer1000, flippedCodes: string[] }`.
  - Adjusted cost = `costEurPer1000 - overlay`; adjusted €/kg = adjusted cost / kg; adjusted tier uses the same §7 sign rule as base. **Never mutate** `levers`, `summary`, or `model.ts`.
- New `web/lib/scenarios.ts`:
  - `BUILT_IN_SCENARIOS`: `Base` (current params), `Conservative` (return_rate 0.15, leasing_uplift 1.0, recycled_uplift low), `Scale-up` (return_rate 0.40, leasing_uplift 1.30), `Regulatory push` (recycled_uplift high, return_rate 0.40, plus a note that recycled-content mandates favour Group I). Values come from §6.4; document each in the UI.
  - `computeScenario(state, scenario)`: call `computeLevers({ ...state, params: { ...state.params, ...scenario.params } })` and return `{ kg, cost, co2e, vmUs }` via `summarize`.
  - `web/lib/scenarios.test.ts`: Base scenario equals current summary exactly; built-ins produce distinct totals; no mutation of input state.

### 1.3 UI

- New `web/components/OverlayPanel.tsx` on `web/app/decision/page.tsx`, placed after the one-pager and before the totals strip:
  - Toggle `Include revenue overlay (separate from base curve)`.
  - Add/edit/remove items: label, amount €/1,000, applies-to (multi-select of lever codes), basis text, provenance tag.
  - Table: base €/kg → adjusted €/kg, base tier → adjusted tier, with flipped rows highlighted. Clear banner: **"Base curve and the executive one-pager are unchanged. This is a deliberate overlay (§5.7)."**
- New `web/components/ScenarioTable.tsx` on `web/app/decision/page.tsx` (or Quantify next to the tornado): rows = scenarios, columns = kg avoided / Δcost / CO₂e / VM/US; Base row highlighted; one-line description per scenario from §6.4.
- Keep the existing tornado; add a link "See named scenarios" so users know the difference.

### 1.4 Exports & docs

- `web/lib/exporters.ts` → `buildMarkdownReport`: append `## 6. Revenue overlay (excluded from base)` and `## 7. Scenario comparison` sections, only when overlay is enabled / always for scenarios; reuse `computeOverlay` and `computeScenario`.
- `downloadBackFilledExcel`: leave unchanged (the template is a generated artifact; adding sheets means editing `tools/build_ccc_template.py` and regenerating — defer to Phase 5 unless requested).
- `docs/circularity-decision-framework.md`: bump to **v1.4**; in §5.7 add "implemented as an opt-in overlay in the web app (v1.4)"; in §6.4 note the named scenarios in the app; §10 add `P3` bullet; §11 add change-history row. Update root `README.md` "What's new".
- Acceptance: `npm test` passes unchanged (base outputs identical); overlay export contains the new sections; toggling overlay off restores exactly the base numbers; no `premium` string reaches `model.ts`.

Checklist: [x] types/defaults [x] overlay.ts [x] scenarios.ts [x] OverlayPanel [x] ScenarioTable [x] exports [x] doc v1.4 [x] tests.
- Implementation notes: four built-in scenarios are constants in `scenarios.ts`; `state.scenarios` holds only user-saved ones. The overlay's adjusted tier uses the same §7 rule as `model.ts` and mutates nothing.

---

## Phase 2 — Packages become the investable unit

**Goal:** replace "Σ is an upper bound" with "here are 2–3 mutually exclusive programmes and the numbers for each" (§8.1).

### 2.1 Data model

In `web/lib/types.ts`:
```ts
export interface Package {
  id: string;
  name: string;
  leverCodes: string[];
  note: string;
}
export interface PackageResult {
  kg: number; costEurPer1000: number; co2eKg: number;
  conflicts: Array<{ codes: string[]; reason: string; severity: "warning" | "blocked" }>;
  adjustments: Array<{ label: string; deltaKg: number; reason: string }>;
}
```
`StudioState` gains `packages: Package[]` and `activePackageId: string | null`. Defaults: one example package `Leasing programme` = `["6b","7b","7d","1b"]` (the framework's own example), tagged illustrative.

### 2.2 Pure logic — `web/lib/packages.ts`

- `CONFLICT_RULES` — documented overlaps only, with reasons:
  - `3a` folded into `1c`/`5a` (§5.4) → severity `blocked` if selected separately; reason "folded into 1c/5a to avoid double counting".
  - `6b` + `5b` (§5.4, §6.5) → `warning`, reason "5b is a portfolio overlay on 6b".
  - `1a` + `1b` recycling-yield attribution (§8.3) → `warning`, reason "assign yield loss to exactly one lever".
- `INTERACTION_ADJUSTMENTS` — replace the current hand-wave with explicit, listed deltas:
  - `durability × closed loop`: life extension reduces end-of-life returns → `1b` kg scaled down; use `life_ext_durability` as the documented factor.
  - `leasing × over-production`:leased units change the 8a base → adjust 8a kg by `leasing_uplift` delta, documented.
  - All adjustments must be **displayed and exported** as named assumption lines; no silent math.
- `computePackage(state, pkg): PackageResult` — `Σ levers + Σ adjustments`, cost and CO₂e similarly; conflicts surfaced, not hidden.
- `web/lib/packages.test.ts`: framework example package returns expected kg/cost from the drill fixture; conflict rules fire; adjustments are deterministic and state is not mutated.

### 2.3 UI & state

- `web/lib/AppContext.tsx`: `addPackage`, `renamePackage`, `setPackageLevers`, `deletePackage`, `setActivePackage`; hydrate/merge defaults for old states. `web/lib/share.ts` already encodes full state, so links and JSON imports carry packages automatically — add a round-trip test in `web/lib/share.test.ts`.
- Replace the chip multi-select in `web/app/decision/page.tsx:109–127` with a `PackageBuilder` section:
  - list of named packages (select / duplicate / rename / delete);
  - lever picker with conflict warnings shown inline;
  - an *Adjustments applied* list (label + Δkg + reason);
  - totals strip for the active package (kg / € / CO₂e / EBIT), with confidence and readiness caveats retained.
- New `web/components/PackageComparison.tsx`: compare up to three packages side by side; columns kg, Δcost, CO₂e, €/kg, conflicts, plus a derived `kg per € spent` ranking for positive-cost packages; highlight recommended package without hiding the tradeoff.
- Decision page copy: replace "Σ totals are an upper bound…" with "Use a package — the Σ row is an upper bound, not a plan" and keep the caveat for context.
- Acceptance: the framework example package is reproducible; no package can silently contain `3a` with `1c`; comparison table works for drill and chair.

Checklist: [x] types/defaults [x] conflict rules [x] adjustments [x] CRUD in context [x] builder UI [x] comparison UI [x] share round-trip test [x] exports.
- Implementation notes: the framework example package ships as the default; `3a` is treated as `blocked` (it is folded into 1c/5a), other overlaps are warnings. Interaction deltas re-derive cost at the lever's own €/kg and CO₂e at the input factor.

---

## Phase 3 — Decision memo and action tracker

**Goal:** the output becomes something a sponsor signs and a team executes, then revisits.

### 3.1 Data model

```ts
export interface DecisionMeta {
  ask: string;              // default from §7: "Approve Tier 1; commission Tier 2 options study"
  sponsor: string;
  owner: string;
  date: string;
  reviewDue: string;        // default: +12 months (§8.4 "revisit annually")
  signOff: boolean;
}
export interface Action {
  id: string;
  title: string;
  packageId?: string;
  leverCode?: string;
  owner: string;
  dueDate: string;
  status: "todo" | "doing" | "done";
  note: string;
}
```
`StudioState` gains `decision: DecisionMeta` and `actions: Action[]`; defaults derived from the current date and §7 ask. `AppContext.tsx`: setters for both.

### 3.2 Memo and exports

- `web/lib/exporters.ts`:
  - `buildDecisionMemo(state, pkg?)` → Markdown containing: headline, explicit ask, recommended package, tier table, overlay-adjusted view, scenario table, assumptions register (base year, FX, CO₂ factor, US, provenance counts, adjustments), screen-out list with reasons, sign-off block, review date.
  - `buildActionsCsv(state)` → `title,owner,dueDate,status,lever,package,note`.
  - Add buttons on Decision: `Decision memo (Markdown)`, `Actions (CSV)`.
- Print/PDF: generate a print-only `<img>` from `EChart.getDataURL` (same pattern as the PNG download in `web/app/curve/page.tsx:166–174`) so the chart is embedded in print output; verify `@media print` rules in `web/app/globals.css` include the one-pager, memo and chart, and hide all `.no-print` controls. Test by printing to PDF locally.

### 3.3 Action tracker UI

- New `web/app/actions/page.tsx` (route under the existing header nav): table of actions with inline owner / due date / status edits, add/delete, filter by package, and a "Review due" banner driven by `decision.reviewDue`.
- Link from Decision: "Turn package into actions" pre-fills one action per selected lever with owner blank and due date blank.
- `SiteFooter.tsx` or SummaryBar: subtle "next review: <date>" chip so the revisit loop is visible.
- Acceptance: an action created on Decision appears on `/actions`, survives reload/share link, exports to CSV; print PDF contains chart + memo + actions.

Checklist: [x] types/defaults [x] memo builder [x] CSV export [x] print embedding [x] actions page [x] navigation links [ ] manual PDF check (needs a browser — verify chart, memo and actions appear in the printed PDF).
- Implementation note: the inline SVG chart (`DecisionChart.tsx`) is visible on screen and in print, rather than relying on `EChart.getDataURL`, so the image is in the static HTML and does not depend on canvas capture at print time. The interactive ECharts view remains on `/curve`.

---

## Phase 4 — Multi-study workspace, benchmarks, more presets

- `web/lib/workspaces.ts`: `Workspace = { id, name, state: StudioState, updatedAt }`; CRUD in `localStorage` under `circularity-studio-workspaces-v1`; keep the existing single-slot key as the "last open" pointer for backward compatibility. Add `migrateState(raw)` that fills any missing top-level field (`provenance`, `overlay`, `scenarios`, `packages`, `decision`, `actions`) from defaults — essential for old share links.
- `web/app/studies/page.tsx`: list studies (name, product, VM/US, updated date), open / duplicate / rename / delete / export all as JSON; new "Blank study" starts from drill defaults with all provenance reset to `illustrative`.
- `web/components/SiteHeader.tsx`: study switcher showing current study name.
- `web/lib/benchmarks.ts`: seeded from `fixtures/drill.json` and `web/lib/fixtures/chair.json` — compare the current product's VM/US, virgin share and top lever against those two examples, clearly labelled "illustrative examples, not an industry benchmark". UI card on Curve or Method. Local only; no server, no telemetry (§8.5 "anonymized benchmark database" remains a stated future goal).
- More presets: add 3–5 category fixtures in `web/lib/fixtures/` (e.g. appliance, office furniture, packaging, B2B equipment), extend `PresetId` in `AppContext.tsx` and `defaults.ts`, keep drill canonical in the framework doc (§5 note). Each preset needs the same 20-lever code set and valid gates.
- Acceptance: old localStorage and old share links load without errors; switching studies doesn't leak state; all presets pass `npm test` sanity checks and produce non-empty curves.

---

## Phase 5 — Optional breadth (backlog)

- Per-material CO₂e factors in BOM with `co2eFactor` fallback; PCF-tool integration (§8.5).
- Regulatory watch panel: recycled-content mandates, EPR fees, right-to-repair as explicit, labelled overlay items (§8.2) — never silently in the base curve.
- Guided onboarding "Make it yours": 5-step checklist with progress, source links per input, and a "replace all illustrative values" gate before exporting a board memo.
- Playwright journey smoke test in `.github/workflows/ci.yml`: profile → BOM → levers → quantify → curve → decision → export.
- Add overlay/scenario sheets to the Excel template only if explicitly requested: edit `tools/build_ccc_template.py`, regenerate, keep the answer key in sheet `09` valid.

---

## Documentation and change protocol (how we follow along)

1. Keep this file's **Progress tracker** updated with status, owner and PR link per phase; add a row to the **Decision log** below for every design choice that changes the method or the UI contract.
2. The framework doc is the spec (§10: nothing changes without a version bump). Phase 1 introduces v1.4; later method changes require v1.5, etc. Keep `README.md` "What's new" in step.
3. After **every** phase: `cd web && npm test && npm run lint && npm run build`.
4. Base outputs must stay identical through Phases 0–3. If a change ever alters them, regenerate **all** derived artifacts per `tools/AGENTS.md`:
   ```sh
   python tools/export_drill_fixture.py
   python tools/build_ccc_template.py
   python tools/render_ccc.py
   ```
   then update framework §5 numbers, README table/image, and re-run parity tests. Never hand-edit generated files.
5. Before writing web code, read the relevant guide in `web/node_modules/next/dist/docs/` (Next.js 16). Leave `web/AGENTS.md` untouched.
6. Keep every user-facing statement true for **both** presets and user data — the failure mode in Phase 0 is the precedent to avoid.

## Decision log

| Date | Decision | Rationale |
|---|---|---|
| 2026-12-02 | Plan stored outside the repo in Plan mode; move to `docs/implementation-plan.md` after switching agents | Plan-mode file restriction |
| 2026-12-02 | Overlay and scenario math live in pure modules, not `model.ts` | Parity fixture locks base outputs; overlay must stay out of the base curve (§4.4) |
| 2026-12-02 | Confidence/provenance gates add warnings, not new tiers | Keep the §7 tier rules intact; flag "verify first" instead |
| 2026-12-02 | Package interactions are explicit listed adjustments, not silent model changes | §8.1 requires package-level quantification with visible assumptions |
| 2026-12-02 | No server / telemetry for benchmarks or workspaces | Static export, no backend; §8.5 benchmark DB is future work |
| 2026-12-02 | BOM provenance stored on the row, not keyed by index | Adding/removing BOM rows would otherwise shift provenance onto the wrong component |
| 2026-12-02 | Share links now take real priority over local autosave | Original hydration applied both updates and localStorage silently overrode the link |
| 2026-12-02 | Built-in scenarios are constants; only custom ones live in state | Keeps share links small and the four §6.4 sets stable across versions |
| 2026-12-02 | Overlay amounts are per lever they apply to | Makes attribution explicit and avoids silent division across the applies-to set |
| 2026-12-02 | Package interactions are a small explicit rule table, not changes to `model.ts` | Keeps parity intact; every delta is shown with its reason in UI and export |
| 2026-12-02 | `3a` blocks a package rather than merely warning | Framework §5.4 folds it into 1c/5a — it must not be counted twice |
| 2026-12-02 | Print chart is an inline SVG, hidden on screen | Canvas `getDataURL` only exists after ECharts mounts; the SVG is in the static HTML and prints on every page |
| 2026-12-02 | Decision memo wraps the full Markdown report with metadata | Reuses one source of truth for the evidence tables instead of duplicating them |
| 2026-12-02 | Decision SVG shown on screen as well as in print | The curve belongs on the decision page; keeping it inline avoids a second canvas and keeps PDF output reliable |

## Recommended execution order

Phase 0 → Phase 1 → Phase 2 → Phase 3, then pause and review before Phase 4. Phases 0–3 are the "drive decisions and actions" loop; Phase 4 is scale and retention.
