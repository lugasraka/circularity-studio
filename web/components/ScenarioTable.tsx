"use client";

import { useStudio } from "@/lib/AppContext";
import { allScenarios, computeScenario } from "@/lib/scenarios";
import { fmtForCurrency } from "@/lib/exporters";

/** Named parameter sets from framework §6.4 — a decision table, not a replacement for the tornado. */
export function ScenarioTable() {
  const { state } = useStudio();
  const currency = state.inputs.displayCurrency ?? "EUR";
  const fx = state.inputs.fxUsdEur || 1;
  const fmt = (eur: number) => fmtForCurrency(eur, currency, fx, 0);
  const rows = allScenarios(state).map((s) => computeScenario(state, s));

  return (
    <section className="card mt-6 p-5 no-print">
      <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-steel3">Named scenarios — pressure-test the decision</p>
      <p className="mt-2 max-w-3xl text-[12.5px] leading-snug text-steel2">
        Parameter sets from framework §6.4. The Base row is the live curve; the others re-run the whole model with the stated overrides.
      </p>
      <div className="mt-4 overflow-x-auto">
        <table className="table-plain w-full min-w-[760px]">
          <thead>
            <tr>
              <th>Scenario</th><th className="text-right">kg avoided</th><th className="text-right">Δcost</th>
              <th className="text-right">CO₂e</th><th className="text-right">VM/US</th><th>Assumptions</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r.id} className={r.id === "base" ? "bg-paper font-semibold" : ""}>
                <td>{r.name}</td>
                <td className="kpi text-right">{r.kg.toFixed(0)}</td>
                <td className={`kpi text-right ${r.costEur < 0 ? "text-save" : "text-cost"}`}>{fmt(r.costEur)}</td>
                <td className="kpi text-right">{r.co2eKg.toFixed(0)}</td>
                <td className="kpi text-right">{r.vmUs.toFixed(3)}</td>
                <td className="max-w-[260px] text-[11.5px] leading-snug text-steel3">{r.description}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="field-hint mt-2">Scenarios change parameters only — gates, costs and the base curve stay as you set them.</p>
    </section>
  );
}
