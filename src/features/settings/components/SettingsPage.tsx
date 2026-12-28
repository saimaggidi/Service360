import { useRouter, useSearch } from "@tanstack/react-router";
import { useState, useEffect, useRef } from "react";
import { AppShell } from "@/components/app-shell";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { toast } from "sonner";
import {
  Settings,
  Building,
  CreditCard,
  Lock,
  LogOut,
  Sliders,
  BellRing,
  Globe,
  Database,
  CloudLightning,
  UserCheck,
  FileText,
  ArrowRight,
  Sparkles,
  Loader2,
  ShieldAlert,
  Volume2,
  VolumeX,
} from "lucide-react";
import { getActiveUser, isAdministrator } from "@/lib/permissions";
import {
  getNotificationVolume,
  playLoudNotificationSound,
  setNotificationVolume,
} from "@/lib/notification-sound";
import { authService } from "@/features/auth/services/auth.service";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { DocumentBrandingTab } from "./DocumentBrandingTab";
import { useCompanyBranding } from "../hooks/useCompanyBranding";

export function SettingsPage() {
  const router = useRouter();
  const [currentUser, setCurrentUser] = useState(() => getActiveUser());
  const { branding, isSaving, persistBranding } = useCompanyBranding();
  const canEditOrgBranding = isAdministrator();

  // Company states - initialized from persisted organization branding
  const [companyName, setCompanyName] = useState(() => branding.companyName || currentUser.organizationName || "");
  const [companyGst, setCompanyGst] = useState(() => branding.gstin || "");
  const [companyEmail, setCompanyEmail] = useState(() => branding.companyEmail || "");
  const [companyPhone, setCompanyPhone] = useState(() => branding.companyPhone || "");
  const [invoicePrefix, setInvoicePrefix] = useState(() => branding.invoicePrefix || "INV-");
  const [gstRate, setGstRate] = useState(() => branding.defaultGstRate || "");
  const [activeTab, setActiveTab] = useState("branding");
  const dirtyGeneralRef = useRef(false);

  const updateCompanyName = (v: string) => { dirtyGeneralRef.current = true; setCompanyName(v); };
  const updateCompanyGst = (v: string) => { dirtyGeneralRef.current = true; setCompanyGst(v); };
  const updateCompanyEmail = (v: string) => { dirtyGeneralRef.current = true; setCompanyEmail(v); };
  const updateCompanyPhone = (v: string) => { dirtyGeneralRef.current = true; setCompanyPhone(v); };
  const updateInvoicePrefix = (v: string) => { dirtyGeneralRef.current = true; setInvoicePrefix(v); };
  const updateGstRate = (v: string) => { dirtyGeneralRef.current = true; setGstRate(v); };

  useEffect(() => {
    if (dirtyGeneralRef.current) return;
    if (branding.companyName !== undefined) setCompanyName(branding.companyName);
    if (branding.gstin !== undefined) setCompanyGst(branding.gstin);
    if (branding.companyEmail !== undefined) setCompanyEmail(branding.companyEmail);
    if (branding.companyPhone !== undefined) setCompanyPhone(branding.companyPhone);
    if (branding.invoicePrefix !== undefined) setInvoicePrefix(branding.invoicePrefix);
    if (branding.defaultGstRate !== undefined) setGstRate(branding.defaultGstRate);
  }, [branding]);

  useEffect(() => {
    const handleUpdate = () => {
      setCurrentUser(getActiveUser());
    };
    window.addEventListener("storage", handleUpdate);
    window.addEventListener("rbac-user-changed", handleUpdate);
    return () => {
      window.removeEventListener("storage", handleUpdate);
      window.removeEventListener("rbac-user-changed", handleUpdate);
    };
  }, []);

  // Toggle states
  const [enableSms, setEnableSms] = useState(true);
  const [enableWhatsApp, setEnableWhatsApp] = useState(true);
  const [auditLogs, setAuditLogs] = useState(true);
  const [autoBackup, setAutoBackup] = useState(false);
  const [notifVolume, setNotifVolume] = useState<number>(() => getNotificationVolume());

  const handleVolumeChange = (nextVol: number) => {
    const saved = setNotificationVolume(nextVol);
    setNotifVolume(saved);
  };

  const handleSaveSettings = async () => {
    if (!canEditOrgBranding) {
      toast.error("Only Administrators can update organization branding and invoice settings.");
      return;
    }
    const cleanName = companyName.trim();
    if (!cleanName) {
      toast.error("Registered Company Name is required.");
      return;
    }
    try {
      await persistBranding({
        companyName: cleanName,
        gstin: companyGst.trim(),
        companyEmail: companyEmail.trim(),
        companyPhone: companyPhone.trim(),
        invoicePrefix: invoicePrefix.trim() || "INV-",
        defaultGstRate: gstRate.trim(),
      });
      toast.success("ERP system parameters updated and saved!");
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Failed to save settings";
      toast.error(`Failed to save settings: ${msg}`);
    }
  };

  const handleSaveAndNextToBranding = () => {
    setActiveTab("branding");
  };

  const handleLogout = () => {
    authService.logout();
    toast.info("Logged out successfully");
    router.navigate({ to: "/login" });
  };

  return (
    <AppShell
      title="ERP System Settings"
    >
      <div className="mt-4">
        {!canEditOrgBranding && (
          <div className="mb-3 flex items-center gap-2 rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-xs font-medium text-amber-800">
            <ShieldAlert className="h-4 w-4 shrink-0" />
            Read-only mode: Only Administrator accounts can modify organization branding and GST settings.
          </div>
        )}
        <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
          <TabsList className="w-full shrink-0">
            <TabsTrigger value="branding" className="gap-1.5 py-2 px-3 text-xs"><Building className="h-3.5 w-3.5" /> Organization &amp; Branding</TabsTrigger>
            <TabsTrigger value="notifications" className="gap-1.5 py-2 px-3 text-xs"><BellRing className="h-3.5 w-3.5" /> SMS & Alert Triggers</TabsTrigger>
            <TabsTrigger value="security" className="gap-1.5 py-2 px-3 text-xs"><Lock className="h-3.5 w-3.5" /> Access & Security</TabsTrigger>
          </TabsList>

          {/* TAB 1: Unified Organization & Invoice Branding */}
          <TabsContent value="branding" className="mt-4">
            <DocumentBrandingTab
              companyName={companyName}
              companyGst={companyGst}
              companyEmail={companyEmail}
              companyPhone={companyPhone}
              invoicePrefix={invoicePrefix}
              gstRate={gstRate}
              onCompanyNameChange={updateCompanyName}
              onCompanyGstChange={updateCompanyGst}
              onCompanyEmailChange={updateCompanyEmail}
              onCompanyPhoneChange={updateCompanyPhone}
              onInvoicePrefixChange={updateInvoicePrefix}
              onGstRateChange={updateGstRate}
              onSaved={() => {
                dirtyGeneralRef.current = false;
              }}
            />
          </TabsContent>

          {/* TAB 3: SMS alerts & notifications */}
          <TabsContent value="notifications" className="mt-4 space-y-4">
            <Card className="border-border/70 shadow-[var(--shadow-elegant)]">
              <CardHeader>
                <CardTitle className="text-base font-bold">Dispatch & Alert Triggers</CardTitle>
                <CardDescription className="text-xs">Manage automated customer notifications on ticket assign or completion.</CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="flex items-center justify-between p-3 rounded-lg border bg-muted/20">
                  <div className="space-y-0.5">
                    <span className="text-xs font-bold block">Auto SMS Notifications</span>
                    <span className="text-[10px] text-muted-foreground">Send SMS status to customer when dispatching technicians.</span>
                  </div>
                  <Switch checked={enableSms} onCheckedChange={setEnableSms} />
                </div>

                <div className="flex items-center justify-between p-3 rounded-lg border bg-muted/20">
                  <div className="space-y-0.5">
                    <span className="text-xs font-bold block">WhatsApp PDF Invoice share</span>
                    <span className="text-[10px] text-muted-foreground">Automatically trigger WhatsApp alerts with Invoice copy link on payment receipt.</span>
                  </div>
                  <Switch checked={enableWhatsApp} onCheckedChange={setEnableWhatsApp} />
                </div>

                <div className="pt-2">
                  <Button
                    size="sm"
                    disabled={!canEditOrgBranding || isSaving}
                    onClick={() => void handleSaveSettings()}
                    className="gap-1.5"
                  >
                    {isSaving && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                    {isSaving ? "Saving..." : "Save Alert Preferences"}
                  </Button>
                </div>
              </CardContent>
            </Card>

            <Card className="border-border/70 shadow-[var(--shadow-elegant)]">
              <CardHeader>
                <div className="flex items-center justify-between gap-2">
                  <div>
                    <CardTitle className="text-base font-bold flex items-center gap-2">
                      {notifVolume === 0 ? (
                        <VolumeX className="h-4 w-4 text-muted-foreground" />
                      ) : (
                        <Volume2 className="h-4 w-4 text-primary" />
                      )}
                      Notification Sound Level
                    </CardTitle>
                    <CardDescription className="text-xs mt-0.5">
                      Adjust alert volume for incoming staff punch-in/out, service completion, and support notifications.
                    </CardDescription>
                  </div>
                  <Badge variant={notifVolume === 0 ? "secondary" : "default"} className="text-xs font-mono">
                    {notifVolume === 0 ? "Muted" : `${notifVolume}%`}
                  </Badge>
                </div>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="flex items-center gap-3">
                  <VolumeX className="h-4 w-4 text-muted-foreground shrink-0" />
                  <input
                    type="range"
                    min={0}
                    max={100}
                    step={5}
                    value={notifVolume}
                    onChange={(e) => handleVolumeChange(Number(e.target.value))}
                    aria-label="Notification sound volume"
                    className="w-full accent-primary cursor-pointer h-2 rounded-lg"
                  />
                  <Volume2 className="h-4 w-4 text-primary shrink-0" />
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-1.5">
                    {[
                      { label: "Mute", value: 0 },
                      { label: "Low (30%)", value: 30 },
                      { label: "Medium (65%)", value: 65 },
                      { label: "Loud (100%)", value: 100 },
                    ].map((preset) => (
                      <Button
                        key={preset.label}
                        type="button"
                        size="sm"
                        variant={notifVolume === preset.value ? "default" : "outline"}
                        onClick={() => handleVolumeChange(preset.value)}
                        className="h-7 text-xs cursor-pointer"
                      >
                        {preset.label}
                      </Button>
                    ))}
                  </div>
                  <Button
                    type="button"
                    size="sm"
                    variant="secondary"
                    onClick={() => playLoudNotificationSound(notifVolume)}
                    disabled={notifVolume === 0}
                    className="h-8 text-xs gap-1.5 cursor-pointer"
                  >
                    <Volume2 className="h-3.5 w-3.5" />
                    Test Sound
                  </Button>
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          {/* TAB 4: Security & Logout settings */}
          <TabsContent value="security" className="mt-4 space-y-4">
            <Card className="border-border/70 shadow-[var(--shadow-elegant)]">
              <CardHeader>
                <CardTitle className="text-base font-bold">Role-Based Session Details</CardTitle>
                <CardDescription className="text-xs">Verify your active credentials and ERP database backups.</CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs bg-muted/30 border p-3 rounded-lg">
                  <div>
                    <span className="text-muted-foreground block text-[10px] uppercase font-bold tracking-wider">Logged In Staff</span>
                    <span className="font-semibold text-foreground truncate block">{currentUser.name}</span>
                    <span className="text-[10px] text-muted-foreground truncate block">{currentUser.email}</span>
                  </div>
                  <div>
                    <span className="text-muted-foreground block text-[10px] uppercase font-bold tracking-wider">System Role</span>
                    <Badge variant="outline" className="mt-0.5 text-[9px] font-bold bg-primary/5 text-primary border-primary/20">
                      {currentUser.role}
                    </Badge>
                  </div>
                  <div>
                    <span className="text-muted-foreground block text-[10px] uppercase font-bold tracking-wider">Organization ID</span>
                    <span className="font-mono text-[11px] text-foreground truncate block" title={currentUser.organizationId || "Standard Org"}>
                      {currentUser.organizationId ? `${currentUser.organizationId.slice(0, 10)}...` : "Default"}
                    </span>
                  </div>
                  <div>
                    <span className="text-muted-foreground block text-[10px] uppercase font-bold tracking-wider">API Connection</span>
                    <span className="text-[11px] text-emerald-600 dark:text-emerald-400 font-semibold flex items-center gap-1">
                      <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
                      Live (Port 9000)
                    </span>
                  </div>
                </div>

                <div className="flex items-center justify-between p-3 rounded-lg border bg-muted/20">
                  <div className="space-y-0.5">
                    <span className="text-xs font-bold block">Security Audit Trails</span>
                    <span className="text-[10px] text-muted-foreground">Keep timestamps audit history logs enabled for security compliance.</span>
                  </div>
                  <Switch checked={auditLogs} onCheckedChange={setAuditLogs} />
                </div>

                <div className="flex items-center justify-between p-3 rounded-lg border bg-muted/20">
                  <div className="space-y-0.5">
                    <span className="text-xs font-bold block">Daily Automated Database Backups</span>
                    <span className="text-[10px] text-muted-foreground">Export and backup ledger/customer tables to Cloud Storage at 11:59 PM.</span>
                  </div>
                  <Switch checked={autoBackup} onCheckedChange={setAutoBackup} />
                </div>
              </CardContent>
            </Card>

            {/* Logout Box requested by the user */}
            <Card className="border-destructive/30 shadow-[var(--shadow-elegant)] bg-rose-500/5">
              <CardHeader>
                <CardTitle className="text-base font-bold text-destructive flex items-center gap-1.5">
                  <LogOut className="h-4 w-4" />
                  ERP Session Actions
                </CardTitle>
                <CardDescription className="text-slate-600 dark:text-slate-400 text-xs">
                  Terminate your active login session and log out of the command center application.
                </CardDescription>
              </CardHeader>
              <CardContent className="pt-2">
                <Button 
                  variant="destructive" 
                  onClick={handleLogout} 
                  className="font-bold flex items-center gap-1.5 cursor-pointer shadow-md shadow-destructive/15"
                >
                  <LogOut className="h-4 w-4" />
                  Log Out of Session
                </Button>
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      </div>
    </AppShell>
  );
}
