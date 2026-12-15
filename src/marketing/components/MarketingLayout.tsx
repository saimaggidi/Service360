import React, { useState } from "react";
import { Link, useRouterState } from "@tanstack/react-router";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetTrigger } from "@/components/ui/sheet";
import { ArrowRight, Menu, ShieldCheck, X } from "lucide-react";
import { cn } from "@/lib/utils";

const NAV_LINKS = [
  { label: "Home", to: "/" },
  { label: "About", to: "/about" },
  { label: "Features", to: "/features" },
  { label: "Industries", to: "/industries" },
  { label: "Showcase", to: "/showcase" },
  { label: "Contact", to: "/contact" },
] as const;

export function BrandLogo({ darkSurface = false }: { darkSurface?: boolean }) {
  return (
    <Link to="/" className="flex items-center gap-2.5 shrink-0 group focus:outline-none">
      <div
        className={cn(
          "grid h-9 w-9 shrink-0 place-items-center rounded-xl p-1.5 shadow-xs transition-transform group-hover:scale-105",
          darkSurface ? "bg-white" : "bg-white border border-slate-200/80"
        )}
      >
        <img
          src="/brand/vyavast-icon.png"
          alt="Vyavastha ERP"
          className="h-full w-full object-contain"
        />
      </div>
      <div className="flex items-center leading-none">
        <img
          src="/brand/vyavast-wordmark-white.png"
          alt="VYAVAST"
          className={cn(
            "h-4.5 w-auto max-w-[132px] object-contain object-left",
            !darkSurface && "brightness-0"
          )}
        />
      </div>
    </Link>
  );
}

export function MarketingHeader() {
  const pathname = useRouterState({ select: (s) => s.location.pathname });
  const [mobileOpen, setMobileOpen] = useState(false);

  const isLinkActive = (to: string) => {
    if (to === "/") return pathname === "/" || pathname === "/welcome";
    return pathname === to || pathname.startsWith(`${to}/`);
  };

  return (
    <header className="sticky top-0 z-50 border-b border-slate-200/80 bg-white/90 backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
        <BrandLogo />

        {/* Desktop Navigation */}
        <nav aria-label="Main navigation" className="hidden lg:flex items-center gap-1">
          {NAV_LINKS.map((item) => {
            const active = isLinkActive(item.to);
            return (
              <Link
                key={item.to}
                to={item.to}
                className={cn(
                  "rounded-lg px-3 py-2 text-sm font-medium transition-colors",
                  active
                    ? "bg-slate-100 text-[#1e3a5f] font-semibold"
                    : "text-slate-600 hover:bg-slate-50 hover:text-slate-900"
                )}
              >
                {item.label}
              </Link>
            );
          })}
        </nav>

        {/* Desktop Actions */}
        <div className="hidden lg:flex items-center gap-2.5 shrink-0">
          <Button variant="ghost" size="sm" asChild className="h-9 text-sm font-medium text-slate-700">
            <Link to="/login">Sign In</Link>
          </Button>
          <Button
            size="sm"
            asChild
            className="h-9 bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold shadow-xs gap-1.5 px-4"
          >
            <Link to="/demo">
              Free Demo
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </Button>
        </div>

        {/* Mobile / Tablet Actions + Drawer */}
        <div className="flex lg:hidden items-center gap-2">
          <Button
            size="sm"
            asChild
            className="h-9 bg-[#1e3a5f] hover:bg-[#162d4a] text-white text-xs font-semibold px-3"
          >
            <Link to="/demo">Free Demo</Link>
          </Button>

          <Sheet open={mobileOpen} onOpenChange={setMobileOpen}>
            <SheetTrigger asChild>
              <Button
                type="button"
                variant="outline"
                size="icon"
                className="h-10 w-10 border-slate-200 cursor-pointer"
                aria-label="Open navigation menu"
              >
                <Menu className="h-5 w-5 text-slate-700" />
              </Button>
            </SheetTrigger>
            <SheetContent side="right" hideCloseButton className="w-full max-w-xs p-0 flex flex-col bg-white">
              <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4">
                <BrandLogo />
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  onClick={() => setMobileOpen(false)}
                  aria-label="Close navigation menu"
                  className="h-9 w-9 cursor-pointer"
                >
                  <X className="h-5 w-5" />
                </Button>
              </div>

              <nav aria-label="Mobile navigation" className="flex-1 overflow-y-auto p-4 space-y-1">
                {NAV_LINKS.map((item) => {
                  const active = isLinkActive(item.to);
                  return (
                    <Link
                      key={item.to}
                      to={item.to}
                      onClick={() => setMobileOpen(false)}
                      className={cn(
                        "flex min-h-11 items-center rounded-xl px-3.5 py-2.5 text-sm font-medium transition-colors",
                        active
                          ? "bg-[#1e3a5f]/10 text-[#1e3a5f] font-semibold"
                          : "text-slate-700 hover:bg-slate-100"
                      )}
                    >
                      {item.label}
                    </Link>
                  );
                })}
              </nav>

              <div className="border-t border-slate-200 p-4 space-y-2.5 bg-slate-50">
                <Button
                  variant="outline"
                  asChild
                  className="w-full min-h-11 font-semibold"
                  onClick={() => setMobileOpen(false)}
                >
                  <Link to="/login">Sign In to Workspace</Link>
                </Button>
                <Button
                  asChild
                  className="w-full min-h-11 bg-[#1e3a5f] hover:bg-[#162d4a] text-white font-semibold"
                  onClick={() => setMobileOpen(false)}
                >
                  <Link to="/demo">Request Free Demo</Link>
                </Button>
              </div>
            </SheetContent>
          </Sheet>
        </div>
      </div>
    </header>
  );
}

export function MarketingFooter() {
  return (
    <footer className="bg-[#0b162d] text-slate-300 border-t border-slate-800">
      <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 gap-10 sm:grid-cols-2 lg:grid-cols-4">
          <div className="space-y-4">
            <BrandLogo darkSurface />
            <p className="text-xs leading-relaxed text-slate-400 max-w-xs">
              Enterprise Sales, Service &amp; Operations ERP built for equipment dealerships, AMC
              contract teams, field technicians, and multi-branch businesses.
            </p>
            <div className="inline-flex items-center gap-1.5 rounded-full bg-white/5 border border-white/10 px-3 py-1 text-[11px] font-medium text-sky-200">
              <ShieldCheck className="h-3.5 w-3.5 text-sky-400" />
              Multi-Tenant · RBAC · GST Ready
            </div>
          </div>

          <div>
            <h3 className="text-xs font-bold uppercase tracking-wider text-white">Platform</h3>
            <ul className="mt-4 space-y-2.5 text-xs">
              <li><Link to="/" className="hover:text-white transition-colors">Home</Link></li>
              <li><Link to="/about" className="hover:text-white transition-colors">About Vyavastha</Link></li>
              <li><Link to="/features" className="hover:text-white transition-colors">Features &amp; Modules</Link></li>
              <li><Link to="/showcase" className="hover:text-white transition-colors">Product Showcase</Link></li>
            </ul>
          </div>

          <div>
            <h3 className="text-xs font-bold uppercase tracking-wider text-white">Solutions</h3>
            <ul className="mt-4 space-y-2.5 text-xs">
              <li><Link to="/industries" className="hover:text-white transition-colors">Water Purifiers &amp; RO</Link></li>
              <li><Link to="/industries" className="hover:text-white transition-colors">Solar &amp; Energy</Link></li>
              <li><Link to="/industries" className="hover:text-white transition-colors">HVAC &amp; Surveillance</Link></li>
              <li><Link to="/industries" className="hover:text-white transition-colors">Medical &amp; Power Backup</Link></li>
            </ul>
          </div>

          <div>
            <h3 className="text-xs font-bold uppercase tracking-wider text-white">Get Started</h3>
            <ul className="mt-4 space-y-2.5 text-xs">
              <li><Link to="/demo" className="hover:text-white transition-colors">Request Free Demo</Link></li>
              <li><Link to="/contact" className="hover:text-white transition-colors">Contact Sales</Link></li>
              <li><Link to="/login" className="hover:text-white transition-colors">Sign In</Link></li>
              <li>
                <Link to="/login" search={{ tab: "register" } as never} className="hover:text-white transition-colors">
                  Register Organization
                </Link>
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-12 border-t border-slate-800/80 pt-6 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-slate-500">
          <div>© {new Date().getFullYear()} Vyavastha ERP. All rights reserved.</div>
          <div>Sales · Service Dispatch · Inventory · AMC · GST Finance · RBAC</div>
        </div>
      </div>
    </footer>
  );
}

export function MarketingLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-screen flex flex-col bg-[#f8fafc] text-slate-900 overflow-x-clip">
      <MarketingHeader />
      <main className="flex-1">{children}</main>
      <MarketingFooter />
    </div>
  );
}
