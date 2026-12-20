import React from "react";
import { useRouter } from "@tanstack/react-router";
import { ArrowRight, Building2, LogOut, ShieldCheck, Smartphone, UserCheck } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { authService } from "@/features/auth/services/auth.service";
import { getActiveUser, hasPermission } from "@/lib/permissions";
import { getFirstAuthorizedRoute } from "@/lib/route-permissions";

export function PortalSelectorPage() {
  const router = useRouter();
  const activeUser = getActiveUser();
  const isFieldAgent = activeUser.staffContext?.staffType === "Field Agent";

  const handleOpenStaffPortal = () => {
    void router.navigate({ to: "/staff-portal" as never });
  };

  const handleOpenErpWorkspace = () => {
    const erpRoute = getFirstAuthorizedRoute(hasPermission);
    void router.navigate({ to: erpRoute as never });
  };

  const handleLogout = () => {
    authService.logout();
    void router.navigate({ to: "/login" });
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-[#0b162d] via-[#132547] to-[#1e3a5f] text-white flex flex-col justify-center px-4 py-10">
      <div className="mx-auto w-full max-w-3xl space-y-6">
        {/* Header */}
        <div className="flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="grid h-10 w-10 place-items-center rounded-xl bg-white p-1.5 shadow-md">
              <img
                src="/brand/vyavast-icon.png"
                alt="VYAVAST"
                className="h-full w-full object-contain"
              />
            </div>
            <div>
              <img
                src="/brand/vyavast-wordmark-white.png"
                alt="VYAVAST"
                className="h-4 w-auto object-contain object-left"
              />
              <p className="text-xs text-sky-200/80 mt-0.5">{activeUser.organizationName}</p>
            </div>
          </div>

          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={handleLogout}
            className="border-white/20 bg-white/10 text-white hover:bg-white/20 hover:text-white gap-1.5"
          >
            <LogOut className="h-3.5 w-3.5" />
            Sign Out
          </Button>
        </div>

        {/* Greeting */}
        <div className="space-y-1">
          <Badge className="bg-amber-500/20 text-amber-200 border border-amber-400/30 hover:bg-amber-500/20">
            Dual Access Account
          </Badge>
          <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight">
            Welcome back, {activeUser.name}
          </h1>
          <p className="text-sm text-sky-100/80">
            Choose where you want to continue for this session. You can switch portals anytime.
          </p>
        </div>

        {/* Two Portal Cards */}
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          {/* Card 1: User Login (Staff Portal) */}
          <Card
            onClick={handleOpenStaffPortal}
            className="cursor-pointer border-white/15 bg-white text-slate-900 shadow-2xl transition-all hover:-translate-y-1 hover:shadow-sky-500/20"
          >
            <CardContent className="p-6 flex flex-col justify-between h-full space-y-5">
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <span className="grid h-11 w-11 place-items-center rounded-xl bg-emerald-500/15 text-emerald-600">
                    <Smartphone className="h-5 w-5" />
                  </span>
                  <Badge variant="secondary" className="bg-emerald-50 text-emerald-700">
                    {isFieldAgent ? "Field Agent" : "Office / Sales Staff"}
                  </Badge>
                </div>
                <div>
                  <h2 className="text-lg font-extrabold text-slate-900">User Login</h2>
                  <p className="text-xs text-slate-600 mt-1 leading-relaxed">
                    {isFieldAgent
                      ? "Staff Portal — Punch In/Out, Attendance, Payroll & Allowances, Targets, Assigned Services, Spares & Payments."
                      : "Staff Portal — Punch In/Out, Attendance & Leave Reports, Payroll & Allowances, and Performance Targets."}
                  </p>
                </div>
              </div>

              <Button className="w-full min-h-11 bg-emerald-600 hover:bg-emerald-500 text-white font-semibold gap-2">
                <UserCheck className="h-4 w-4" />
                Continue to User Login
                <ArrowRight className="h-4 w-4 ml-auto" />
              </Button>
            </CardContent>
          </Card>

          {/* Card 2: Organization Login (ERP Workspace) */}
          <Card
            onClick={handleOpenErpWorkspace}
            className="cursor-pointer border-white/15 bg-white text-slate-900 shadow-2xl transition-all hover:-translate-y-1 hover:shadow-amber-500/20"
          >
            <CardContent className="p-6 flex flex-col justify-between h-full space-y-5">
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <span className="grid h-11 w-11 place-items-center rounded-xl bg-[#1e3a5f]/10 text-[#1e3a5f]">
                    <Building2 className="h-5 w-5" />
                  </span>
                  <Badge variant="secondary" className="bg-blue-50 text-[#1e3a5f]">
                    {activeUser.securityRole?.name || "ERP Role"}
                  </Badge>
                </div>
                <div>
                  <h2 className="text-lg font-extrabold text-slate-900">
                    Organization Login
                  </h2>
                  <p className="text-xs text-slate-600 mt-1 leading-relaxed">
                    Organization-level ERP Dashboard &amp; role-authorized modules (CRM, billing,
                    inventory, reports &amp; administration).
                  </p>
                </div>
              </div>

              <Button className="w-full min-h-11 bg-[#1e3a5f] hover:bg-[#162d4a] text-white font-semibold gap-2">
                <ShieldCheck className="h-4 w-4" />
                Continue to Organization Login
                <ArrowRight className="h-4 w-4 ml-auto" />
              </Button>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
