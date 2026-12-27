import Link from "next/link";
import Image from "next/image";
import { ArrowRight } from "lucide-react";

export const metadata = {
  title: "Circularity Studio — the business case for circularity",
};

const FACTORS = [
  {
    n: "1",
    name: "Materials recirculation",
    ratio: "VM / TM",
    drill: "0.90",
    blurb: "How much of what you buy is virgin. Moved by recyclate, closed loop, remanufacture, take-back.",
    levers: "Levers 1a–3b",
  },
  {
    n: "2",
    name: "Materials efficiency",
    ratio: "TM / P",
    drill: "1.08",
    blurb: "How much scrap and over-spec sits between input and product. Moved by waste, valorization, redesign.",
    levers: "Levers 4a–5c",
  },
  {
    n: "3",
    name: "Circular business models",
    ratio: "P / US",
    drill: "0.175",
    blurb: "How much product you need per year of service. Moved by leasing, reuse, lifetime, over-production.",
    levers: "Levers 6a–8a",
  },
];

const STEPS = [
  ["1", "Define the service", "US = one drill over its 8-year life — never “one drill”."],
  ["2", "BOM & masses", "Component masses + virgin shares → the three factors, live."],
  ["3", "Screen 20 levers", "Three gate questions each; excluded levers keep a recorded reason."],
  ["4", "Quantify", "kg avoided is model-driven; Δcost € is analyst input — override freely."],
  ["5", "Read the curve", "All levers sorted by €/kg; bars = kg avoided; savings below zero."],
  ["6", "Decide", "Tier 1 implement · Tier 2 invest-to-improve · Tier 3 monitor."],
] as const;

export default function HomePage() {
  return (
    <>
      {/* ---------- hero ---------- */}
      <section className="relative overflow-hidden bg-ink text-[#f7f5f0]">
        <Image
          src="/brand/hero-loop.webp"
          alt=""
          fill
          priority
          fetchPriority="high"
          sizes="100vw"
          className="object-cover object-right"
          aria-hidden
        />
        <div
          className="pointer-events-none absolute inset-0"
          style={{
            background:
              "linear-gradient(101deg, rgba(14,31,56,0.96) 0%, rgba(14,31,56,0.88) 34%, rgba(14,31,56,0.38) 68%, rgba(14,31,56,0.12) 100%)",
          }}
        />
        <div className="relative mx-auto max-w-7xl px-4 sm:px-6">
          <div className="flex min-h-[78vh] flex-col justify-center py-16">
            <h1 className="h-display mt-4 max-w-4xl text-5xl font-semibold leading-[1.02] !text-[#f7f5f0] sm:text-6xl lg:text-7xl">
              The business case
              <br />
              for circularity.
            </h1>
            <p className="mt-6 max-w-xl text-lg leading-snug text-white/85">
              One identity decomposes any product into virgin material per unit of service.
              Twenty levers move it. One cost curve ranks them. Know which circularity
              investments pay for themselves — and which are strategic bets.
            </p>
            <div className="mt-9 flex flex-wrap items-center gap-3">
              <Link href="/profile" className="btn btn-primary">
                Analyze your product <ArrowRight size={16} strokeWidth={2.4} />
              </Link>
              <Link href="/curve" className="btn border border-white/25 text-white hover:bg-white/10">
                See the worked example
              </Link>
            </div>
            <p className="mt-8 max-w-md text-[11px] leading-relaxed text-white/70">
              Preloaded with the cordless-drill worked example (illustrative values). Change
              the numbers on any page — everything recomputes live.
            </p>
          </div>
        </div>
      </section>

      {/* ---------- worked-example figures ---------- */}
      <section className="border-b border-ink bg-steel text-paper">
        <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6">
          <div className="flex items-center gap-4 pb-6">
            <span className="whitespace-nowrap text-[11px] font-bold uppercase tracking-[0.18em] text-amber">
              Cordless drill — worked example
            </span>
            <span className="h-px flex-1 bg-white/20" aria-hidden />
          </div>
          <dl className="grid gap-x-8 gap-y-6 sm:grid-cols-2 lg:grid-cols-4">
            {[
              ["525 kg", "virgin material redirected per 1,000 units (upper bound)"],
              ["38.5%", "of cohort virgin addressable across the 14 levers that apply"],
              ["−€4,469", "net saving per cohort per year, before revenue upside"],
              ["0.170 kg", "virgin per drill-year — the metric the whole model drives"],
            ].map(([v, d]) => (
              <div key={v} className="border-t-2 border-amber pt-3">
                <dd className="kpi font-display text-3xl font-semibold leading-none text-paper">{v}</dd>
                <dt className="mt-2 text-[12px] leading-relaxed text-paper/75">{d}</dt>
              </div>
            ))}
          </dl>
        </div>
      </section>

      {/* ---------- the identity ---------- */}
      <section className="mx-auto max-w-7xl px-4 py-20 sm:px-6">
        <div className="grid gap-10 lg:grid-cols-12">
          <div className="lg:col-span-4">
            <h2 className="h-display text-3xl font-semibold sm:text-4xl">
              VM/US = (VM/TM) × (TM/P) × (P/US)
            </h2>
            <p className="mt-4 leading-relaxed text-steel2">
              Virgin materials per unit of useful service decomposes into three factors.
              They multiply: 20% off each leaves −48.8% overall. Each factor maps to one
              family of levers.
            </p>
            <Link href="/method" className="btn btn-ghost mt-6">
              Read the method <ArrowRight size={15} />
            </Link>
          </div>
          <div className="lg:col-span-8">
            <ol className="border-t-2 border-ink">
              {FACTORS.map((f) => (
                <li
                  key={f.n}
                  className="flex flex-col gap-3 border-b border-line py-5 sm:flex-row sm:items-baseline sm:gap-6"
                >
                  <span className="kpi w-8 shrink-0 font-display text-2xl font-semibold leading-none text-steel3">
                    {f.n}
                  </span>
                  <div className="min-w-0 flex-1">
                    <h3 className="font-display text-xl font-semibold leading-snug text-ink">{f.name}</h3>
                    <p className="kpi mt-1 text-sm font-semibold text-steel2">{f.ratio}</p>
                    <p className="mt-1.5 max-w-xl text-[13px] leading-relaxed text-steel2">{f.blurb}</p>
                  </div>
                  <div className="shrink-0 sm:text-right">
                    <p className="kpi font-display text-3xl font-semibold leading-none text-ink">
                      {f.drill}
                      <span className="ml-1.5 font-sans text-[10px] font-semibold uppercase tracking-widest text-steel4">
                        drill example
                      </span>
                    </p>
                    <p className="mt-2 text-[10.5px] font-semibold uppercase tracking-widest text-steel4">
                      {f.levers}
                    </p>
                  </div>
                </li>
              ))}
            </ol>
          </div>
        </div>
      </section>

      {/* ---------- how it works ---------- */}
      <section className="border-t border-line bg-[#efece5]">
        <div className="mx-auto max-w-7xl px-4 py-16 sm:px-6">
          <h2 className="h-display text-3xl font-semibold">Six steps, one afternoon</h2>
          <ol className="mt-8 border-t-2 border-ink">
            {STEPS.map(([n, t, d]) => (
              <li
                key={n}
                className="grid grid-cols-[2.75rem_1fr] items-baseline gap-x-4 border-b border-line py-4 sm:grid-cols-[4rem_15rem_1fr]"
              >
                <span className="kpi font-display text-2xl font-semibold leading-none text-ink">{n}</span>
                <span className="text-[15px] font-semibold text-ink">{t}</span>
                <span className="col-start-2 mt-1 text-[13px] leading-relaxed text-steel2 sm:col-start-auto sm:mt-0">
                  {d}
                </span>
              </li>
            ))}
          </ol>
          <div className="mt-6 flex items-start gap-3">
            <span className="mt-1 h-2 w-2 shrink-0 bg-amber2" aria-hidden />
            <p className="max-w-3xl text-xs leading-relaxed text-steel2">
              The base curve excludes revenue upside (green premium, share growth). You add it
              deliberately, as an overlay, when you decide. Not before.
            </p>
          </div>
        </div>
      </section>
    </>
  );
}
