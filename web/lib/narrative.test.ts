import { describe, expect, it } from "vitest";
import { chairDefaults, drillDefaults } from "./defaults";
import { computeLevers, sortLevers, summarize } from "./model";
import { buildCurveNarrative } from "./narrative";
import type { Gates, StudioState } from "./types";

function render(state: StudioState, currency: "EUR" | "USD" = "EUR") {
  const { levers } = computeLevers(state);
  const sorted = sortLevers(levers);
  return buildCurveNarrative(sorted, summarize(levers), currency, state.inputs.fxUsdEur);
}

describe("curve narrative — generated from the current run", () => {
  it("describes the drill with its own levers, without hardcoded drill numbers", () => {
    const text = render(drillDefaults());
    expect(text.belowZero).toContain("6b Leasing");
    expect(text.belowZero).toContain("8a Reduce over-production");
    expect(text.aboveZero).toContain("7a Repair");

    // The quoted €/kg must follow the data, not a literal in the component.
    const changed = drillDefaults();
    changed.costs["6b"] = -5000;
    const changedText = render(changed);
    expect(changedText.belowZero).toMatch(/−€27\.\d\/kg/);
    expect(changedText.belowZero).not.toContain("−€19.7/kg");
  });

  it("describes the chair with its own widest saving lever", () => {
    const state = chairDefaults();
    const { levers } = computeLevers(state);
    const sorted = sortLevers(levers);
    const widest = sorted
      .filter((l) => l.included && (l.eurPerKg ?? 0) < 0)
      .sort((a, b) => b.kg - a.kg)[0];
    expect(widest).toBeDefined();
    const text = render(state);
    expect(text.belowZero).toContain(`${widest.code} ${widest.name}`);
    expect(text.belowZero).toContain("kg");
  });

  it("handles a run with no saving levers", () => {
    const state = drillDefaults();
    const costs: Record<string, number> = {};
    for (const code of Object.keys(state.costs)) costs[code] = 1000;
    const text = render({ ...state, costs });
    expect(text.belowZero).toContain("No screened-in lever is below zero");
    expect(text.aboveZero).not.toContain("No screened-in lever");
  });

  it("handles a run with nothing screened in", () => {
    const state = drillDefaults();
    const gates: Record<string, Gates> = {};
    for (const code of Object.keys(state.gates)) gates[code] = [false, false, false];
    const text = render({ ...state, gates });
    expect(text.belowZero).toContain("No screened-in lever is below zero");
    expect(text.aboveZero).toContain("Every screened-in lever is below zero");
  });

  it("uses the display currency for the amounts it quotes", () => {
    const eur = render(drillDefaults(), "EUR");
    const usd = render(drillDefaults(), "USD");
    expect(eur.belowZero).toContain("€");
    expect(usd.belowZero).toContain("$");
    expect(usd.belowZero).not.toContain("€");
  });
});
