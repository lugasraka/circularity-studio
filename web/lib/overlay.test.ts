import { describe, expect, it } from "vitest";
import { drillDefaults } from "./defaults";
import { computeLevers } from "./model";
import { computeOverlay, overlayFor } from "./overlay";

describe("revenue overlay", () => {
  it("does nothing when switched off", () => {
    const state = drillDefaults();
    const { levers } = computeLevers(state);
    const result = computeOverlay(state, levers);
    expect(result.rows.every((r) => r.adjustedCost === r.baseCost)).toBe(true);
    expect(result.flippedCodes).toEqual([]);
    const baseTotal = levers.filter((l) => l.included).reduce((a, l) => a + l.costEurPer1000, 0);
    expect(result.totalEurPer1000).toBeCloseTo(baseTotal, 6);
  });

  it("flips a strategic lever without mutating the base curve", () => {
    const state = drillDefaults();
    state.overlay = {
      enabled: true,
      items: [{ id: "x", label: "Test premium", amountEurPer1000: 10000, appliesTo: ["7a"], basis: "test" }],
    };
    const { levers } = computeLevers(state);
    const snapshot = levers.map((l) => `${l.code}:${l.costEurPer1000}:${l.tier}`);
    const result = computeOverlay(state, levers);

    expect(result.flippedCodes).toContain("7a");
    const row = result.rows.find((r) => r.code === "7a");
    expect(row?.baseTier).toBe("T2");
    expect(row?.adjustedTier).toBe("T1");
    expect(row?.adjustedCost).toBe(row!.baseCost - 10000);
    expect(levers.map((l) => `${l.code}:${l.costEurPer1000}:${l.tier}`)).toEqual(snapshot);
  });

  it("sums several items attributed to the same lever", () => {
    const state = drillDefaults();
    state.overlay = {
      enabled: true,
      items: [
        { id: "a", label: "A", amountEurPer1000: 100, appliesTo: ["7a"], basis: "" },
        { id: "b", label: "B", amountEurPer1000: 250, appliesTo: ["7a"], basis: "" },
      ],
    };
    expect(overlayFor("7a", state)).toBe(350);
    expect(overlayFor("7b", state)).toBe(0);
  });
});
