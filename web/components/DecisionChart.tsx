"use client";

import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { useStudio } from "@/lib/AppContext";
import { cumulativeKg } from "@/lib/model";

/**
 * Inline SVG of the Circularity Cost Curve for the Decision one-pager.
 * It stays live with the current state and prints reliably where a canvas chart does not.
 */
export function DecisionChart() {
  const { sorted } = useStudio();
  const W = 760;
  const H = 190;
  const left = 6;
  const right = 6;
  const top = 12;
  const bottom = 24;
  const plotW = W - left - right;
  const halfH = (H - top - bottom) / 2;
  const zeroY = top + halfH;
  const cum = cumulativeKg(sorted);
  const total = cum.length ? cum[cum.length - 1] : 0;
  const maxAbs = Math.max(1, ...sorted.map((l) => Math.abs(l.eurPerKg ?? 0)));

  return (
    <div className="decision-chart mt-4 rounded-xl border border-mist bg-paper p-3">
      <svg
        viewBox={`0 0 ${W} ${H}`}
        width="100%"
        height={H}
        className="block h-auto w-full"
        role="img"
        aria-label="Circularity cost curve: bar width is kg avoided, height is EUR per kg"
      >
        <line x1={left} x2={W - right} y1={zeroY} y2={zeroY} stroke="#0e1f38" strokeWidth="1.2" />
        {sorted.map((l, i) => {
          const start = i === 0 ? 0 : cum[i - 1];
          const x = left + (total > 0 ? (start / total) * plotW : 0);
          const w = total > 0 ? (l.kg / total) * plotW : 0;
          const h = (Math.abs(l.eurPerKg ?? 0) / maxAbs) * halfH;
          const y = (l.eurPerKg ?? 0) < 0 ? zeroY : zeroY - h;
          const opacity = l.confidence === "Low" ? 0.45 : l.confidence === "Medium" ? 0.8 : 1;
          return (
            <rect
              key={l.code}
              x={x}
              y={y}
              width={Math.max(0.5, w)}
              height={Math.max(0.5, h)}
              fill={(l.eurPerKg ?? 0) < 0 ? "#1f9d66" : "#c4452b"}
              opacity={opacity}
            />
          );
        })}
        <text x={left} y={H - 6} fontSize="10" fill="#55606e">Cumulative virgin material avoided — bar width ∝ kg per cohort</text>
        <text x={W - right} y={H - 6} textAnchor="end" fontSize="10" fill="#0e1f38">{total.toFixed(0)} kg</text>
        <text x={left} y={top - 3} fontSize="9" fill="#55606e">€/kg above = cost, below = saving</text>
      </svg>
      <div className="no-print mt-2 flex flex-wrap items-center justify-between gap-2 text-[11px] text-steel3">
        <span>Static view. Bar width = kg avoided; below zero saves.</span>
        <Link href="/curve" className="inline-flex items-center gap-1 font-semibold text-steel2 hover:text-ink">
          Open interactive curve <ArrowRight size={12} />
        </Link>
      </div>
    </div>
  );
}
