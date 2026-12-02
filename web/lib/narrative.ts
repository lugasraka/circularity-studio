import { fmtForCurrency } from "./exporters";
import type { LeverComputation, Summary } from "./types";

export interface CurveNarrative {
  belowZero: string;
  aboveZero: string;
}

const widestFirst = (levers: LeverComputation[]) => [...levers].sort((a, b) => b.kg - a.kg);
const label = (l: LeverComputation) => `${l.code} ${l.name}`;
const names = (levers: LeverComputation[]) => levers.map(label).join(" · ");

/**
 * Build the two "reading the curve" blurbs from the current run.
 * Nothing here is tied to the drill example — both presets and user data read correctly.
 */
export function buildCurveNarrative(
  sorted: LeverComputation[],
  summary: Summary,
  currency: "EUR" | "USD",
  fx: number,
): CurveNarrative {
  const included = sorted.filter((l) => l.included);
  const saving = widestFirst(included.filter((l) => (l.eurPerKg ?? 0) < 0));
  const investing = widestFirst(included.filter((l) => (l.eurPerKg ?? 0) >= 0));
  // Pass EUR values: fmtForCurrency applies the display currency + FX itself.
  const fmt = (eur: number) => fmtForCurrency(eur, currency, fx, 1);

  let belowZero: string;
  if (saving.length === 0) {
    belowZero = "No screened-in lever is below zero in this run. Every bar is an investment — fund it from value captured elsewhere, or revisit the applicability gates.";
  } else {
    const [first, second, ...rest] = saving;
    belowZero = `Widest green bar: ${label(first)} (${fmt(first.eurPerKg ?? 0)}/kg, ${first.kg.toFixed(0)} kg).`;
    if (second) belowZero += ` Next ${label(second)} (${fmt(second.eurPerKg ?? 0)}/kg, ${second.kg.toFixed(0)} kg).`;
    if (rest.length) belowZero += ` The rest of the negative stack — ${names(rest)} — also pays for itself.`;
    belowZero += ` Together they are the cheap end of the ${summary.includedKg.toFixed(0)} kg upper bound. Do these first.`;
  }

  let aboveZero: string;
  if (investing.length === 0) {
    aboveZero = "Every screened-in lever is below zero in this run — no strategic investment is needed to capture the curve.";
  } else {
    const [first, second, ...rest] = investing;
    const subject = second ? `${label(first)} (${fmt(first.eurPerKg ?? 0)}/kg, ${first.kg.toFixed(0)} kg) and ${label(second)}` : `${label(first)} (${fmt(first.eurPerKg ?? 0)}/kg, ${first.kg.toFixed(0)} kg)`;
    aboveZero = `${subject} ${second ? "are" : "is"} the red ${second ? "bars" : "bar"} that still matter${second ? "" : "s"}.`;
    if (rest.length) aboveZero += ` Also on the investment side: ${names(rest)}.`;
    aboveZero += " Justify them with lifetime EBIT and the deliberately excluded revenue overlay, not by pretending they save money.";
  }

  return { belowZero, aboveZero };
}
