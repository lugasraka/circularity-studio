import { describe, expect, it } from "vitest";
import { drillDefaults } from "./defaults";
import { computeLevers } from "./model";
import { dataGaps, dataReadiness, isSolid, markEdited } from "./readiness";

describe("data readiness", () => {
  it("starts at zero for an all-illustrative preset", () => {
    const r = dataReadiness(drillDefaults());
    expect(r.solid).toBe(0);
    expect(r.total).toBeGreaterThan(20);
  });

  it("counts measured and sourced values only", () => {
    const state = drillDefaults();
    state.provenance["costs.6b"] = "measured";
    state.inputs.bom[0].provenance = "sourced";
    state.provenance["costs.7a"] = "estimated";
    expect(dataReadiness(state).solid).toBe(2);
  });

  it("preserves an explicit source on edit but upgrades illustrative to estimated", () => {
    expect(markEdited("illustrative")).toBe("estimated");
    expect(markEdited(undefined)).toBe("estimated");
    expect(markEdited("measured")).toBe("measured");
    expect(isSolid("sourced")).toBe(true);
    expect(isSolid("estimated")).toBe(false);
  });

  it("ranks data gaps by money at stake", () => {
    const state = drillDefaults();
    const { levers } = computeLevers(state);
    const gaps = dataGaps(state, levers);
    expect(gaps.length).toBeGreaterThan(1);
    for (let i = 1; i < gaps.length; i += 1) {
      expect(gaps[i - 1].exposure).toBeGreaterThanOrEqual(gaps[i].exposure);
    }
  });
});
