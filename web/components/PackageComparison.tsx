"use client";

import { useStudio } from "@/lib/AppContext";
import { computePackage } from "@/lib/packages";
import { fmtForCurrency } from "@/lib/exporters";

/** Compare up to three named programmes on a common footing. */
export function PackageComparison() {
  const { state, packages } = useStudio();
  const currency = state.inputs.displayCurrency ?? "EUR";
  const fx = state.inputs.fxUsdEur || 1;
  const fmt = (eur: number) => fmtForCurrency(eur, currency, fx, 0);
  const rows = packages.slice(0, 3).map((pkg) => ({ pkg, result: computePackage(state, pkg) }));
  if (rows.length === 0) return null;

  const score = (r: (typeof rows)[number]) =>
    r.result.costEurPer1000 < 0
      ? Number.POSITIVE_INFINITY
      : r.result.kg > 0 ? r.result.kg / r.result.costEurPer1000 : 0;
  const bestId = rows.reduce((best, r) => (score(r) > score(best) ? r : best), rows[0]).pkg.id;

  return (
    <div className="mt-6 border-t border-mist pt-4">
      <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-steel3">Package comparison</p>
      <p className="mt-1 text-[12px] text-steel2">
        Up to three programmes side by side. Negative-cost packages rank first; positive-cost packages rank by kg avoided per euro spent.
      </p>
      <div className="mt-3 overflow-x-auto">
        <table className="table-plain w-full min-w-[720px]">
          <thead>
            <tr>
              <th>Package</th><th className="text-right">kg</th><th className="text-right">Δcost</th>
              <th className="text-right">CO₂e</th><th className="text-right">€/kg</th>
              <th className="text-right">kg per €</th><th>Conflicts</th><th></th>
            </tr>
          </thead>
          <tbody>
            {rows.map(({ pkg, result }) => (
              <tr key={pkg.id} className={pkg.id === bestId ? "bg-savebg" : ""}>
                <td>{pkg.name}</td>
                <td className="kpi text-right">{result.kg.toFixed(0)}</td>
                <td className={`kpi text-right ${result.costEurPer1000 < 0 ? "text-save" : "text-cost"}`}>{fmt(result.costEurPer1000)}</td>
                <td className="kpi text-right">{result.co2eKg.toFixed(0)}</td>
                <td className="kpi text-right">{result.kg > 0 ? fmt(result.costEurPer1000 / result.kg) : "—"}</td>
                <td className="kpi text-right">{result.costEurPer1000 < 0 ? "self-funding" : result.costEurPer1000 > 0 ? (result.kg / result.costEurPer1000).toFixed(2) : "—"}</td>
                <td className="text-[11.5px] text-steel3">
                  {result.conflicts.length === 0
                    ? "none"
                    : result.conflicts.map((c) => `${c.codes.join("+")} (${c.severity})`).join(", ")}
                </td>
                <td>{pkg.id === bestId && <span className="chip chip-save text-[9px]">Recommended</span>}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {rows.length < 2 && <p className="mt-2 text-[11px] text-steel4">Duplicate a package to compare options.</p>}
    </div>
  );
}
