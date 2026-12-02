"use client";

import { useStudio } from "@/lib/AppContext";
import { computeOverlay } from "@/lib/overlay";
import { fmtForCurrency } from "@/lib/exporters";
import type { OverlayItem } from "@/lib/types";

const newId = () => `o${Date.now().toString(36)}${Math.floor(Math.random() * 1000)}`;

/** Opt-in revenue upside. Explicitly separate from the base curve (framework §5.7 / §4.4). */
export function OverlayPanel() {
  const { state, levers, setOverlay } = useStudio();
  const overlay = state.overlay ?? { enabled: false, items: [] };
  const currency = state.inputs.displayCurrency ?? "EUR";
  const fx = state.inputs.fxUsdEur || 1;
  const fmt = (eur: number, dp = 0) => fmtForCurrency(eur, currency, fx, dp);
  const result = computeOverlay(state, levers);
  const included = levers.filter((l) => l.included);

  const patch = (id: string, changes: Partial<OverlayItem>) =>
    setOverlay({ ...overlay, items: overlay.items.map((i) => (i.id === id ? { ...i, ...changes } : i)) });
  const add = () =>
    setOverlay({
      ...overlay,
      items: [...overlay.items, { id: newId(), label: "New overlay item", amountEurPer1000: 0, appliesTo: [], basis: "" }],
    });
  const addExamples = () => {
    const price = state.inputs.unitPrice || 89;
    const cohort = state.inputs.cohortSize || 1000;
    setOverlay({
      enabled: true,
      items: [
        ...overlay.items,
        {
          id: newId(), label: "Green premium on leasing (illustrative)",
          amountEurPer1000: Math.round(price * 0.03 * cohort), appliesTo: ["6b"],
          basis: "Illustrative 3% of unit price per cohort — replace with willingness-to-pay data (§5.7)",
        },
        {
          id: newId(), label: "Brand / share gain (illustrative)",
          amountEurPer1000: Math.round(price * 0.01 * cohort), appliesTo: ["7a", "7c", "7d"],
          basis: "Illustrative 1% of unit price per cohort, applied to each lever it touches — replace with market data (§5.7)",
        },
      ],
    });
  };

  return (
    <section className="card mt-6 border-l-4 border-l-save p-5 no-print">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-save">Optional overlay — revenue upside</p>
          <p className="mt-2 max-w-3xl text-[12.5px] leading-snug text-steel2">
            Green premium, share gain and avoided fees live here <strong>only</strong> (§5.7). The base curve, tiers,
            one-pager and Markdown report above stay unchanged unless you explicitly switch this on.
          </p>
        </div>
        <button
          className={`btn ${overlay.enabled ? "btn-ink" : "btn-ghost"}`}
          aria-pressed={overlay.enabled}
          onClick={() => setOverlay({ ...overlay, enabled: !overlay.enabled })}
        >
          {overlay.enabled ? "Overlay on" : "Overlay off"}
        </button>
      </div>

      {overlay.enabled && (
        <>
          <div className="mt-4 flex flex-wrap gap-2">
            <button className="btn btn-ghost !py-1.5 text-xs" onClick={add}>+ Add item</button>
            <button className="btn btn-ghost !py-1.5 text-xs" onClick={addExamples}>Add illustrative examples</button>
            {result.flippedCodes.length > 0 && (
              <span className="chip chip-save !py-1.5 text-xs">
                Flips to Tier 1: {result.flippedCodes.join(" · ")}
              </span>
            )}
          </div>

          {overlay.items.length === 0 && (
            <p className="mt-3 text-[12px] text-steel4">No overlay items yet. Add one, or start from the illustrative examples.</p>
          )}

          <div className="mt-4 space-y-3">
            {overlay.items.map((item) => (
              <div key={item.id} className="rounded-xl border border-mist bg-paper p-3">
                <div className="flex flex-wrap items-end gap-2">
                  <div className="min-w-[180px] flex-1">
                    <label className="field-label" htmlFor={`ov-label-${item.id}`}>Label</label>
                    <input id={`ov-label-${item.id}`} className="field" value={item.label} onChange={(e) => patch(item.id, { label: e.target.value })} />
                  </div>
                  <div className="w-32">
                    <label className="field-label" htmlFor={`ov-amount-${item.id}`}>€ / 1,000 per lever</label>
                    <input id={`ov-amount-${item.id}`} className="field kpi" type="number" step="1" value={item.amountEurPer1000} onChange={(e) => patch(item.id, { amountEurPer1000: parseFloat(e.target.value) || 0 })} />
                  </div>
                  <button className="btn btn-ghost !py-1.5 text-xs text-cost" onClick={() => setOverlay({ ...overlay, items: overlay.items.filter((i) => i.id !== item.id) })}>Remove</button>
                </div>
                <div className="mt-2">
                  <span className="field-label">Applies to (click a lever)</span>
                  <div className="mt-1 flex flex-wrap gap-1.5">
                    {included.map((l) => {
                      const on = item.appliesTo.includes(l.code);
                      return (
                        <button
                          key={l.code}
                          aria-pressed={on}
                          className={`rounded-full border px-2.5 py-1 text-[10px] font-semibold ${on ? "border-ink bg-ink text-paper" : "border-mist bg-white text-steel2"}`}
                          onClick={() => patch(item.id, {
                            appliesTo: on ? item.appliesTo.filter((c) => c !== l.code) : [...item.appliesTo, l.code],
                          })}
                        >
                          {l.code}
                        </button>
                      );
                    })}
                    {included.length === 0 && <span className="text-[11px] text-steel4">No levers screened in.</span>}
                  </div>
                </div>
                <div className="mt-2">
                  <label className="field-label" htmlFor={`ov-basis-${item.id}`}>Basis</label>
                  <input id={`ov-basis-${item.id}`} className="field" value={item.basis} onChange={(e) => patch(item.id, { basis: e.target.value })} placeholder="Where does this upside come from?" />
                </div>
              </div>
            ))}
          </div>

          <div className="mt-4 overflow-x-auto">
            <table className="table-plain w-full min-w-[640px]">
              <thead>
                <tr>
                  <th>Lever</th><th className="text-right">Base €/kg</th><th className="text-right">Overlay €/1,000</th>
                  <th className="text-right">Adjusted €/kg</th><th className="text-center">Tier</th>
                </tr>
              </thead>
              <tbody>
                {result.rows.map((r) => (
                  <tr key={r.code} className={result.flippedCodes.includes(r.code) ? "bg-savebg" : ""}>
                    <td><span className="kpi font-bold text-steel2">{r.code}</span> {r.name}</td>
                    <td className="kpi text-right">{r.baseEurPerKg === null ? "n/a" : fmt(r.baseEurPerKg, 2)}</td>
                    <td className="kpi text-right">{r.overlayEur === 0 ? "—" : fmt(r.overlayEur)}</td>
                    <td className={`kpi text-right font-semibold ${(r.adjustedEurPerKg ?? 0) < 0 ? "text-save" : "text-cost"}`}>
                      {r.adjustedEurPerKg === null ? "n/a" : fmt(r.adjustedEurPerKg, 2)}
                    </td>
                    <td className="kpi text-center">
                      {r.baseTier} {r.baseTier !== r.adjustedTier && <>→ <strong>{r.adjustedTier}</strong></>}
                    </td>
                  </tr>
                ))}
              </tbody>
              <tfoot>
                <tr className="bg-paper font-semibold">
                  <td>Σ included (adjusted)</td><td></td><td></td>
                  <td className="kpi text-right">{fmt(result.totalEurPer1000)}</td><td></td>
                </tr>
              </tfoot>
            </table>
          </div>
          <p className="field-hint mt-2">
            Amounts are per lever they apply to. Illustrative examples are placeholders — replace them before using this in a decision.
          </p>
        </>
      )}
    </section>
  );
}
