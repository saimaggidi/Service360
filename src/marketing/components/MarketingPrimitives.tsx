import React, { useEffect, useRef, useState } from "react";
import { cn } from "@/lib/utils";
import {
  BarChart3,
  CheckCircle2,
  ClipboardList,
  LayoutDashboard,
  Package,
  ShieldCheck,
  Users,
  Wallet,
  Wrench,
} from "lucide-react";

function usePrefersReducedMotion(): boolean {
  const [reduced, setReduced] = useState(false);

  useEffect(() => {
    if (typeof window === "undefined" || typeof window.matchMedia !== "function") return;
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    setReduced(mq.matches);
    const handler = (e: MediaQueryListEvent) => setReduced(e.matches);
    mq.addEventListener("change", handler);
    return () => mq.removeEventListener("change", handler);
  }, []);

  return reduced;
}

/**
 * GPU-composited scroll reveal wrapper using IntersectionObserver.
 * Respects `prefers-reduced-motion`.
 */
export function RevealSection({
  children,
  className,
  delayMs = 0,
}: {
  children: React.ReactNode;
  className?: string;
  delayMs?: number;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const reducedMotion = usePrefersReducedMotion();
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    if (reducedMotion) {
      setVisible(true);
      return;
    }
    const el = ref.current;
    if (!el || typeof IntersectionObserver === "undefined") {
      setVisible(true);
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0]?.isIntersecting) {
          setVisible(true);
          observer.disconnect();
        }
      },
      { threshold: 0.1 }
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, [reducedMotion]);

  return (
    <div
      ref={ref}
      style={
        reducedMotion
          ? undefined
          : {
              transitionDelay: `${Math.min(delayMs, 300)}ms`,
            }
      }
      className={cn(
        "transition-[opacity,transform] duration-500 ease-out",
        visible ? "opacity-100 translate-y-0" : "opacity-0 translate-y-4",
        className
      )}
    >
      {children}
    </div>
  );
}

/**
 * Lightweight desktop-only parallax wrapper using requestAnimationFrame.
 * Automatically disabled on <1024px viewports and `prefers-reduced-motion`.
 */
export function ParallaxLayer({
  children,
  speed = 0.08,
  className,
}: {
  children: React.ReactNode;
  speed?: number;
  className?: string;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const reducedMotion = usePrefersReducedMotion();

  useEffect(() => {
    if (reducedMotion || typeof window === "undefined") return;
    if (window.innerWidth < 1024) return;

    let rafId = 0;
    const update = () => {
      const el = ref.current;
      if (!el) return;
      const rect = el.getBoundingClientRect();
      const centerOffset = rect.top + rect.height / 2 - window.innerHeight / 2;
      const shift = Math.max(-32, Math.min(32, centerOffset * speed * -0.28));
      el.style.transform = `translate3d(0, ${shift.toFixed(1)}px, 0)`;
    };

    const onScroll = () => {
      cancelAnimationFrame(rafId);
      rafId = requestAnimationFrame(update);
    };

    update();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener("scroll", onScroll);
    };
  }, [speed, reducedMotion]);

  return (
    <div ref={ref} className={cn("will-change-transform", className)}>
      {children}
    </div>
  );
}

/**
 * Mouse-reactive 3D tilt container for desktop hero & showcase stages.
 * Automatically disabled on touch/mobile (<1024px) and `prefers-reduced-motion`.
 */
export function Interactive3DStage({
  children,
  className,
}: {
  children: React.ReactNode;
  className?: string;
}) {
  const reducedMotion = usePrefersReducedMotion();
  const [tilt, setTilt] = useState({ rx: 2.5, ry: -3.5 });

  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    if (reducedMotion || typeof window === "undefined" || window.innerWidth < 1024) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const px = (e.clientX - rect.left) / rect.width - 0.5;
    const py = (e.clientY - rect.top) / rect.height - 0.5;
    setTilt({
      rx: Number((-py * 6).toFixed(2)),
      ry: Number((px * 7).toFixed(2)),
    });
  };

  const handleMouseLeave = () => {
    setTilt({ rx: 2.5, ry: -3.5 });
  };

  return (
    <div
      onMouseMove={handleMouseMove}
      onMouseLeave={handleMouseLeave}
      className={cn("relative lg:[perspective:1400px]", className)}
    >
      <div
        style={
          reducedMotion
            ? undefined
            : {
                transform: `rotateX(${tilt.rx}deg) rotateY(${tilt.ry}deg)`,
              }
        }
        className="transition-transform duration-300 ease-out lg:transform-gpu max-lg:[transform:none!important]"
      >
        {children}
      </div>
    </div>
  );
}

/**
 * Reusable 3D-perspective browser mockup frame for ERP screenshots and previews.
 */
export function BrowserMockupFrame({
  title,
  url = "app.vyavastha.erp",
  children,
  className,
  tilt = true,
}: {
  title: string;
  url?: string;
  children: React.ReactNode;
  className?: string;
  tilt?: boolean;
}) {
  const frame = (
    <div className="rounded-2xl border border-white/20 bg-slate-950/95 shadow-[0_32px_90px_-20px_rgba(2,6,23,0.75)] overflow-hidden ring-1 ring-sky-400/20">
      {/* Browser Chrome */}
      <div className="flex items-center justify-between gap-3 border-b border-white/10 bg-slate-900/95 px-4 py-2.5">
        <div className="flex items-center gap-1.5 shrink-0">
          <span className="h-2.5 w-2.5 rounded-full bg-rose-400/90" />
          <span className="h-2.5 w-2.5 rounded-full bg-amber-400/90" />
          <span className="h-2.5 w-2.5 rounded-full bg-emerald-400/90" />
        </div>
        <div className="min-w-0 flex-1 max-w-xs mx-auto rounded-md bg-slate-800/90 border border-white/10 px-3 py-1 text-center text-[11px] font-mono text-slate-300 truncate">
          {url}
        </div>
        <span className="hidden sm:inline-block text-[10px] font-medium text-sky-200/80 truncate max-w-[150px]">
          {title}
        </span>
      </div>
      <div className="bg-slate-50">{children}</div>
    </div>
  );

  if (!tilt) {
    return <div className={className}>{frame}</div>;
  }

  return <Interactive3DStage className={className}>{frame}</Interactive3DStage>;
}

/**
 * Rich architectural preview of the live Vyavastha ERP Executive Dashboard workspace,
 * using Odoo/Zoho-inspired jewel-tone accents and strictly verified module names.
 */
export function ErpWorkspacePreview() {
  const kpiCards = [
    {
      label: "Sales & CRM",
      value: "Lead to Order",
      icon: BarChart3,
      tone: "text-blue-600 bg-blue-500/12",
      bar: "bg-blue-500 w-4/5",
    },
    {
      label: "Service Ops",
      value: "Work Queue",
      icon: Wrench,
      tone: "text-emerald-600 bg-emerald-500/12",
      bar: "bg-emerald-500 w-3/4",
    },
    {
      label: "Contracts",
      value: "AMC & Warranty",
      icon: ShieldCheck,
      tone: "text-amber-600 bg-amber-500/12",
      bar: "bg-amber-500 w-5/6",
    },
    {
      label: "GST Finance",
      value: "Cash + UPI Sync",
      icon: Wallet,
      tone: "text-violet-600 bg-violet-500/12",
      bar: "bg-violet-500 w-4/5",
    },
  ];

  const queueItems = [
    {
      title: "Installation & Commissioning",
      meta: "Calendar · Route Planning · Spares",
      status: "Scheduled",
      pill: "bg-sky-50 text-sky-700 border-sky-200",
    },
    {
      title: "Preventive AMC Visit",
      meta: "Warranty / AMC Waiver · Checklist",
      status: "In Progress",
      pill: "bg-amber-50 text-amber-700 border-amber-200",
    },
    {
      title: "GST Tax Invoice & PDF Share",
      meta: "A4 / 58mm POS PDF · Public Token",
      status: "Ready",
      pill: "bg-emerald-50 text-emerald-700 border-emerald-200",
    },
  ];

  return (
    <div className="grid grid-cols-1 md:grid-cols-[195px_1fr] bg-[#f8fafc] text-slate-900 min-h-[350px]">
      {/* Mini ERP Sidebar */}
      <div className="hidden md:flex flex-col justify-between bg-gradient-to-b from-[#0f1f3d] to-[#162b52] text-slate-200 p-3.5 border-r border-slate-800">
        <div className="space-y-4">
          <div className="flex items-center gap-2 px-1">
            <div className="grid h-7 w-7 place-items-center rounded-md bg-white p-1 shadow-xs">
              <img src="/brand/vyavast-icon.png" alt="VYAVAST" className="h-full w-full object-contain" />
            </div>
            <img
              src="/brand/vyavast-wordmark-white.png"
              alt="VYAVAST"
              className="h-3.5 w-auto object-contain"
            />
          </div>

          <div className="space-y-1 text-[11px]">
            {[
              { label: "Dashboard", icon: LayoutDashboard, active: true },
              { label: "Leads & CRM", icon: BarChart3 },
              { label: "Service Calls", icon: ClipboardList },
              { label: "Inventory", icon: Package },
              { label: "Users & RBAC", icon: Users },
            ].map((item) => {
              const Icon = item.icon;
              return (
                <div
                  key={item.label}
                  className={cn(
                    "flex items-center gap-2 rounded-lg px-2.5 py-1.5 font-medium transition-colors",
                    item.active ? "bg-white/15 text-white shadow-2xs" : "text-slate-300/80"
                  )}
                >
                  <Icon className="h-3.5 w-3.5 shrink-0" />
                  <span className="truncate">{item.label}</span>
                </div>
              );
            })}
          </div>
        </div>

        <div className="rounded-lg bg-white/10 border border-white/15 p-2.5 text-[10px] text-slate-200">
          <div className="font-semibold text-white">RBAC Protected</div>
          <div className="text-sky-200/80 mt-0.5">6 Permanent + Custom Roles</div>
        </div>
      </div>

      {/* Main Command Center Area */}
      <div className="p-4 sm:p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 pb-3">
          <div>
            <div className="text-xs font-bold text-slate-900">Executive Command Center</div>
            <div className="text-[11px] text-slate-500">
              Multi-branch sales, service operations &amp; financial governance
            </div>
          </div>
          <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/10 border border-emerald-500/25 px-2.5 py-0.5 text-[10px] font-semibold text-emerald-700">
            <CheckCircle2 className="h-3 w-3" />
            Live Org Workspace
          </span>
        </div>

        <div className="grid grid-cols-2 lg:grid-cols-4 gap-2.5">
          {kpiCards.map((card) => {
            const Icon = card.icon;
            return (
              <div
                key={card.label}
                className="rounded-xl border border-slate-200/90 bg-white p-3 shadow-2xs space-y-2"
              >
                <div className="flex items-center justify-between gap-1">
                  <span className="text-[10px] font-semibold text-slate-500">{card.label}</span>
                  <span className={cn("grid h-6 w-6 place-items-center rounded-md", card.tone)}>
                    <Icon className="h-3.5 w-3.5" />
                  </span>
                </div>
                <div className="text-[11px] font-bold text-slate-900">{card.value}</div>
                <div className="h-1 w-full rounded-full bg-slate-100 overflow-hidden">
                  <div className={cn("h-full rounded-full", card.bar)} />
                </div>
              </div>
            );
          })}
        </div>

        <div className="rounded-xl border border-slate-200/90 bg-white p-3.5 space-y-2.5 shadow-2xs">
          <div className="flex items-center justify-between text-xs font-semibold text-slate-800">
            <span>Operational Workflow Queue</span>
            <span className="text-[10px] font-medium text-slate-400">End-to-End ERP</span>
          </div>
          <div className="divide-y divide-slate-100">
            {queueItems.map((row) => (
              <div
                key={row.title}
                className="flex items-center justify-between gap-2 py-2 first:pt-0 last:pb-0"
              >
                <div className="min-w-0">
                  <div className="text-xs font-semibold text-slate-800 truncate">{row.title}</div>
                  <div className="text-[10px] text-slate-500 truncate">{row.meta}</div>
                </div>
                <span
                  className={cn(
                    "shrink-0 rounded-full border px-2 py-0.5 text-[10px] font-semibold",
                    row.pill
                  )}
                >
                  {row.status}
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
