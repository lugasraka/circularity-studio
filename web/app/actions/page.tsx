"use client";

import { useState } from "react";
import Link from "next/link";
import { AlertTriangle, ArrowLeft, Download, Plus, Trash2 } from "lucide-react";
import { useStudio } from "@/lib/AppContext";
import { buildActionsCsv, downloadText } from "@/lib/exporters";

const STATUSES: ActionStatus[] = ["todo", "doing", "done"];
type ActionStatus = "todo" | "doing" | "done";

export default function ActionsPage() {
  const { state, actions, decision, setDecision, addAction, updateAction, deleteAction } = useStudio();
  const [filter, setFilter] = useState("all");
  const safeName = (state.inputs.productName || "product").replace(/[^a-z0-9-]+/gi, "-").toLowerCase();
  const visible = actions.filter((a) => filter === "all" || a.packageId === filter);
  const reviewDue = Boolean(decision.reviewDue) && new Date(decision.reviewDue) < new Date();

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="flex items-start gap-4">
          <span className="page-title-num text-5xl sm:text-6xl" aria-hidden>7</span>
          <div>
            <h1 className="h-display text-3xl font-semibold sm:text-4xl">From decision to delivery.</h1>
            <p className="mt-2 max-w-2xl text-sm leading-relaxed text-steel2">
              The ask, the owner, the work, and the date you revisit it. Everything here travels with the share link and exports to CSV.
            </p>
          </div>
        </div>
        <div className="flex gap-2 no-print">
          <button className="btn btn-ghost" onClick={() => downloadText(`${safeName}-actions.csv`, buildActionsCsv(state), "text/csv")}>
            <Download size={15} /> CSV
          </button>
          <button className="btn btn-ink" onClick={() => addAction()}><Plus size={15} /> Add action</button>
        </div>
      </div>

      {reviewDue && (
        <div className="mt-4 flex items-start gap-2 rounded-xl border border-amber/40 bg-[#faf0d3] p-3 text-[12px] text-steel2">
          <AlertTriangle size={14} className="mt-0.5 shrink-0 text-amber2" />
          <span><strong>Review due {decision.reviewDue}.</strong> Framework §8.4 says revisit annually or on ±20% price moves — re-run the curve before the next board meeting.</span>
        </div>
      )}

      {/* ---------- decision record ---------- */}
      <section className="card mt-6 p-5">
        <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-steel3">Decision record</p>
        <div className="mt-3 grid gap-3 lg:grid-cols-3">
          <div className="lg:col-span-3">
            <label className="field-label" htmlFor="decision-ask">Ask</label>
            <input id="decision-ask" className="field" value={decision.ask} onChange={(e) => setDecision({ ask: e.target.value })} />
          </div>
          <div>
            <label className="field-label" htmlFor="decision-sponsor">Sponsor</label>
            <input id="decision-sponsor" className="field" value={decision.sponsor} onChange={(e) => setDecision({ sponsor: e.target.value })} placeholder="Who approves?" />
          </div>
          <div>
            <label className="field-label" htmlFor="decision-owner">Owner</label>
            <input id="decision-owner" className="field" value={decision.owner} onChange={(e) => setDecision({ owner: e.target.value })} placeholder="Who delivers?" />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="field-label" htmlFor="decision-date">Date</label>
              <input id="decision-date" className="field" type="date" value={decision.date} onChange={(e) => setDecision({ date: e.target.value })} />
            </div>
            <div>
              <label className="field-label" htmlFor="decision-review">Next review</label>
              <input id="decision-review" className="field" type="date" value={decision.reviewDue} onChange={(e) => setDecision({ reviewDue: e.target.value })} />
            </div>
          </div>
        </div>
        <label className="mt-4 flex items-center gap-2 text-[12.5px] text-steel2">
          <input type="checkbox" className="h-4 w-4 accent-save" checked={decision.signOff} onChange={(e) => setDecision({ signOff: e.target.checked })} />
          Signed off by sponsor
        </label>
      </section>

      {/* ---------- action tracker ---------- */}
      <section className="card mt-6 overflow-x-auto p-5">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-steel3">Action tracker ({actions.length})</p>
            <p className="mt-1 text-[12px] text-steel2">Created from a package on Decision, or added here one by one.</p>
          </div>
          <label className="flex items-center gap-2 text-[12px] text-steel2">
            Filter by package
            <select className="field !w-auto" value={filter} onChange={(e) => setFilter(e.target.value)}>
              <option value="all">All ({actions.length})</option>
              {state.packages.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
            </select>
          </label>
        </div>

        {visible.length === 0 ? (
          <p className="mt-4 text-[12px] text-steel4">No actions yet — add one, or use “Turn package into actions” on the Decision page.</p>
        ) : (
          <table className="table-plain mt-4 w-full min-w-[900px]">
            <thead>
              <tr>
                <th>Action</th><th>Lever</th><th>Package</th><th className="w-36">Owner</th>
                <th className="w-36">Due</th><th className="w-28">Status</th><th>Note</th><th></th>
              </tr>
            </thead>
            <tbody>
              {visible.map((a) => (
                <tr key={a.id}>
                  <td><input aria-label="Action title" className="field" value={a.title} onChange={(e) => updateAction(a.id, { title: e.target.value })} /></td>
                  <td className="kpi text-steel2">{a.leverCode ?? "—"}</td>
                  <td className="text-[12px] text-steel3">{state.packages.find((p) => p.id === a.packageId)?.name ?? "—"}</td>
                  <td><input aria-label={`Owner for ${a.title}`} className="field" value={a.owner} onChange={(e) => updateAction(a.id, { owner: e.target.value })} placeholder="Owner" /></td>
                  <td><input aria-label={`Due date for ${a.title}`} className="field" type="date" value={a.dueDate} onChange={(e) => updateAction(a.id, { dueDate: e.target.value })} /></td>
                  <td>
                    <select aria-label={`Status for ${a.title}`} className="field" value={a.status} onChange={(e) => updateAction(a.id, { status: e.target.value as ActionStatus })}>
                      {STATUSES.map((s) => <option key={s} value={s}>{s}</option>)}
                    </select>
                  </td>
                  <td><input aria-label={`Note for ${a.title}`} className="field" value={a.note} onChange={(e) => updateAction(a.id, { note: e.target.value })} placeholder="Note" /></td>
                  <td>
                    <button aria-label={`Delete ${a.title}`} className="rounded-md p-1.5 text-steel4 hover:bg-costbg hover:text-cost" onClick={() => deleteAction(a.id)}>
                      <Trash2 size={15} />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </section>

      <div className="mt-8 flex justify-between">
        <Link href="/decision" className="btn btn-ghost"><ArrowLeft size={15} /> Back to Decision</Link>
        <Link href="/method" className="btn btn-ghost">Method &amp; caveats</Link>
      </div>
    </div>
  );
}
