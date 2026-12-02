import { computeFactors, computeLevers, summarize } from "./model";
import type { Scenario, StudioState } from "./types";

/** Named sensitivities from framework §6.4. Built-ins are constants; users can add their own to state. */
export const BUILT_IN_SCENARIOS: Scenario[] = [
  {
    id: "base",
    name: "Base",
    description: "Current parameters — the live curve.",
    params: {},
  },
  {
    id: "conservative",
    name: "Conservative",
    description: "Return rate 15%, leasing utilization 1.0×, lower recyclate uplift (§6.4).",
    params: { return_rate: 0.15, leasing_uplift: 1.0, recycled_uplift: 0.002, closed_loop_yield: 0.015 },
  },
  {
    id: "scale-up",
    name: "Scale-up",
    description: "Return rate 40%, leasing utilization 1.3×, stronger refurbishment (§6.4).",
    params: { return_rate: 0.4, leasing_uplift: 1.3, closed_loop_yield: 0.04, refurb_share: 0.06 },
  },
  {
    id: "regulatory",
    name: "Regulatory push",
    description: "Recycled-content mandates and high return rates favour Group I (§8.2).",
    params: { return_rate: 0.4, recycled_uplift: 0.012, recyc_design_uplift: 1.0, closed_loop_yield: 0.04 },
  },
];

export interface ScenarioResult {
  id: string;
  name: string;
  description: string;
  kg: number;
  costEur: number;
  co2eKg: number;
  vmUs: number;
}

export function allScenarios(state: StudioState): Scenario[] {
  return [...BUILT_IN_SCENARIOS, ...state.scenarios];
}

/** Re-run the full model with a scenario's parameter overrides; input state is never mutated. */
export function computeScenario(state: StudioState, scenario: Scenario): ScenarioResult {
  const next: StudioState = { ...state, params: { ...state.params, ...scenario.params } };
  const { levers } = computeLevers(next);
  const s = summarize(levers);
  const f = computeFactors(next.inputs);
  return {
    id: scenario.id,
    name: scenario.name,
    description: scenario.description,
    kg: s.includedKg,
    costEur: s.includedCostEur,
    co2eKg: s.includedCo2eKg,
    vmUs: f.vmUsPerYear,
  };
}
