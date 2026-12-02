import type { LeverComputation, StudioState, Tier } from "./types";

export interface OverlayRow {
  code: string;
  name: string;
  kg: number;
  baseCost: number;
  adjustedCost: number;
  baseEurPerKg: number | null;
  adjustedEurPerKg: number | null;
  baseTier: Tier;
  adjustedTier: Tier;
  overlayEur: number;
}

export interface OverlayResult {
  rows: OverlayRow[];
  totalEurPer1000: number;
  flippedCodes: string[];
}

const tierFor = (cost: number, kg: number): Tier => (cost < 0 ? "T1" : kg >= 10 ? "T2" : "T3");

/** Revenue upside attributed to one lever. Zero unless the overlay is explicitly enabled. */
export function overlayFor(code: string, state: StudioState): number {
  if (!state.overlay?.enabled) return 0;
  return state.overlay.items
    .filter((item) => item.appliesTo.includes(code))
    .reduce((sum, item) => sum + item.amountEurPer1000, 0);
}

/**
 * Parallel view of the curve. Never writes to levers, summary or model.ts —
 * the base curve stays exactly as the framework §4.4 / §5.7 require.
 */
export function computeOverlay(state: StudioState, levers: LeverComputation[]): OverlayResult {
  const rows: OverlayRow[] = levers
    .filter((l) => l.included)
    .map((l) => {
      const overlayEur = overlayFor(l.code, state);
      const adjustedCost = l.costEurPer1000 - overlayEur;
      return {
        code: l.code,
        name: l.name,
        kg: l.kg,
        baseCost: l.costEurPer1000,
        adjustedCost,
        baseEurPerKg: l.eurPerKg,
        adjustedEurPerKg: l.kg > 0 ? adjustedCost / l.kg : null,
        baseTier: l.tier,
        adjustedTier: tierFor(adjustedCost, l.kg),
        overlayEur,
      };
    });

  return {
    rows,
    totalEurPer1000: rows.reduce((sum, row) => sum + row.adjustedCost, 0),
    flippedCodes: rows
      .filter((row) => row.baseTier !== "T1" && row.adjustedTier === "T1")
      .map((row) => row.code),
  };
}
