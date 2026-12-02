import { describe, expect, it } from "vitest";
import fixture from "./fixtures/drill.json";
import { drillDefaults } from "./defaults";
import { computePackage, detectConflicts } from "./packages";
import type { Package } from "./types";

const codes = ["6b", "7b", "7d", "1b"];
const expectedKg = (fixture.expected.leverKg as Record<string, number>);
const expectedCost = (code: string) => fixture.levers.find((l) => l.code === code)!.costEurPer1000;

const example: Package = { id: "p1", name: "Leasing programme", leverCodes: codes, note: "framework §8.1" };

describe("packages", () => {
  it("reproduces the framework's leasing programme exactly", () => {
    const state = drillDefaults();
    const result = computePackage(state, example);
    expect(result.kg).toBeCloseTo(codes.reduce((a, c) => a + expectedKg[c], 0), 6);
    expect(result.costEurPer1000).toBeCloseTo(codes.reduce((a, c) => a + expectedCost(c), 0), 6);
    expect(result.adjustments).toEqual([]);
    expect(result.conflicts).toEqual([]);
  });

  it("lists both interaction adjustments and re-derives their money and CO₂e", () => {
    const state = drillDefaults();
    const pkg: Package = { ...example, id: "p2", leverCodes: ["6b", "8a", "7c", "1b"] };
    const result = computePackage(state, pkg);
    expect(result.adjustments).toHaveLength(2);

    const leasing = result.adjustments.find((a) => a.label.includes("Leasing"));
    const durability = result.adjustments.find((a) => a.label.includes("Durability"));
    expect(leasing!.deltaKg).toBeGreaterThan(0);
    expect(durability!.deltaKg).toBeLessThan(0);

    const baseKg = ["6b", "8a", "7c", "1b"].reduce((a, c) => a + expectedKg[c], 0);
    expect(result.kg).toBeGreaterThan(baseKg);
    expect(result.co2eKg).toBeCloseTo(result.kg * state.inputs.co2eFactor, 6);
  });

  it("surfaces documented conflicts with the right severity", () => {
    expect(detectConflicts(["3a", "1c"])[0].severity).toBe("blocked");
    expect(detectConflicts(["6b", "5b"])[0].severity).toBe("warning");
    expect(detectConflicts(["1a", "1b"])[0].severity).toBe("warning");
    expect(detectConflicts(["6b", "7b"])).toEqual([]);
  });

  it("does not mutate state", () => {
    const state = drillDefaults();
    const snapshot = JSON.stringify(state);
    computePackage(state, { ...example, leverCodes: ["6b", "8a", "7c", "1b"] });
    expect(JSON.stringify(state)).toBe(snapshot);
  });
});
