import { useState } from "react";
import { Link } from "@tanstack/react-router";
import { Button } from "@/components/ui/button";
import { ArrowRight, CheckCircle2, Lock, ShieldCheck, Sparkles } from "lucide-react";
import { MarketingLayout } from "../components/MarketingLayout";
import {
  BrowserMockupFrame,
  ErpWorkspacePreview,
  RevealSection,
} from "../components/MarketingPrimitives";
import { cn } from "@/lib/utils";

const SHOWCASE_TABS = [
  {
    id: "workspace",
    label: "Executive Command Center",
    url: "app.vyavastha.erp/",
    summary:
      "Unified command center displaying live sales, service work queue, AMC renewals, inventory alerts, and Cash + UPI reconciliation.",
    points: [
      "Permission-gated navigation & KPI links",
      "Real-time service call schedule & technician assignment",
      "Action alerts for overdue dues, AMC expiries & low stock",
    ],
  },
  {
    id: "signin",
    label: "Workspace Sign In",
    url: "app.vyavastha.erp/login",
    summary:
      "Clean, responsive authentication experience with role-based session loading and automatic landing on each user's authorized workspace.",
    points: [
      "JWT-backed authentication with inactivity & expiry checks",
      "Loads user's exact security role & 44-permission matrix",
      "Blocks unauthorized direct URLs with 403 Access Denied",
    ],
    image: "/marketing/auth-signin.png",
    alt: "Vyavastha ERP Sign In screen",
  },
  {
    id: "register",
    label: "Organization Onboarding",
    url: "app.vyavastha.erp/login?tab=register",
    summary:
      "Self-service multi-tenant organization onboarding that provisions isolated master catalogs and 6 permanent default security roles atomically.",
    points: [
      "Provisions organization & master administrator account",
      "Seeds default master tables & 6 permanent RBAC roles",
      "Ready for staff onboarding & WhatsApp credential sharing",
    ],
    image: "/marketing/auth-register.png",
    alt: "Vyavastha ERP Organization Registration screen",
  },
] as const;

export function ShowcasePage() {
  const [activeId, setActiveId] = useState<string>(SHOWCASE_TABS[0].id);
  const activeTab = SHOWCASE_TABS.find((t) => t.id === activeId) ?? SHOWCASE_TABS[0];

  return (
    <MarketingLayout>
      <section className="bg-gradient-to-br from-[#0b162d] to-[#1e3a5f] text-white py-16 sm:py-20">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="max-w-3xl space-y-4">
            <div className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-sky-300">
              <Sparkles className="h-3.5 w-3.5" />
              Product Showcase
            </div>
            <h1 className="text-3xl sm:text-4xl lg:text-5xl font-extrabold tracking-tight">
              Inside the Vyavastha ERP workspace.
            </h1>
            <p className="text-base sm:text-lg text-sky-100/80 leading-relaxed">
              Explore the actual application architecture, onboarding experience, and operational
              dashboard screens.
            </p>
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8 lg:py-16 space-y-10">
        {/* Interactive Showcase Tabs */}
        <div className="flex flex-wrap gap-2">
          {SHOWCASE_TABS.map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveId(tab.id)}
              className={cn(
                "min-h-10 rounded-full px-4 py-2 text-xs sm:text-sm font-semibold transition-colors cursor-pointer",
                activeId === tab.id
                  ? "bg-[#1e3a5f] text-white shadow-xs"
                  : "bg-white border border-slate-200 text-slate-700 hover:bg-slate-100"
              )}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <div className="grid grid-cols-1 gap-8 lg:grid-cols-12 lg:items-center">
          <div className="lg:col-span-4 space-y-4">
            <h2 className="text-2xl font-bold text-slate-900">{activeTab.label}</h2>
            <p className="text-sm text-slate-600 leading-relaxed">{activeTab.summary}</p>
            <ul className="space-y-2.5 pt-2">
              {activeTab.points.map((pt) => (
                <li key={pt} className="flex items-start gap-2 text-xs font-medium text-slate-700">
                  <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600 mt-0.5" />
                  <span>{pt}</span>
                </li>
              ))}
            </ul>
            <div className="pt-3 flex flex-wrap gap-2.5">
              <Button asChild className="bg-[#1e3a5f] hover:bg-[#162d4a] text-white gap-1.5">
                <Link to="/demo">
                  Request Live Demo
                  <ArrowRight className="h-4 w-4" />
                </Link>
              </Button>
              <Button variant="outline" asChild>
                <Link to="/login">Sign In</Link>
              </Button>
            </div>
          </div>

          <div className="lg:col-span-8">
            <BrowserMockupFrame title={activeTab.label} url={activeTab.url}>
              {"image" in activeTab && activeTab.image ? (
                <img
                  src={activeTab.image}
                  alt={activeTab.alt}
                  loading="lazy"
                  className="w-full h-auto object-cover"
                />
              ) : (
                <ErpWorkspacePreview />
              )}
            </BrowserMockupFrame>
          </div>
        </div>

        {/* Verified Security & Governance Strip */}
        <RevealSection className="grid grid-cols-1 gap-6 md:grid-cols-2 pt-4">
          <div className="rounded-2xl border border-slate-200/80 bg-white p-6 space-y-4 shadow-2xs">
            <img
              src="/marketing/illustrations/security-rbac-3d.jpg"
              alt="3D RBAC security shield and role cards"
              loading="lazy"
              className="w-full h-48 object-cover rounded-xl border border-slate-100"
            />
            <div className="space-y-2">
              <div className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[#1e3a5f]">
                <Lock className="h-4 w-4" />
                Role-Based Access Control
              </div>
              <h3 className="text-base font-bold text-slate-900">
                Separate Staff Master Roles &amp; Security Roles
              </h3>
              <p className="text-sm text-slate-600 leading-relaxed">
                Manage employee designations independently in Masters while controlling workspace
                access with 6 permanent security role cards, custom roles, and 44 micro-level
                permissions enforced on both UI routes and backend APIs.
              </p>
            </div>
          </div>
          <div className="rounded-2xl border border-slate-200/80 bg-white p-6 space-y-4 shadow-2xs">
            <img
              src="/marketing/illustrations/billing-gst-3d.jpg"
              alt="3D GST billing and payment reconciliation"
              loading="lazy"
              className="w-full h-48 object-cover rounded-xl border border-slate-100"
            />
            <div className="space-y-2">
              <div className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-emerald-700">
                <ShieldCheck className="h-4 w-4" />
                Document &amp; Ledger Integrity
              </div>
              <h3 className="text-base font-bold text-slate-900">
                A4 &amp; 58mm POS PDFs with Public Share Tokens
              </h3>
              <p className="text-sm text-slate-600 leading-relaxed">
                Generate versioned snapshots and PDFs for invoices, quotations, and credit notes with
                expiry-controlled public share links and integer-paise payment reconciliation.
              </p>
            </div>
          </div>
        </RevealSection>
      </section>
    </MarketingLayout>
  );
}
