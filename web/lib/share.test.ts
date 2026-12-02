import { describe, expect, it } from "vitest";
import { drillDefaults } from "./defaults";
import { exportStateJson, importStateJson, stateFromHash, stateToUrl } from "./share";

describe("share links and JSON export", () => {
  it("round-trips packages and the active package through a URL hash", () => {
    const state = drillDefaults();
    state.packages.push({ id: "p2", name: "Second programme", leverCodes: ["4a"], note: "pilot" });
    state.activePackageId = "p2";
    const url = stateToUrl(state, "https://example.test/decision");
    const hash = url.slice(url.indexOf("#"));
    const restored = stateFromHash(hash);
    expect(restored?.packages).toEqual(state.packages);
    expect(restored?.activePackageId).toBe("p2");
  });

  it("round-trips overlay and provenance through JSON", () => {
    const state = drillDefaults();
    state.overlay = {
      enabled: true,
      items: [{ id: "x", label: "Premium", amountEurPer1000: 100, appliesTo: ["6b"], basis: "survey" }],
    };
    state.provenance["costs.6b"] = "measured";
    const restored = importStateJson(exportStateJson(state));
    expect(restored.overlay).toEqual(state.overlay);
    expect(restored.provenance["costs.6b"]).toBe("measured");
  });
});
