import { describe, expect, it } from "vitest";
import { drillDefaults } from "./defaults";
import { computeLevers, summarize } from "./model";
import { BUILT_IN_SCENARIOS, allScenarios, computeScenario } from "./scenarios";
import type { Scenario } from "./types";

describe("named scenarios", () => {
  it("Base reproduces the live curve exactly", () => {
    const state = drillDefaults();
    const live = summarize(computeLevers(state).levers);
    const base = computeScenario(state, BUILT_IN_SCENARIOS[0]);
    expect(base.kg).toBeCloseTo(live.includedKg, 6);
    expect(base.costEur).toBeCloseTo(live.includedCostEur, 6);
    expect(base.co2eKg).toBeCloseTo(live.includedCo2eKg, 6);
  });

  it("built-ins produce distinct, finite results", () => {
    const state = drillDefaults();
    const results = BUILT_IN_SCENARIOS.map((s) => computeScenario(state, s));
    for (const r of results) {
      expect(Number.isFinite(r.kg)).toBe(true);
      expect(Number.isFinite(r.costEur)).toBe(true);
      expect(Number.isFinite(r.vmUs)).toBe(true);
    }
    expect(new Set(results.map((r) => r.kg)).size).toBeGreaterThan(1);
  });

  it("does not mutate the input state", () => {
    const state = drillDefaults();
    const snapshot = JSON.stringify(state.params);
    BUILT_IN_SCENARIOS.forEach((s) => computeScenario(state, s));
    expect(JSON.stringify(state.params)).toBe(snapshot);
  });

  it("includes user-saved scenarios after the four built-ins", () => {
    const state = drillDefaults();
    const custom: Scenario = { id: "custom", name: "My case", description: "", params: { return_rate: 0.3 } };
    state.scenarios.push(custom);
    expect(allScenarios(state).map((s) => s.id)).toEqual(["base", "conservative", "scale-up", "regulatory", "custom"]);
  });
});
