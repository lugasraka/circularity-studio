"use client";

import Link from "next/link";
import Image from "next/image";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { ArrowLeftRight, BookOpen } from "lucide-react";
import { useStudio } from "@/lib/AppContext";
import { GlossaryDrawer } from "./Glossary";

const STEPS = [
  { n: "1", href: "/profile", label: "Profile" },
  { n: "2", href: "/bom", label: "BOM" },
  { n: "3", href: "/levers", label: "Levers" },
  { n: "4", href: "/quantify", label: "Quantify" },
  { n: "5", href: "/curve", label: "Curve" },
  { n: "6", href: "/decision", label: "Decision" },
  { n: "7", href: "/actions", label: "Actions" },
];

const linkBase =
  "whitespace-nowrap border-b-[3px] px-2.5 py-2 text-[12.5px] font-medium transition-colors xl:px-2";

function plainClass(active: boolean) {
  return `${linkBase} ${active ? "border-amber font-semibold text-ink" : "border-transparent text-steel2 hover:text-ink"}`;
}

export function SiteHeader() {
  const pathname = usePathname();
  const { resetToDrillExample, touched, preset, loadPreset } = useStudio();
  const [glossaryOpen, setGlossaryOpen] = useState(false);
  const otherPreset = preset === "drill" ? "chair" : "drill";

  return (
    <header className="sticky top-0 z-40 border-b border-line bg-paper">
      <div className="mx-auto flex max-w-7xl flex-wrap items-center gap-x-3 px-4 sm:px-6 xl:h-14">
        <div className="flex shrink-0 items-center gap-2 py-2.5 xl:py-0">
          <Link href="/" className="flex items-center gap-2">
            <Image
              src="/brand/logo-mark.webp"
              alt="Circularity Studio"
              width={30}
              height={30}
              className="rounded-md"
              priority
            />
            <span className="leading-tight">
              <span className="block font-display text-[15px] font-semibold tracking-tight text-ink">
                Circularity Studio
              </span>
              <span className="hidden text-[10px] font-medium uppercase tracking-[0.16em] text-steel3 md:block">
                The business case for circularity
              </span>
            </span>
          </Link>
        </div>

        <div className="ml-auto flex items-center gap-2 py-2.5 xl:order-3 xl:ml-0 xl:py-0">
          <button
            onClick={() => setGlossaryOpen(true)}
            title="Open glossary"
            aria-label="Open glossary"
            className="flex items-center gap-1.5 whitespace-nowrap rounded-full border border-ink px-3 py-1.5 text-[11px] font-semibold text-ink transition-colors hover:bg-ink hover:text-paper"
          >
            <BookOpen size={13} />
            <span className="hidden sm:inline">Glossary</span>
          </button>
          <button
            onClick={() => loadPreset(otherPreset)}
            title="Switch example product"
            className="flex items-center gap-1.5 whitespace-nowrap rounded-full border border-line bg-white px-3 py-1.5 text-[11px] font-semibold text-steel2 transition-colors hover:text-ink"
          >
            <ArrowLeftRight size={13} />
            <span className="sm:hidden">{otherPreset === "drill" ? "Drill" : "Chair"}</span>
            <span className="hidden sm:inline">{otherPreset === "drill" ? "Drill example" : "Chair example"}</span>
          </button>
          {touched && (
            <button
              onClick={resetToDrillExample}
              title="Discard your edits and reload the cordless-drill worked example"
              className="whitespace-nowrap px-1 py-1.5 text-[12px] font-semibold text-ink underline decoration-amber2 decoration-2 underline-offset-4 hover:decoration-ink"
            >
              Reset
            </button>
          )}
        </div>

        <nav className="no-print order-3 flex w-full items-center gap-1 overflow-x-auto border-t border-mist pb-2 xl:order-2 xl:ml-auto xl:w-auto xl:gap-0.5 xl:border-t-0 xl:pb-0">
          <Link href="/" className={`${plainClass(pathname === "/")} mr-1`}>
            Home
          </Link>
          {STEPS.map((s) => {
            const active = pathname === s.href;
            return (
              <Link key={s.href} href={s.href} className={plainClass(active)}>
                <span className={`kpi mr-1 text-[10px] font-bold ${active ? "text-ink" : "text-[#8a6b14]"}`}>
                  {s.n}
                </span>
                {s.label}
              </Link>
            );
          })}
          <Link href="/method" className={`${plainClass(pathname === "/method")} ml-1`}>
            Method
          </Link>
        </nav>
      </div>
      <GlossaryDrawer open={glossaryOpen} onClose={() => setGlossaryOpen(false)} />
    </header>
  );
}
