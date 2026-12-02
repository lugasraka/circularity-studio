import { describe, expect, it } from "vitest";
import { drillDefaults } from "./defaults";
import { buildActionsCsv, buildDecisionMemo } from "./exporters";

describe("decision memo and action exports", () => {
  it("wraps the ask, metadata, evidence and sign-off in one memo", () => {
    const state = drillDefaults();
    const memo = buildDecisionMemo(state);
    expect(memo).toContain("# Decision memo —");
    expect(memo).toContain(state.decision.ask);
    expect(memo).toContain(state.decision.reviewDue);
    expect(memo).toContain("Leasing programme");
    expect(memo).toContain("## 7. Scenario comparison");
    expect(memo).toContain("## 8. Programmes");
    expect(memo).toContain("## Sign-off");
  });

  it("accepts an explicit programme override", () => {
    const state = drillDefaults();
    state.packages.push({ id: "p2", name: "Waste programme", leverCodes: ["4a", "4b"], note: "" });
    expect(buildDecisionMemo(state, state.packages[1])).toContain("Waste programme");
  });

  it("exports actions as CSV with escaped cells", () => {
    const state = drillDefaults();
    state.actions.push({
      id: "a1", title: 'Owner "review", sign-off', owner: "Raka", dueDate: "2027-01-01",
      status: "todo", leverCode: "6b", packageId: "leasing-programme", note: "pilot",
    });
    const csv = buildActionsCsv(state);
    expect(csv).toContain("title,owner,dueDate,status,lever,package,note");
    expect(csv).toContain('"Owner ""review"", sign-off"');
    expect(csv).toContain('"6b"');
    expect(buildDecisionMemo(state)).toContain('Owner "review", sign-off');
  });
});
