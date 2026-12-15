import { Link } from "@tanstack/react-router";
import { Button } from "@/components/ui/button";
import { ArrowRight, CheckCircle2, Database, Lock, ShieldCheck, Users } from "lucide-react";
import { MarketingLayout } from "../components/MarketingLayout";
import { RevealSection } from "../components/MarketingPrimitives";

export function AboutPage() {
  const pillars = [
    {
      icon: Database,
      title: "Multi-Tenant Organization Isolation",
      description:
        "Every organization workspace runs with strict tenant isolation across masters, leads, customers, service tickets, inventory, and financial ledgers.",
    },
    {
      icon: Lock,
      title: "Granular RBAC Security (44 Permissions)",
      description:
        "Staff Master Roles for operations remain cleanly separated from Security Roles. Six permanent default roles plus custom roles govern every UI route and API endpoint.",
    },
    {
      icon: ShieldCheck,
      title: "Financial & Operational Auditability",
      description:
        "Includes 30-day finalized record edit governance, FIFO payment allocations, Cash + UPI technician handover verification, and complete audit logs.",
    },
    {
      icon: Users,
      title: "Built for Both Office & Field Teams",
      description:
        "Office sales staff, branch managers, accounts teams, support agents, and field technicians work in one synchronized system.",
    },
  ];

  return (
    <MarketingLayout>
      <section className="bg-gradient-to-br from-[#0b162d] to-[#1e3a5f] text-white py-16 sm:py-20">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="max-w-3xl space-y-4">
            <div className="text-xs font-bold uppercase tracking-wider text-sky-300">
              About Vyavastha ERP
            </div>
            <h1 className="text-3xl sm:text-4xl lg:text-5xl font-extrabold tracking-tight">
              Operational clarity for sales, service, inventory &amp; finance.
            </h1>
            <p className="text-base sm:text-lg text-sky-100/80 leading-relaxed">
              Vyavastha ERP is designed for equipment dealerships and service organizations that
              need tight coordination between CRM leads, field dispatches, spare-parts stores, AMC
              renewals, and GST billing.
            </p>
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8 lg:py-20">
        <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
          {pillars.map((item, idx) => {
            const Icon = item.icon;
            return (
              <RevealSection key={item.title} delayMs={idx * 60}>
                <div className="h-full rounded-2xl border border-slate-200/80 bg-white p-6 shadow-2xs space-y-3">
                  <div className="grid h-10 w-10 place-items-center rounded-xl bg-[#1e3a5f]/10 text-[#1e3a5f]">
                    <Icon className="h-5 w-5" />
                  </div>
                  <h2 className="text-lg font-bold text-slate-900">{item.title}</h2>
                  <p className="text-sm text-slate-600 leading-relaxed">{item.description}</p>
                </div>
              </RevealSection>
            );
          })}
        </div>

        <RevealSection className="mt-12 rounded-2xl border border-slate-200/80 bg-white p-6 sm:p-8 grid grid-cols-1 lg:grid-cols-12 items-center gap-8">
          <div className="lg:col-span-7 space-y-3">
            <h3 className="text-xl font-bold text-slate-900">
              6 Permanent Security Roles Out of the Box
            </h3>
            <p className="text-sm text-slate-600">
              Every newly registered organization automatically receives Administrator, Branch
              Manager, Sales Executive, Service Technician, Accounts, and Support Agent roles—plus
              unlimited custom roles.
            </p>
            <div className="flex flex-wrap gap-2 pt-1 text-xs font-medium text-slate-700">
              {["Administrator", "Branch Manager", "Sales Executive", "Service Technician", "Accounts", "Support Agent"].map((r) => (
                <span key={r} className="inline-flex items-center gap-1 rounded-full bg-slate-100 px-3 py-1">
                  <CheckCircle2 className="h-3 w-3 text-emerald-600" />
                  {r}
                </span>
              ))}
            </div>
            <div className="pt-2">
              <Button asChild className="bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold gap-1.5">
                <Link to="/demo">
                  Book a Demo
                  <ArrowRight className="h-4 w-4" />
                </Link>
              </Button>
            </div>
          </div>
          <div className="lg:col-span-5">
            <img
              src="/marketing/illustrations/security-rbac-3d.jpg"
              alt="Vyavastha ERP 6 permanent security roles 3D illustration"
              loading="lazy"
              className="w-full h-auto rounded-2xl border border-slate-100 shadow-md"
            />
          </div>
        </RevealSection>
      </section>
    </MarketingLayout>
  );
}
