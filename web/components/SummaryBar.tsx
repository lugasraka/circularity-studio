"use client";

import { useStudio } from "@/lib/AppContext";
import { dataReadiness } from "@/lib/readiness";
import { formatNumber } from "@/lib/format";
import { GlossaryTip } from "./Glossary";

export function SummaryBar() {
  const { factors, summary, state } = useStudio();
  const readiness = dataReadiness(state);
  const currency = state.inputs.displayCurrency ?? "EUR";
  const sym = currency === "EUR" ? "€" : "$";
  const fx = state.inputs.fxUsdEur || 1;
  const toDisplay = (eur: number) => (currency === "EUR" ? eur : eur / fx);

  const kg = summary.includedKg;
  const cost = toDisplay(summary.includedCostEur);
  const co2 = summary.includedCo2eKg;

  const tiers: Array<[string, number, string]> = [
    ["T1", summary.tier1Count, "bg-save"],
    ["T2", summary.tier2Count, "bg-amber"],
    ["T3", summary.tier3Count, "bg-steel4"],
  ];

  return (
    <div className="no-print border-b border-line bg-white">
      <div className="mx-auto flex max-w-7xl flex-wrap items-baseline gap-x-6 gap-y-1 px-4 py-2.5 sm:px-6">
        <span className="flex items-baseline gap-2">
          <span className="text-[10px] font-bold uppercase tracking-[0.14em] text-steel4">
            <GlossaryTip term="VM/US">VM/US</GlossaryTip>
          </span>
          <span className="kpi font-display text-lg font-semibold leading-none text-ink">
            {factors.vmUsPerYear.toFixed(3)}
            <span className="ml-1 font-sans text-[11px] font-normal text-steel4">kg/yr</span>
          </span>
        </span>
        <span className="flex items-baseline gap-1.5">
          <span className="kpi text-sm font-bold text-ink">{kg.toFixed(0)} kg</span>
          <span className="hidden text-[12px] text-steel2 sm:inline">
            avoided · <GlossaryTip term="upper bound">upper bound</GlossaryTip>
          </span>
        </span>
        <span className={`kpi text-base font-bold ${cost < 0 ? "text-save" : "text-cost"}`}>
          {cost < 0 ? "−" : ""}
          {sym}
          {formatNumber(Math.abs(cost))}
        </span>
        <span className="kpi hidden text-[12px] text-steel2 md:inline">
          {co2.toFixed(0)} kg CO₂e
        </span>
        <span className="flex items-center gap-3">
          {tiers.map(([label, count, dot]) => (
            <span key={label} className="flex items-center gap-1.5 text-[12px] font-semibold text-ink">
              <span className={`h-2 w-2 rounded-full ${dot}`} aria-hidden />
              <span className="kpi">
                {label} {count}
              </span>
            </span>
          ))}
        </span>
        <span className="hidden text-[12px] text-steel2 lg:inline" title="Inputs backed by measured or cited data">
          Data readiness{" "}
          <strong className="kpi text-ink">
            {readiness.solid}/{readiness.total}
          </strong>
        </span>
        {state.decision?.reviewDue && (
          <span className="hidden text-[12px] text-steel2 md:inline" title="Annual review date (§8.4)">
            Review <span className="kpi font-semibold text-ink">{state.decision.reviewDue}</span>
          </span>
        )}
        <span className="ml-auto hidden text-[11px] text-steel4 sm:inline">
          Per {formatNumber(state.inputs.cohortSize)} units · {sym} = {currency}
        </span>
      </div>
    </div>
  );
}
