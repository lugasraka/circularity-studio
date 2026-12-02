"use client";

import { useStudio } from "@/lib/AppContext";
import { dataGaps } from "@/lib/readiness";

/** Turns low confidence / unsourced costs into a prioritised measurement list. */
export function DataGaps() {
  const { state, levers } = useStudio();
  const gaps = dataGaps(state, levers);
  if (gaps.length === 0) return null;

  return (
    <section className="card mt-6 border-l-4 border-l-amber p-5 no-print">
      <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-amber2">Measure these before the board</p>
      <p className="mt-2 text-[12.5px] leading-snug text-steel2">
        Ranked by exposure — |Δcost| × kg avoided. These are the uncertain numbers most likely to move the decision.
      </p>
      <ul className="mt-3 space-y-1.5">
        {gaps.map((g) => (
          <li key={g.code} className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-0.5 rounded-lg border border-mist bg-paper px-3 py-2 text-[12.5px]">
            <span className="text-steel2">
              <span className="kpi font-bold text-steel2">{g.code}</span> {g.name}
              <span className="text-steel4"> — {g.reason}</span>
            </span>
            <span className="kpi whitespace-nowrap text-steel2">€{g.exposure.toFixed(0)} at stake</span>
          </li>
        ))}
      </ul>
    </section>
  );
}
