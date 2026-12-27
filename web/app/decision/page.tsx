"use client";

import { Download, FileSpreadsheet, FileText, ListChecks, Printer, AlertTriangle, Briefcase } from "lucide-react";
import { useStudio } from "@/lib/AppContext";
import { buildMarkdownReport, buildExecutiveSummary, buildDecisionMemo, buildActionsCsv, downloadText, downloadBackFilledExcel } from "@/lib/exporters";
import type { Tier } from "@/lib/types";
import { GlossaryTip } from "@/components/Glossary";
import { formatNumber } from "@/lib/format";
import { validateInputs } from "@/lib/validation";
import { isSolid } from "@/lib/readiness";
import { DataGaps } from "@/components/DataGaps";
import { OverlayPanel } from "@/components/OverlayPanel";
import { ScenarioTable } from "@/components/ScenarioTable";
import { PackageBuilder } from "@/components/PackageBuilder";
import { DecisionChart } from "@/components/DecisionChart";

const TIER_META: Record<Exclude<Tier, null>, { label: string; sub: string; accent: string; chip: string }> = {
  T1: { label: "Tier 1 — No-regret", sub: "Cost < 0 — these pay for themselves. Sign the business case; fund the rest from them.", accent: "bg-savebg", chip: "chip-save" },
  T2: { label: "Tier 2 — Strategic", sub: "Cost > 0, ≥ 10 kg each. Invest deliberately; justify with lifetime EBIT + revenue overlay.", accent: "bg-[#faf0d3]", chip: "chip-amber" },
  T3: { label: "Tier 3 — Monitor", sub: "Positive cost, narrow bars. Pilot cheaply or watch the cost curve; revisit annually.", accent: "", chip: "chip-slate" },
};

export default function DecisionPage() {
  const { state, levers, summary, factors } = useStudio();
  const included = levers.filter((l) => l.included);
  const excluded = levers.filter((l) => !l.included);
  const safeName = (state.inputs.productName || "product").replace(/[^a-z0-9-]+/gi, "-").toLowerCase();
  const exec = buildExecutiveSummary(state);
  const currency = state.inputs.displayCurrency ?? "EUR";
  const sym = currency === "EUR" ? "€" : "$";
  const fx = state.inputs.fxUsdEur || 1;
  const toDisplay = (eur: number) => currency === "EUR" ? eur : eur / fx;
  const errs = validateInputs(state.inputs);

  const exportMarkdown = () => downloadText(`${safeName}-circularity-report.md`, buildMarkdownReport(state));

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6">
      <div className="no-print flex flex-wrap items-end justify-between gap-4">
        <div className="flex items-start gap-4">
          <span className="page-title-num text-5xl sm:text-6xl" aria-hidden>6</span>
          <div>
            <h1 className="h-display text-3xl font-semibold sm:text-4xl">Three tiers, ranked by return.</h1>
            <p className="mt-2 max-w-2xl text-sm leading-relaxed text-steel2">
              Ranked on the base curve (cost + <GlossaryTip term="EBIT">EBIT</GlossaryTip>). Revenue upside stays out until you add it on purpose.
            </p>
          </div>
        </div>
        <div className="no-print flex flex-wrap gap-2">
          <button className="btn btn-ghost" onClick={exportMarkdown}><Download size={15} /> Markdown</button>
          <button className="btn btn-ghost" onClick={() => downloadText(`${safeName}-decision-memo.md`, buildDecisionMemo(state))}><FileText size={15} /> Decision memo</button>
          <button className="btn btn-ghost" onClick={() => downloadText(`${safeName}-actions.csv`, buildActionsCsv(state), "text/csv")}><ListChecks size={15} /> Actions CSV</button>
          <button className="btn btn-ghost" onClick={() => downloadBackFilledExcel(state)}><FileSpreadsheet size={15} /> Excel template</button>
          <button className="btn btn-ink" onClick={() => window.print()}><Printer size={15} /> Print / PDF</button>
        </div>
      </div>

      {/* ---------- executive one-pager (print-visible) ---------- */}
      <section className="card mt-6 p-6">
        <p className="flex items-center gap-2 text-[11px] font-bold uppercase tracking-[0.18em] text-steel3">
          <Briefcase size={14} /> Board one-pager — {state.inputs.productName}
        </p>
        <h2 className="mt-3 font-display text-2xl font-semibold leading-tight">{exec.headline}</h2>
        <ul className="mt-3 list-disc space-y-1.5 pl-5 text-[13px] leading-relaxed text-steel2">
          {exec.bullets.map((b, i) => <li key={i}>{b}</li>)}
        </ul>
        <div className="mt-4 grid gap-3 md:grid-cols-2">
          <div className="rounded-xl bg-savebg p-4">
            <p className="text-[11px] font-bold uppercase tracking-widest text-save">Tier 1 — Do now</p>
            <p className="mt-2 text-[13px] leading-snug">{exec.tier1List}</p>
          </div>
          <div className="rounded-xl bg-[#faf0d3] p-4">
            <p className="text-[11px] font-bold uppercase tracking-widest text-[#8a6b14]">Tier 2/3 — Invest / Monitor</p>
            <p className="mt-2 text-[13px] leading-snug">{exec.tier2List}</p>
          </div>
        </div>
        <div className="mt-4 flex flex-wrap gap-3 text-[12px] text-steel3">
          <span><strong className="kpi">{factors.vmUsPerYear.toFixed(3)} kg</strong> VM/US</span>
          <span>·</span>
          <span><strong className="kpi">{summary.includedKg.toFixed(0)} kg</strong> <GlossaryTip term="upper bound">upper bound</GlossaryTip></span>
          <span>·</span>
          <span><strong className="kpi">{summary.includedCo2eKg.toFixed(0)} kg</strong> CO₂e</span>
          <span>·</span>
          <span>US: {state.inputs.usStatement}</span>
        </div>
        <DecisionChart />
        <p className="mt-3 border-t border-mist pt-3 text-[11px] text-steel4">
          Illustrative values — replace with measured BOM &amp; costs before investing. Σ excludes revenue upside. Full method: docs/circularity-decision-framework.md §5.
        </p>
      </section>

      <OverlayPanel />

      {/* ---------- totals strip ---------- */}
      <div className="mt-6 grid grid-cols-2 gap-3 md:grid-cols-4 no-print">
        {[
          [`${summary.includedKg.toFixed(0)} kg`, "virgin avoided (upper bound)"],
          [`${summary.includedCostEur < 0 ? "−" : ""}${sym}${formatNumber(Math.abs(toDisplay(summary.includedCostEur)))}`, "net Δcost per cohort-year"],
          [`${sym}${formatNumber(Math.abs(toDisplay(summary.tier1SavingsEur)))}`, `Tier 1 (n=${summary.tier1Count}) — self-funding`],
          [`${sym}${formatNumber(Math.abs(toDisplay(summary.tier2CostsEur)))}`, `Tier 2+3 (n=${summary.tier2Count + summary.tier3Count}) — investment`],
        ].map(([v, d]) => (
          <div key={v as string} className="card p-4">
            <p className="kpi font-display text-2xl font-semibold text-steel">{v}</p>
            <p className="mt-1 text-[11px] leading-snug text-steel3">{d}</p>
          </div>
        ))}
      </div>

      <ScenarioTable />

      {errs.length>0 && (
        <div className="mt-4 rounded-xl border border-cost/30 bg-costbg p-3 text-[12px] text-cost font-semibold">
          {errs.length} input issue{errs.length>1?"s":""} — fix to publish: {errs[0].message}
        </div>
      )}

      {/* ---------- package builder ---------- */}
      <PackageBuilder />

      {/* ---------- tiers ---------- */}
      <div className="mt-6 grid gap-4 lg:grid-cols-3 no-print">
        {(["T1", "T2", "T3"] as const).map((t) => {
          const inTier = included.filter((l) => l.tier === t);
          const meta = TIER_META[t];
          const tierSavings = inTier.reduce((a, l) => a + l.costEurPer1000, 0);
          return (
            <section key={t} className={`card ${meta.accent} flex flex-col p-5`}>
              <div className="flex items-center justify-between">
                <h2 className="font-display text-lg font-semibold">{meta.label}</h2>
                <span className={`chip ${meta.chip}`}>{inTier.length}</span>
              </div>
              <p className="mt-1 text-[12px] leading-snug text-steel2">{meta.sub}</p>
              <ul className="mt-4 flex-1 space-y-2">
                {inTier.map((l) => (
                  <li key={l.code} className="flex items-center justify-between gap-3 rounded-lg border border-mist bg-paper px-3 py-2">
                    <span className="text-[13px]">
                      <span className="kpi font-bold text-steel2">{l.code}</span> {l.name}
                      {t === "T1" && !isSolid(state.provenance[`costs.${l.code}`]) && (l.confidence === "Low" || l.confidence === "—") && (
                        <span className="chip chip-amber ml-2 text-[9px]">Verify first</span>
                      )}
                    </span>
                    <span className="kpi whitespace-nowrap text-[12px] text-steel2">{l.kg.toFixed(0)} kg · {l.costEurPer1000 < 0 ? "−" : ""}{sym}{formatNumber(Math.abs(toDisplay(l.costEurPer1000)))}</span>
                  </li>
                ))}
                {inTier.length === 0 && <li className="text-[13px] text-steel4">None — adjust screen or costs.</li>}
              </ul>
              <p className="kpi mt-4 border-t border-mist pt-3 text-sm font-semibold text-ink">
                Σ {tierSavings < 0 ? "−" : ""}{sym}{formatNumber(Math.abs(toDisplay(tierSavings)))} per cohort-year
              </p>
            </section>
          );
        })}
      </div>

      <DataGaps />

      {/* ---------- excluded + caveat ---------- */}
      <div className="mt-6 grid gap-4 lg:grid-cols-12 no-print">
        <div className="card p-5 lg:col-span-5">
          <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-steel3">Screened out — on the record ({excluded.length})</p>
          <ul className="mt-2 space-y-1.5 text-[12.5px] leading-snug text-steel2">
            {excluded.map((l) => (
              <li key={l.code}><span className="kpi font-bold text-steel4">{l.code}</span> {l.name} — <span className="italic">{l.reason || "reason not recorded"}</span></li>
            ))}
          </ul>
        </div>
        <div className="card bg-[#faf0d3] p-5 lg:col-span-7">
          <p className="flex items-center gap-2 text-[11px] font-bold uppercase tracking-[0.18em] text-[#8a6b14]"><AlertTriangle size={13} /> Before you brief the board</p>
          <ul className="mt-2 list-disc space-y-1.5 pl-4 text-[12.5px] leading-snug text-steel2">
            <li>Use a package — the Σ row is an <strong>upper bound, not a plan</strong>. Programmes above quantify interactions explicitly; the framework example is “Leasing programme” = 6b + 7b + 7d + 1b.</li>
            <li>Every number above excludes revenue upside. If 6b’s subscription captures green premium, the arithmetic for 7a/7c/7d flips — model it explicitly.</li>
            <li>Δcost figures are analyst estimates pending your data — basis/confidence columns exist so a reviewer can challenge them line by line.</li>
          </ul>
        </div>
      </div>
    </div>
  );
}
