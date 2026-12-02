import { computeLevers } from "./model";
import type {
  Package, PackageAdjustment, PackageConflict, PackageResult, StudioState,
} from "./types";

/** Documented overlaps only — nothing here invents an interaction not in the framework. */
export const CONFLICT_RULES: Array<{ codes: string[]; severity: PackageConflict["severity"]; reason: string }> = [
  {
    codes: ["3a"], severity: "blocked",
    reason: "3a is folded into 1c/5a in the drill analysis — quantify it once to avoid double counting (§5.4)",
  },
  {
    codes: ["6b", "5b"], severity: "warning",
    reason: "5b is a portfolio overlay on 6b — treat it as revenue upside, not a separate lever (§5.4, §6.5)",
  },
  {
    codes: ["1a", "1b"], severity: "warning",
    reason: "Assign recycling yield loss to exactly one of 1a/1b (§8.3)",
  },
];

export function detectConflicts(codes: string[]): PackageConflict[] {
  const selected = new Set(codes);
  return CONFLICT_RULES
    .filter((rule) => rule.codes.every((c) => selected.has(c)))
    .map(({ codes: ruleCodes, severity, reason }) => ({ codes: ruleCodes, severity, reason }));
}

interface InteractionRule {
  id: string;
  label: string;
  requires: string[];
  target: string;
  factor: (state: StudioState) => number;
  reason: string;
}

/** Package-level cross-effects, listed explicitly so they can be shown and exported. */
export const INTERACTION_RULES: InteractionRule[] = [
  {
    id: "durability-x-closed-loop",
    label: "Durability reduces returns (1b)",
    requires: ["7c", "1b"],
    target: "1b",
    factor: (s) => -Math.min(1, Math.max(0, s.params.life_ext_durability)),
    reason: "Longer life means fewer units return to the closed loop — 1b kg scaled by the life-extension factor (§8.1).",
  },
  {
    id: "leasing-x-over-production",
    label: "Leasing raises utilization (8a)",
    requires: ["6b", "8a"],
    target: "8a",
    factor: (s) => Math.max(0, s.params.leasing_uplift - 1),
    reason: "Leased units deliver more service each, so fewer units are needed — 8a kg increased by the utilization uplift (§6.2).",
  },
];

/**
 * Quantify a mutually exclusive programme: sum of its levers plus named adjustments.
 * Never changes the underlying levers or the base curve.
 */
export function computePackage(state: StudioState, pkg: Package): PackageResult {
  const { levers } = computeLevers(state);
  const byCode = new Map(levers.map((l) => [l.code, l]));
  const selected = new Set(pkg.leverCodes);
  const chosen = levers.filter((l) => selected.has(l.code) && l.included);

  let kg = chosen.reduce((sum, l) => sum + l.kg, 0);
  let costEurPer1000 = chosen.reduce((sum, l) => sum + l.costEurPer1000, 0);
  let co2eKg = chosen.reduce((sum, l) => sum + l.co2eKg, 0);
  const adjustments: PackageAdjustment[] = [];

  for (const rule of INTERACTION_RULES) {
    if (!rule.requires.every((c) => selected.has(c))) continue;
    const lever = byCode.get(rule.target);
    if (!lever || !lever.included) continue;
    const factor = rule.factor(state);
    if (factor === 0) continue;

    const deltaKg = lever.kg * factor;
    kg += deltaKg;
    // Re-derive money and CO₂ at the lever's current rate so the adjustment stays visible and consistent.
    costEurPer1000 += deltaKg * (lever.eurPerKg ?? 0);
    co2eKg += deltaKg * state.inputs.co2eFactor;
    adjustments.push({ label: rule.label, deltaKg, reason: rule.reason });
  }

  return { kg, costEurPer1000, co2eKg, conflicts: detectConflicts(pkg.leverCodes), adjustments };
}
