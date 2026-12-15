import { useState } from "react";
import { Link } from "@tanstack/react-router";
import { Button } from "@/components/ui/button";
import { ArrowRight, CheckCircle2 } from "lucide-react";
import { MarketingLayout } from "../components/MarketingLayout";
import { RevealSection } from "../components/MarketingPrimitives";
import { MODULE_GROUPS } from "../data/marketing-data";
import { cn } from "@/lib/utils";

export function FeaturesPage() {
  const [activeGroupId, setActiveGroupId] = useState(MODULE_GROUPS[0].id);
  const activeGroup = MODULE_GROUPS.find((g) => g.id === activeGroupId) ?? MODULE_GROUPS[0];

  return (
    <MarketingLayout>
      <section className="bg-gradient-to-br from-[#0b162d] to-[#1e3a5f] text-white py-16 sm:py-20">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="max-w-3xl space-y-4">
            <div className="text-xs font-bold uppercase tracking-wider text-sky-300">
              Features &amp; Modules
            </div>
            <h1 className="text-3xl sm:text-4xl lg:text-5xl font-extrabold tracking-tight">
              Complete ERP capabilities across 6 operational pillars.
            </h1>
            <p className="text-base sm:text-lg text-sky-100/80 leading-relaxed">
              Explore every verified module built into Vyavastha ERP—from public lead capture to
              field service closure, GST invoicing, and role-based access control.
            </p>
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8 lg:py-16">
        {/* Category Switcher */}
        <div className="flex flex-wrap gap-2 pb-6 border-b border-slate-200">
          {MODULE_GROUPS.map((group) => (
            <button
              key={group.id}
              type="button"
              onClick={() => setActiveGroupId(group.id)}
              className={cn(
                "min-h-10 rounded-full px-4 py-2 text-xs sm:text-sm font-semibold transition-colors cursor-pointer",
                activeGroupId === group.id
                  ? "bg-[#1e3a5f] text-white shadow-xs"
                  : "bg-white border border-slate-200 text-slate-700 hover:bg-slate-100"
              )}
            >
              {group.label}
            </button>
          ))}
        </div>

        <div className="mt-8 space-y-6">
          <div>
            <h2 className="text-2xl font-bold text-slate-900">{activeGroup.label}</h2>
            <p className="mt-1 text-sm text-slate-600">{activeGroup.summary}</p>
          </div>

          <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
            {activeGroup.modules.map((mod, idx) => (
              <RevealSection key={mod.name} delayMs={idx * 50}>
                <div className="h-full rounded-2xl border border-slate-200/80 bg-white p-6 shadow-2xs space-y-2.5">
                  <div className="flex items-center justify-between gap-2">
                    <h3 className="text-base font-bold text-slate-900">{mod.name}</h3>
                    <span className="inline-flex items-center gap-1 text-[11px] font-medium text-emerald-700 bg-emerald-50 border border-emerald-200 rounded-full px-2.5 py-0.5">
                      <CheckCircle2 className="h-3 w-3" />
                      Included
                    </span>
                  </div>
                  <p className="text-sm text-slate-600 leading-relaxed">{mod.description}</p>
                </div>
              </RevealSection>
            ))}
          </div>
        </div>

        <div className="mt-14 flex flex-col sm:flex-row items-center justify-between gap-4 rounded-2xl bg-slate-900 text-white p-6 sm:p-8">
          <div>
            <h3 className="text-lg font-bold">Want to walk through these modules live?</h3>
            <p className="text-xs sm:text-sm text-slate-300 mt-1">
              Request a guided demo tailored to your team&apos;s workflow.
            </p>
          </div>
          <Button asChild className="bg-white text-slate-900 hover:bg-sky-50 font-semibold gap-1.5 shrink-0">
            <Link to="/demo">
              Request Free Demo
              <ArrowRight className="h-4 w-4" />
            </Link>
          </Button>
        </div>
      </section>
    </MarketingLayout>
  );
}
