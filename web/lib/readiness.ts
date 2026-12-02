import type { LeverComputation, Provenance, StudioState } from "./types";

export const PROVENANCES: Provenance[] = ["illustrative", "estimated", "measured", "sourced"];

/** The five Profile "Essentials" numbers that drive the headline factors. */
export const ESSENTIAL_INPUT_KEYS = [
  "cohortSize", "serviceLifeYears", "utilizationHoursPerYear", "virginShare", "scrapRate",
] as const;

export function isSolid(p: Provenance | undefined): boolean {
  return p === "measured" || p === "sourced";
}

/** Preserve an explicit provenance; only upgrade shipped illustrative values when edited. */
export function markEdited(p: Provenance | undefined): Provenance {
  return p && p !== "illustrative" ? p : "estimated";
}

/** Count decision-relevant inputs backed by measured or cited data. */
export function dataReadiness(state: StudioState): { solid: number; total: number } {
  let solid = 0;
  const check = (p: Provenance | undefined) => { if (isSolid(p)) solid += 1; };

  for (const key of ESSENTIAL_INPUT_KEYS) check(state.provenance[`inputs.${key}`]);
  for (const code of Object.keys(state.costs)) check(state.provenance[`costs.${code}`]);
  for (const row of state.inputs.bom) check(row.provenance);

  const total = ESSENTIAL_INPUT_KEYS.length + Object.keys(state.costs).length + state.inputs.bom.length;
  return { solid, total };
}

export interface DataGap {
  code: string;
  name: string;
  exposure: number;
  reason: string;
}

/** Rank included levers whose economics could move the decision by how much money/kg they expose. */
export function dataGaps(state: StudioState, levers: LeverComputation[], limit = 5): DataGap[] {
  return levers
    .filter((l) => l.included)
    .filter((l) => {
      const p = state.provenance[`costs.${l.code}`];
      return !isSolid(p) || l.confidence !== "High";
    })
    .map((l) => {
      const p = state.provenance[`costs.${l.code}`];
      const reasons: string[] = [];
      if (!isSolid(p)) reasons.push(`Δcost is ${p ?? "estimated"}`);
      if (l.confidence !== "High") reasons.push(`confidence ${l.confidence}`);
      return {
        code: l.code,
        name: l.name,
        exposure: Math.abs(l.costEurPer1000) * l.kg,
        reason: reasons.join(" · "),
      };
    })
    .sort((a, b) => b.exposure - a.exposure)
    .slice(0, limit);
}
