import { useState } from "react";
import { Link } from "@tanstack/react-router";
import { Button } from "@/components/ui/button";
import {
  ArrowRight,
  BarChart3,
  Building2,
  CheckCircle2,
  Layers,
  Lock,
  Package,
  Receipt,
  ShieldCheck,
  Sparkles,
  Wrench,
  XCircle,
} from "lucide-react";
import { MarketingLayout } from "../components/MarketingLayout";
import {
  BrowserMockupFrame,
  ErpWorkspacePreview,
  ParallaxLayer,
  RevealSection,
} from "../components/MarketingPrimitives";
import {
  ERP_PILLARS,
  TARGET_INDUSTRIES,
  WORKFLOW_STEPS,
} from "../data/marketing-data";
import { cn } from "@/lib/utils";

const ODOO_STYLE_APPS = [
  {
    id: "crm",
    name: "Sales & CRM",
    icon: BarChart3,
    tileBg: "bg-gradient-to-br from-blue-500 to-blue-700 text-white shadow-blue-500/25",
    ring: "ring-blue-500/30 border-blue-200 bg-blue-50/50",
    tagline: "Leads, Follow-ups, Quotations & Referrals",
  },
  {
    id: "service",
    name: "Service Dispatch",
    icon: Wrench,
    tileBg: "bg-gradient-to-br from-emerald-500 to-teal-700 text-white shadow-emerald-500/25",
    ring: "ring-emerald-500/30 border-emerald-200 bg-emerald-50/50",
    tagline: "Work Queue, Calendar & Route Planning",
  },
  {
    id: "inventory",
    name: "Inventory & Spares",
    icon: Package,
    tileBg: "bg-gradient-to-br from-indigo-500 to-violet-700 text-white shadow-indigo-500/25",
    ring: "ring-indigo-500/30 border-indigo-200 bg-indigo-50/50",
    tagline: "Catalog, Trunk Stock & Purchase Orders",
  },
  {
    id: "contracts",
    name: "AMC & Warranty",
    icon: ShieldCheck,
    tileBg: "bg-gradient-to-br from-amber-500 to-orange-600 text-white shadow-amber-500/25",
    ring: "ring-amber-500/30 border-amber-200 bg-amber-50/50",
    tagline: "Preventive Visits, Coverage & Complaints",
  },
  {
    id: "finance",
    name: "Billing & GST",
    icon: Receipt,
    tileBg: "bg-gradient-to-br from-rose-500 to-pink-700 text-white shadow-rose-500/25",
    ring: "ring-rose-500/30 border-rose-200 bg-rose-50/50",
    tagline: "Invoices, PDF Share, Dues & Cash+UPI Sync",
  },
  {
    id: "rbac",
    name: "Users & RBAC",
    icon: Lock,
    tileBg: "bg-gradient-to-br from-cyan-500 to-sky-700 text-white shadow-cyan-500/25",
    ring: "ring-cyan-500/30 border-cyan-200 bg-cyan-50/50",
    tagline: "6 Permanent Roles & 44 Micro-Permissions",
  },
] as const;

export function MarketingHomePage() {
  const [selectedAppId, setSelectedAppId] = useState<string>("crm");
  const selectedPillar =
    ERP_PILLARS.find((p) => p.id === selectedAppId) ?? ERP_PILLARS[0];

  return (
    <MarketingLayout>
      {/* 1. Premium Layered Dark-Indigo Hero with 3D Stage & Parallax */}
      <section className="relative overflow-hidden bg-gradient-to-br from-[#071024] via-[#102347] to-[#1e3a5f] text-white">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 opacity-20"
          style={{
            backgroundImage: "radial-gradient(rgba(255,255,255,0.22) 1px, transparent 1px)",
            backgroundSize: "24px 24px",
          }}
        />
        <ParallaxLayer
          speed={0.16}
          className="pointer-events-none absolute -top-24 -right-12 h-[420px] w-[420px] rounded-full bg-sky-400/20 blur-3xl"
        >
          <div />
        </ParallaxLayer>
        <ParallaxLayer
          speed={-0.12}
          className="pointer-events-none absolute -bottom-24 -left-16 h-[360px] w-[360px] rounded-full bg-amber-400/15 blur-3xl"
        >
          <div />
        </ParallaxLayer>

        <div className="relative mx-auto max-w-7xl px-4 py-14 sm:px-6 sm:py-20 lg:px-8 lg:py-24">
          <div className="grid grid-cols-1 gap-12 lg:grid-cols-12 lg:items-center">
            <div className="lg:col-span-5 space-y-6">
              <div className="inline-flex items-center gap-2 rounded-full bg-white/10 border border-white/15 px-3.5 py-1.5 text-xs font-semibold tracking-wide text-sky-100 backdrop-blur-sm">
                <Sparkles className="h-3.5 w-3.5 text-amber-300" />
                Enterprise Operations Suite
              </div>

              <h1 className="text-3xl sm:text-4xl lg:text-[46px] font-extrabold tracking-tight leading-[1.08] text-white">
                One workspace for{" "}
                <span className="bg-gradient-to-r from-sky-300 via-emerald-300 to-amber-300 bg-clip-text text-transparent">
                  sales, service &amp; finance.
                </span>
              </h1>

              <p className="text-base sm:text-lg text-sky-100/85 leading-relaxed max-w-xl">
                Run equipment dealerships, AMC contracts, field technician dispatches, spare-parts
                inventories, and GST ledger governance from one connected ERP.
              </p>

              <div className="flex flex-col sm:flex-row gap-3 pt-1">
                <Button
                  size="lg"
                  asChild
                  className="min-h-12 bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold px-6 shadow-lg shadow-amber-500/20 gap-2"
                >
                  <Link to="/demo">
                    Request Free Demo
                    <ArrowRight className="h-4 w-4" />
                  </Link>
                </Button>
                <Button
                  size="lg"
                  variant="outline"
                  asChild
                  className="min-h-12 border-white/25 bg-white/10 text-white hover:bg-white/20 hover:text-white font-semibold px-6"
                >
                  <Link to="/showcase">Explore Showcase</Link>
                </Button>
              </div>

              <div className="flex flex-wrap items-center gap-x-5 gap-y-2 pt-2 text-xs font-medium text-sky-100/80">
                <span className="inline-flex items-center gap-1.5">
                  <ShieldCheck className="h-4 w-4 text-emerald-300" />
                  Multi-Tenant Workspaces
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <Lock className="h-4 w-4 text-sky-300" />
                  44-Permission RBAC
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <Wrench className="h-4 w-4 text-amber-300" />
                  Field Service &amp; AMC
                </span>
              </div>
            </div>

            <div className="lg:col-span-7 relative">
              <ParallaxLayer speed={0.08}>
                <BrowserMockupFrame title="Executive Dashboard" url="app.vyavastha.erp">
                  <ErpWorkspacePreview />
                </BrowserMockupFrame>
              </ParallaxLayer>

              {/* Floating 3D Isometric Accent Card (Desktop) */}
              <ParallaxLayer
                speed={-0.15}
                className="hidden xl:block absolute -top-6 -right-5 w-40 rounded-2xl border border-white/20 bg-[#0b162d]/90 p-2 shadow-2xl backdrop-blur-md"
              >
                <img
                  src="/marketing/illustrations/hero-erp-3d.jpg"
                  alt="Vyavastha 3D Operations Suite"
                  className="w-full h-24 object-cover rounded-xl"
                />
                <div className="px-1 pt-1.5 text-[10px] font-semibold text-sky-200">
                  Connected 3D Ops
                </div>
              </ParallaxLayer>

              {/* Floating Cash + UPI Badge (Desktop) */}
              <ParallaxLayer
                speed={-0.12}
                className="hidden xl:flex items-center gap-2.5 absolute -bottom-5 -left-6 rounded-xl border border-slate-200/90 bg-white/95 px-4 py-2.5 text-slate-900 shadow-xl backdrop-blur"
              >
                <span className="grid h-8 w-8 place-items-center rounded-lg bg-emerald-500/15 text-emerald-600">
                  <CheckCircle2 className="h-4 w-4" />
                </span>
                <div>
                  <div className="text-xs font-bold">Cash + UPI Handover</div>
                  <div className="text-[11px] text-slate-500">Verified service closures</div>
                </div>
              </ParallaxLayer>
            </div>
          </div>
        </div>
      </section>

      {/* 2. Odoo-Inspired Interactive App Suite Launcher */}
      <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 sm:py-20 lg:px-8">
        <RevealSection className="text-center max-w-2xl mx-auto">
          <div className="text-xs font-bold uppercase tracking-wider text-blue-600">
            Modular ERP Suite
          </div>
          <h2 className="mt-2 text-2xl sm:text-3xl lg:text-4xl font-bold tracking-tight text-slate-900">
            Every department powered by one unified platform.
          </h2>
          <p className="mt-3 text-sm sm:text-base text-slate-600">
            Click any module tile below to inspect its verified capabilities inside Vyavastha ERP.
          </p>
        </RevealSection>

        <div className="mt-10 grid grid-cols-2 gap-3.5 sm:grid-cols-3 lg:grid-cols-6">
          {ODOO_STYLE_APPS.map((app) => {
            const Icon = app.icon;
            const active = selectedAppId === app.id;
            return (
              <button
                key={app.id}
                type="button"
                onClick={() => setSelectedAppId(app.id)}
                className={cn(
                  "group rounded-2xl border p-4 text-left transition-all cursor-pointer",
                  active
                    ? `ring-2 shadow-md ${app.ring}`
                    : "border-slate-200/80 bg-white hover:-translate-y-0.5 hover:shadow-md"
                )}
              >
                <div
                  className={cn(
                    "grid h-12 w-12 place-items-center rounded-2xl shadow-lg transition-transform group-hover:scale-105",
                    app.tileBg
                  )}
                >
                  <Icon className="h-6 w-6" />
                </div>
                <div className="mt-3 text-sm font-bold text-slate-900">{app.name}</div>
                <div className="mt-0.5 text-[11px] text-slate-500 leading-snug">{app.tagline}</div>
              </button>
            );
          })}
        </div>

        {/* Selected Module Detail Card */}
        <RevealSection className="mt-6">
          <div className="rounded-2xl border border-slate-200/90 bg-white p-6 sm:p-8 shadow-sm flex flex-col lg:flex-row items-start lg:items-center justify-between gap-6">
            <div className="space-y-2.5 max-w-2xl">
              <span className="inline-flex items-center rounded-full bg-slate-100 px-3 py-1 text-[11px] font-bold uppercase tracking-wider text-[#1e3a5f]">
                {selectedPillar.badge}
              </span>
              <h3 className="text-xl sm:text-2xl font-bold text-slate-900">
                {selectedPillar.title}
              </h3>
              <p className="text-sm text-slate-600 leading-relaxed">{selectedPillar.description}</p>
              <div className="flex flex-wrap gap-3 pt-1">
                {selectedPillar.highlights.map((h) => (
                  <span
                    key={h}
                    className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-800 bg-slate-50 border border-slate-200 rounded-lg px-3 py-1.5"
                  >
                    <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" />
                    {h}
                  </span>
                ))}
              </div>
            </div>
            <Button
              asChild
              className="bg-[#1e3a5f] hover:bg-[#162d4a] text-white font-semibold shrink-0 gap-1.5"
            >
              <Link to="/features">
                Explore All Modules
                <ArrowRight className="h-4 w-4" />
              </Link>
            </Button>
          </div>
        </RevealSection>
      </section>

      {/* 3. Zoho-Style Alternating 3D Illustration Spotlights */}
      <section className="bg-gradient-to-b from-slate-100/70 to-white py-16 sm:py-20 lg:py-24 border-y border-slate-200/70">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 space-y-20">
          {/* Spotlight 1: Field Service & Spare Parts */}
          <div className="grid grid-cols-1 gap-10 lg:grid-cols-12 lg:items-center">
            <RevealSection className="lg:col-span-6 space-y-4">
              <span className="inline-flex items-center rounded-full bg-emerald-50 border border-emerald-200 px-3 py-1 text-xs font-bold text-emerald-700">
                Field Service &amp; Spare Parts
              </span>
              <h2 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900">
                Dispatch technicians with full spare-part &amp; warranty visibility.
              </h2>
              <p className="text-sm sm:text-base text-slate-600 leading-relaxed">
                Assign installation, repair, and AMC visits on the calendar, track parts issued to
                technician trunk stock, and enforce two-phase inventory validation during service
                closure.
              </p>
              <ul className="space-y-2 text-sm text-slate-700 pt-1">
                <li className="flex items-center gap-2">
                  <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0" />
                  Automatic AMC &amp; warranty coverage waiver calculation
                </li>
                <li className="flex items-center gap-2">
                  <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0" />
                  Staff spare-parts transfers &amp; return reconciliation
                </li>
              </ul>
            </RevealSection>
            <RevealSection className="lg:col-span-6" delayMs={80}>
              <ParallaxLayer speed={0.07}>
                <div className="rounded-3xl border border-slate-200/80 bg-white p-3 shadow-xl">
                  <img
                    src="/marketing/illustrations/workflow-service-3d.jpg"
                    alt="3D illustration of field service route planning, calendar, and spare parts"
                    loading="lazy"
                    className="w-full h-auto rounded-2xl object-cover"
                  />
                </div>
              </ParallaxLayer>
            </RevealSection>
          </div>

          {/* Spotlight 2: Vyapar-Inspired GST Billing & Cash+UPI */}
          <div className="grid grid-cols-1 gap-10 lg:grid-cols-12 lg:items-center">
            <RevealSection className="lg:col-span-6 lg:order-2 space-y-4">
              <span className="inline-flex items-center rounded-full bg-amber-50 border border-amber-200 px-3 py-1 text-xs font-bold text-amber-800">
                GST Billing &amp; Ledger Governance
              </span>
              <h2 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900">
                A4 &amp; 58mm POS GST invoices with Cash + UPI reconciliation.
              </h2>
              <p className="text-sm sm:text-base text-slate-600 leading-relaxed">
                Generate print-ready tax invoices, share expiry-controlled PDF links with customers,
                manage credit notes and refunds, and verify technician cash handovers to the paise.
              </p>
              <ul className="space-y-2 text-sm text-slate-700 pt-1">
                <li className="flex items-center gap-2">
                  <CheckCircle2 className="h-4 w-4 text-amber-600 shrink-0" />
                  FIFO due-invoice allocations &amp; EMI payment tracking
                </li>
                <li className="flex items-center gap-2">
                  <CheckCircle2 className="h-4 w-4 text-amber-600 shrink-0" />
                  GST filing bundles &amp; organization invoice branding
                </li>
              </ul>
            </RevealSection>
            <RevealSection className="lg:col-span-6 lg:order-1" delayMs={80}>
              <ParallaxLayer speed={0.07}>
                <div className="rounded-3xl border border-slate-200/80 bg-white p-3 shadow-xl">
                  <img
                    src="/marketing/illustrations/billing-gst-3d.jpg"
                    alt="3D illustration of GST invoicing, UPI QR payment terminal, and verified ledger"
                    loading="lazy"
                    className="w-full h-auto rounded-2xl object-cover"
                  />
                </div>
              </ParallaxLayer>
            </RevealSection>
          </div>

          {/* Spotlight 3: Enterprise RBAC Security */}
          <div className="grid grid-cols-1 gap-10 lg:grid-cols-12 lg:items-center">
            <RevealSection className="lg:col-span-6 space-y-4">
              <span className="inline-flex items-center rounded-full bg-blue-50 border border-blue-200 px-3 py-1 text-xs font-bold text-blue-700">
                Enterprise RBAC Security
              </span>
              <h2 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900">
                6 permanent security roles &amp; 44 micro-level permissions.
              </h2>
              <p className="text-sm sm:text-base text-slate-600 leading-relaxed">
                Keep Staff Master Roles separate from Security Roles. Assign Administrator, Branch
                Manager, Sales Executive, Service Technician, Accounts, Support Agent, or custom
                roles—enforced at both UI routes and backend APIs.
              </p>
              <ul className="space-y-2 text-sm text-slate-700 pt-1">
                <li className="flex items-center gap-2">
                  <CheckCircle2 className="h-4 w-4 text-blue-600 shrink-0" />
                  WhatsApp credential sharing on new user registration
                </li>
                <li className="flex items-center gap-2">
                  <CheckCircle2 className="h-4 w-4 text-blue-600 shrink-0" />
                  401/403 route &amp; API enforcement across every module
                </li>
              </ul>
            </RevealSection>
            <RevealSection className="lg:col-span-6" delayMs={80}>
              <ParallaxLayer speed={0.07}>
                <div className="rounded-3xl border border-slate-200/80 bg-white p-3 shadow-xl">
                  <img
                    src="/marketing/illustrations/security-rbac-3d.jpg"
                    alt="3D illustration of RBAC security shield and 6 role cards"
                    loading="lazy"
                    className="w-full h-auto rounded-2xl object-cover"
                  />
                </div>
              </ParallaxLayer>
            </RevealSection>
          </div>
        </div>
      </section>

      {/* 4. Before vs. With Vyavastha Comparison */}
      <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8 lg:py-20">
        <RevealSection className="text-center max-w-2xl mx-auto">
          <div className="text-xs font-bold uppercase tracking-wider text-[#1e3a5f]">
            Why Teams Switch
          </div>
          <h2 className="mt-2 text-2xl sm:text-3xl font-bold tracking-tight text-slate-900">
            Replace fragmented spreadsheets with governed workflows.
          </h2>
        </RevealSection>

        <div className="mt-10 grid grid-cols-1 gap-6 md:grid-cols-2">
          <RevealSection>
            <div className="h-full rounded-2xl border border-rose-200/80 bg-rose-50/40 p-6 space-y-4">
              <div className="text-xs font-bold uppercase tracking-wider text-rose-700">
                Without Vyavastha ERP
              </div>
              <ul className="space-y-3 text-sm text-slate-700">
                {[
                  "Leads tracked in scattered sheets with missed follow-ups",
                  "No visibility into spare parts held by field technicians",
                  "Manual warranty/AMC checks and unverified cash collections",
                  "Shared logins with zero module-level access restrictions",
                ].map((item) => (
                  <li key={item} className="flex items-start gap-2.5">
                    <XCircle className="h-4 w-4 shrink-0 text-rose-500 mt-0.5" />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </div>
          </RevealSection>

          <RevealSection delayMs={80}>
            <div className="h-full rounded-2xl border border-emerald-200/80 bg-emerald-50/40 p-6 space-y-4">
              <div className="text-xs font-bold uppercase tracking-wider text-emerald-700">
                With Vyavastha ERP
              </div>
              <ul className="space-y-3 text-sm text-slate-800 font-medium">
                {[
                  "Unified lead funnel, quotations, sales orders & referral payouts",
                  "Real-time store & technician trunk stock with reorder alerts",
                  "Automated AMC/warranty coverage & Cash + UPI handover verification",
                  "44 micro-level permissions enforced across every route & API",
                ].map((item) => (
                  <li key={item} className="flex items-start gap-2.5">
                    <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600 mt-0.5" />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </div>
          </RevealSection>
        </div>
      </section>

      {/* 5. End-to-End Business Workflow */}
      <section className="bg-[#0b162d] text-white py-16 sm:py-20">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <RevealSection className="flex flex-col md:flex-row md:items-end justify-between gap-4">
            <div className="max-w-2xl">
              <div className="text-xs font-bold uppercase tracking-wider text-amber-300">
                End-to-End Lifecycle
              </div>
              <h2 className="mt-2 text-2xl sm:text-3xl lg:text-4xl font-bold tracking-tight">
                From initial enquiry to recurring AMC &amp; GST filing.
              </h2>
            </div>
            <Button
              variant="outline"
              asChild
              className="border-white/20 bg-white/5 text-white hover:bg-white/15 hover:text-white shrink-0"
            >
              <Link to="/showcase">View Product Showcase</Link>
            </Button>
          </RevealSection>

          <div className="mt-10 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-5">
            {WORKFLOW_STEPS.map((step, idx) => (
              <RevealSection key={step.step} delayMs={idx * 60}>
                <div className="h-full rounded-2xl border border-white/10 bg-white/[0.06] p-5 backdrop-blur-sm hover:bg-white/[0.1] transition-colors">
                  <div className="text-xs font-mono font-bold text-amber-300">{step.step}</div>
                  <h3 className="mt-2 text-base font-bold text-white">{step.title}</h3>
                  <p className="mt-2 text-xs leading-relaxed text-slate-300">{step.detail}</p>
                </div>
              </RevealSection>
            ))}
          </div>
        </div>
      </section>

      {/* 6. Industries Preview */}
      <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 sm:py-20 lg:px-8">
        <RevealSection className="flex flex-col md:flex-row md:items-end justify-between gap-4">
          <div className="max-w-2xl">
            <div className="text-xs font-bold uppercase tracking-wider text-[#1e3a5f]">
              Industry Fit
            </div>
            <h2 className="mt-2 text-2xl sm:text-3xl lg:text-4xl font-bold tracking-tight text-slate-900">
              Purpose-built for equipment sales &amp; field service teams.
            </h2>
          </div>
          <Button variant="outline" asChild className="shrink-0">
            <Link to="/industries">Explore All Industries</Link>
          </Button>
        </RevealSection>

        <div className="mt-10 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {TARGET_INDUSTRIES.map((ind, idx) => (
            <RevealSection key={ind.id} delayMs={idx * 50}>
              <div className="h-full rounded-2xl border border-slate-200/80 bg-white p-5 shadow-2xs hover:shadow-md transition-shadow">
                <div className="flex items-center gap-2.5">
                  <span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-gradient-to-br from-[#1e3a5f] to-blue-600 text-white">
                    <Building2 className="h-4 w-4" />
                  </span>
                  <div>
                    <h3 className="text-sm font-bold text-slate-900">{ind.name}</h3>
                    <p className="text-[11px] font-medium text-slate-500">{ind.tagline}</p>
                  </div>
                </div>
                <p className="mt-3 text-xs text-slate-600 leading-relaxed">{ind.description}</p>
              </div>
            </RevealSection>
          ))}
        </div>
      </section>

      {/* 7. Final High-Contrast CTA Banner */}
      <section className="mx-auto max-w-7xl px-4 pb-16 sm:px-6 lg:px-8 lg:pb-24">
        <RevealSection>
          <div className="rounded-3xl bg-gradient-to-r from-[#0b162d] via-[#172e54] to-[#1e3a5f] px-6 py-12 sm:px-12 sm:py-14 text-white shadow-2xl flex flex-col lg:flex-row items-start lg:items-center justify-between gap-6 border border-white/10">
            <div className="max-w-xl space-y-2">
              <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-amber-300">
                <Layers className="h-4 w-4" />
                Multi-Branch Ready
              </div>
              <h2 className="text-2xl sm:text-3xl font-bold tracking-tight">
                Ready to see Vyavastha ERP in action?
              </h2>
              <p className="text-sm text-sky-100/85">
                Schedule a guided walkthrough of your sales, service, inventory, and RBAC workflows,
                or create your organization workspace directly.
              </p>
            </div>
            <div className="flex flex-col sm:flex-row gap-3 w-full lg:w-auto">
              <Button
                size="lg"
                asChild
                className="min-h-11 bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold"
              >
                <Link to="/demo">Request Free Demo</Link>
              </Button>
              <Button
                size="lg"
                variant="outline"
                asChild
                className="min-h-11 border-white/25 bg-white/10 text-white hover:bg-white/20 hover:text-white font-semibold"
              >
                <Link to="/login" search={{ tab: "register" } as never}>
                  Register Organization
                </Link>
              </Button>
            </div>
          </div>
        </RevealSection>
      </section>
    </MarketingLayout>
  );
}
