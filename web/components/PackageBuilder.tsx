"use client";

import Link from "next/link";
import { AlertTriangle, Copy, ListChecks, Plus, Trash2 } from "lucide-react";
import { useStudio } from "@/lib/AppContext";
import { computePackage } from "@/lib/packages";
import { fmtForCurrency } from "@/lib/exporters";
import { PackageComparison } from "./PackageComparison";

/** Named, mutually exclusive programmes — the investable slice of the upper-bound curve. */
export function PackageBuilder() {
  const {
    state, levers, factors, packages, activePackageId, addPackage, duplicatePackage,
    deletePackage, renamePackage, setPackageLevers, setPackageNote, setActivePackage,
    createActionsFromPackage,
  } = useStudio();
  const currency = state.inputs.displayCurrency ?? "EUR";
  const fx = state.inputs.fxUsdEur || 1;
  const fmt = (eur: number) => fmtForCurrency(eur, currency, fx, 0);
  const included = levers.filter((l) => l.included);
  const active = packages.find((p) => p.id === activePackageId) ?? packages[0];
  const result = active ? computePackage(state, active) : null;

  const toggle = (code: string) => {
    if (!active) return;
    setPackageLevers(
      active.id,
      active.leverCodes.includes(code)
        ? active.leverCodes.filter((c) => c !== code)
        : [...active.leverCodes, code],
    );
  };

  return (
    <section className="card mt-6 p-5 no-print">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="flex items-center gap-2 text-[11px] font-bold uppercase tracking-[0.18em] text-steel3">Package builder — avoid double-counting</p>
          <p className="mt-2 max-w-3xl text-[12.5px] text-steel2">
            Use a package. The Σ row on the curve is an <strong>upper bound, not a plan</strong> — a programme is quantified at package level with named interaction adjustments (§8.1).
          </p>
        </div>
        <button className="btn btn-ghost !py-1.5 text-xs" onClick={addPackage}><Plus size={14} /> New package</button>
      </div>

      {!active || !result ? (
        <p className="mt-4 text-[12px] text-steel4">No packages yet — create one to build an investable programme.</p>
      ) : (
        <>
          <div className="mt-4 flex flex-wrap items-center gap-2">
            {packages.map((p) => (
              <button
                key={p.id}
                onClick={() => setActivePackage(p.id)}
                aria-pressed={p.id === active.id}
                className={`rounded-full border px-3 py-1.5 text-[11px] font-semibold ${p.id === active.id ? "border-ink bg-ink text-paper" : "border-mist bg-white text-steel2"}`}
              >
                {p.name}
              </button>
            ))}
            <button className="rounded-full border border-mist p-1.5 text-steel4 hover:text-ink" aria-label="Duplicate package" onClick={() => duplicatePackage(active.id)}><Copy size={13} /></button>
            <button className="rounded-full border border-mist p-1.5 text-steel4 hover:text-cost" aria-label="Delete package" onClick={() => deletePackage(active.id)}><Trash2 size={13} /></button>
            <Link
              href="/actions"
              className="btn btn-ghost !py-1.5 text-xs"
              onClick={() => createActionsFromPackage(active.id)}
            >
              <ListChecks size={14} /> Turn package into actions
            </Link>
          </div>

          <div className="mt-4 grid gap-3 sm:grid-cols-2">
            <div>
              <label className="field-label" htmlFor="package-name">Package name</label>
              <input id="package-name" className="field" value={active.name} onChange={(e) => renamePackage(active.id, e.target.value)} />
            </div>
            <div>
              <label className="field-label" htmlFor="package-note">Note</label>
              <input id="package-note" className="field" value={active.note} onChange={(e) => setPackageNote(active.id, e.target.value)} placeholder="e.g. leasing pilot for FY27" />
            </div>
          </div>

          <div className="mt-4">
            <span className="field-label">Levers in this package ({active.leverCodes.length})</span>
            <div className="mt-1 flex flex-wrap gap-1.5">
              {included.map((l) => {
                const on = active.leverCodes.includes(l.code);
                return (
                  <button
                    key={l.code}
                    aria-pressed={on}
                    onClick={() => toggle(l.code)}
                    className={`rounded-full border px-2.5 py-1 text-[10.5px] font-semibold ${on ? "border-ink bg-ink text-paper" : "border-mist bg-white text-steel2"}`}
                  >
                    {l.code} {l.name} · {l.kg.toFixed(0)} kg
                  </button>
                );
              })}
              {included.length === 0 && <span className="text-[11px] text-steel4">No levers screened in.</span>}
            </div>
          </div>

          {result.conflicts.length > 0 && (
            <div className="mt-4 space-y-1.5">
              {result.conflicts.map((c) => (
                <div key={c.codes.join("-")} className={`flex items-start gap-2 rounded-lg border p-2.5 text-[12px] ${c.severity === "blocked" ? "border-cost/30 bg-costbg text-cost" : "border-amber/30 bg-[#faf0d3] text-steel2"}`}>
                  <AlertTriangle size={13} className="mt-0.5 shrink-0" />
                  <span><strong>{c.codes.join(" + ")}</strong> — {c.reason} <em>({c.severity})</em></span>
                </div>
              ))}
            </div>
          )}

          {result.adjustments.length > 0 && (
            <div className="mt-4 rounded-xl bg-paper p-3">
              <p className="text-[11px] font-bold uppercase tracking-widest text-steel3">Adjustments applied</p>
              <ul className="mt-2 space-y-1 text-[12px] text-steel2">
                {result.adjustments.map((a) => (
                  <li key={a.label}><strong>{a.label}:</strong> {a.deltaKg > 0 ? "+" : ""}{a.deltaKg.toFixed(1)} kg — {a.reason}</li>
                ))}
              </ul>
            </div>
          )}

          <div className="mt-4 grid grid-cols-2 gap-3 md:grid-cols-4">
            {[
              [`${result.kg.toFixed(0)} kg`, "kg avoided (package)"],
              [fmt(result.costEurPer1000), "Δcost / cohort-yr"],
              [`${result.co2eKg.toFixed(0)} kg`, "CO₂e avoided"],
              [result.kg > 0 ? fmt(result.costEurPer1000 / result.kg) + "/kg" : "n/a", "cost per kg avoided"],
            ].map(([v, d]) => (
              <div key={d} className="rounded-xl bg-paper p-3 text-center">
                <p className={`kpi font-display text-xl font-semibold ${d.startsWith("Δcost") && result.costEurPer1000 < 0 ? "text-save" : "text-steel"}`}>{v}</p>
                <p className="text-[11px] text-steel4">{d}</p>
              </div>
            ))}
          </div>
          <p className="mt-3 text-[11px] text-steel4">
            {active.leverCodes.length} levers · {result.adjustments.length} interaction adjustments · EBIT cover {fmt(factors.ebitCohort)} per cohort-year · verify with engineering lead before committing capital.
          </p>
        </>
      )}

      <PackageComparison />
    </section>
  );
}
