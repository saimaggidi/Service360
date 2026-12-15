import { Link } from "@tanstack/react-router";
import { Button } from "@/components/ui/button";
import { ArrowRight, Building2, CheckCircle2 } from "lucide-react";
import { MarketingLayout } from "../components/MarketingLayout";
import { RevealSection } from "../components/MarketingPrimitives";
import { TARGET_INDUSTRIES } from "../data/marketing-data";

export function IndustriesPage() {
  return (
    <MarketingLayout>
      <section className="bg-gradient-to-br from-[#0b162d] to-[#1e3a5f] text-white py-16 sm:py-20">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="max-w-3xl space-y-4">
            <div className="text-xs font-bold uppercase tracking-wider text-sky-300">
              Industries
            </div>
            <h1 className="text-3xl sm:text-4xl lg:text-5xl font-extrabold tracking-tight">
              Tailored workflows for equipment sales &amp; service businesses.
            </h1>
            <p className="text-base sm:text-lg text-sky-100/80 leading-relaxed">
              From water purifier dealerships to solar, HVAC, CCTV, medical equipment, and
              multi-branch power backup teams, Vyavastha ERP adapts to your catalog and service SLAs.
            </p>
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8 lg:py-20">
        <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
          {TARGET_INDUSTRIES.map((ind, idx) => (
            <RevealSection key={ind.id} delayMs={idx * 60}>
              <div className="h-full rounded-2xl border border-slate-200/80 bg-white p-6 shadow-2xs flex flex-col justify-between">
                <div className="space-y-3">
                  <div className="flex items-center gap-3">
                    <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-[#1e3a5f]/10 text-[#1e3a5f]">
                      <Building2 className="h-5 w-5" />
                    </span>
                    <div>
                      <h2 className="text-base font-bold text-slate-900">{ind.name}</h2>
                      <p className="text-xs font-medium text-slate-500">{ind.tagline}</p>
                    </div>
                  </div>
                  <p className="text-sm text-slate-600 leading-relaxed">{ind.description}</p>
                </div>

                <ul className="mt-5 space-y-2 border-t border-slate-100 pt-4 text-xs text-slate-700">
                  {ind.workflows.map((wf) => (
                    <li key={wf} className="flex items-start gap-2">
                      <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-emerald-600 mt-0.5" />
                      <span>{wf}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </RevealSection>
          ))}
        </div>

        <div className="mt-14 text-center space-y-4">
          <h3 className="text-xl font-bold text-slate-900">
            See how Vyavastha ERP fits your business model
          </h3>
          <Button asChild size="lg" className="bg-[#1e3a5f] hover:bg-[#162d4a] text-white gap-2">
            <Link to="/demo">
              Schedule a Free Demo
              <ArrowRight className="h-4 w-4" />
            </Link>
          </Button>
        </div>
      </section>
    </MarketingLayout>
  );
}
