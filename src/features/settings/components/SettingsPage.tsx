import { useRouter, useSearch } from "@tanstack/react-router";
import { useState, useEffect } from "react";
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
  Smartphone,
} from "lucide-react";
import { getActiveUser, isAdministrator } from "@/lib/permissions";
import {
  getNotificationVolume,
  playLoudNotificationSound,
  setNotificationVolume,
} from "@/lib/notification-sound";
import {
  disableErpPushNotifications,
  enableErpPushNotifications,
  getErpPushStatus,
  getPlatformPushGuidance,
  isCurrentDeviceSubscribed,
  sendErpTestPush,
  updateErpPushPreferences,
  type PushPreferences,
  type PushStatusResponse,
} from "@/lib/push-notifications";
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
  const [companyEmail, setCompanyEmail] = useState(() => branding.companyEmail || currentUser.email || "");
  const [companyPhone, setCompanyPhone] = useState(() => branding.companyPhone || currentUser.mobileNumber || "");
  const [invoicePrefix, setInvoicePrefix] = useState(() => branding.invoicePrefix || "INV-");
  const [gstRate, setGstRate] = useState(() => branding.defaultGstRate || "");
  const [activeTab, setActiveTab] = useState("general");

  useEffect(() => {
    if (branding.companyName) setCompanyName(branding.companyName);
    if (branding.gstin !== undefined) setCompanyGst(branding.gstin);
    if (branding.companyEmail !== undefined) setCompanyEmail(branding.companyEmail);
    if (branding.companyPhone !== undefined) setCompanyPhone(branding.companyPhone);
    if (branding.invoicePrefix !== undefined) setInvoicePrefix(branding.invoicePrefix);
    if (branding.defaultGstRate !== undefined) setGstRate(branding.defaultGstRate);
  }, [branding]);

  useEffect(() => {
    const handleUpdate = () => {
      const active = getActiveUser();
      setCurrentUser(active);
      if (active.organizationName) setCompanyName(active.organizationName);
      if (active.email) setCompanyEmail(active.email);
      if (active.mobileNumber) setCompanyPhone(active.mobileNumber);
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
  const [pushStatus, setPushStatus] = useState<PushStatusResponse | null>(null);
  const [deviceSubscribed, setDeviceSubscribed] = useState(false);
  const [pushBusy, setPushBusy] = useState(false);
  const [pushPrefs, setPushPrefs] = useState<PushPreferences>({
    pushEnabled: true,
    customerAlerts: true,
    purchaseAlerts: true,
    salesAlerts: true,
    paymentAlerts: true,
    inventoryAlerts: true,
    serviceAlerts: true,
    systemAlerts: true,
  });

  useEffect(() => {
    void isCurrentDeviceSubscribed().then(setDeviceSubscribed);
    void getErpPushStatus()
      .then((status) => {
        setPushStatus(status);
        if (status?.preferences) setPushPrefs(status.preferences);
      })
      .catch(() => {});
  }, []);

  const handleToggleDevicePush = async () => {
    try {
      setPushBusy(true);
      if (deviceSubscribed) {
        await disableErpPushNotifications();
        setDeviceSubscribed(false);
        toast.info("Background push disabled on this device.");
      } else {
        await enableErpPushNotifications();
        setDeviceSubscribed(true);
        toast.success("Background push enabled on this device!");
      }
      const next = await getErpPushStatus().catch(() => null);
      if (next) setPushStatus(next);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to update push subscription");
    } finally {
      setPushBusy(false);
    }
  };

  const handlePrefToggle = async (key: keyof PushPreferences, value: boolean) => {
    const prev = pushPrefs;
    const optimistic = { ...pushPrefs, [key]: value };
    setPushPrefs(optimistic);
    try {
      const saved = await updateErpPushPreferences({ [key]: value });
      setPushPrefs(saved);
      toast.success("Notification preference saved");
    } catch (err) {
      setPushPrefs(prev);
      toast.error(err instanceof Error ? err.message : "Failed to save preference");
    }
  };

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

  const handleLogout = () => {
    authService.logout();
    toast.info("Logged out successfully");
    router.navigate({ to: "/login" });
  };

  return (
    <AppShell
      title="ERP System Settings"
      subtitle="Configure enterprise parameters, taxation, branch billing patterns, and session controls"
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
            <TabsTrigger value="general" className="gap-1.5 py-2 px-3 text-xs"><Building className="h-3.5 w-3.5" /> General Organization</TabsTrigger>
            <TabsTrigger value="branding" className="gap-1.5 py-2 px-3 text-xs"><FileText className="h-3.5 w-3.5" /> Invoice & Branding</TabsTrigger>
            <TabsTrigger value="billing" className="gap-1.5 py-2 px-3 text-xs"><CreditCard className="h-3.5 w-3.5" /> Billing & GST</TabsTrigger>
            <TabsTrigger value="notifications" className="gap-1.5 py-2 px-3 text-xs"><BellRing className="h-3.5 w-3.5" /> SMS & Alert Triggers</TabsTrigger>
            <TabsTrigger value="security" className="gap-1.5 py-2 px-3 text-xs"><Lock className="h-3.5 w-3.5" /> Access & Security</TabsTrigger>
          </TabsList>

          {/* TAB 1: General Settings */}
          <TabsContent value="general" className="mt-4 space-y-4">
            <Card className="border-border/70 shadow-[var(--shadow-elegant)]">
              <CardHeader>
                <CardTitle className="text-base font-bold">Company Profile Settings</CardTitle>
                <CardDescription className="text-xs">Setup organization identity used across billings and correspondence.</CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="space-y-1.5">
                    <Label htmlFor="org-name" className="text-xs font-semibold">Registered Company Name</Label>
                    <Input id="org-name" value={companyName} onChange={e => setCompanyName(e.target.value)} />
                  </div>
                  <div className="space-y-1.5">
                    <Label htmlFor="org-gst" className="text-xs font-semibold">GSTIN Identification Code</Label>
                    <Input id="org-gst" value={companyGst} onChange={e => setCompanyGst(e.target.value)} />
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="space-y-1.5">
                    <Label htmlFor="org-email" className="text-xs font-semibold">Support Desk Email</Label>
                    <Input id="org-email" type="email" value={companyEmail} onChange={e => setCompanyEmail(e.target.value)} />
                  </div>
                  <div className="space-y-1.5">
                    <Label htmlFor="org-phone" className="text-xs font-semibold">Office Hotlines</Label>
                    <Input id="org-phone" value={companyPhone} onChange={e => setCompanyPhone(e.target.value)} />
                  </div>
                </div>

                {/* Direct quick-link to Document Branding */}
                <div className="p-3.5 bg-primary/5 rounded-lg border border-primary/20 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 mt-2">
                  <div className="flex items-center gap-3">
                    <div className="h-9 w-9 rounded-lg bg-primary/10 flex items-center justify-center text-primary shrink-0">
                      <Sparkles className="h-4 w-4" />
                    </div>
                    <div>
                      <p className="text-xs font-semibold text-foreground">Need to upload Company Logo or Authorized Signature?</p>
                      <p className="text-[11px] text-muted-foreground">Configure your official seal stamp, high-resolution logo, and signatory credentials for invoices.</p>
                    </div>
                  </div>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    className="h-8 text-xs font-semibold gap-1.5 shrink-0 bg-background hover:bg-primary hover:text-primary-foreground border-primary/30 transition-colors"
                    onClick={() => setActiveTab("branding")}
                  >
                    Configure Branding <ArrowRight className="h-3.5 w-3.5" />
                  </Button>
                </div>

                <div className="pt-2">
                  <Button
                    size="sm"
                    disabled={!canEditOrgBranding || isSaving}
                    onClick={() => void handleSaveSettings()}
                    className="gap-1.5"
                  >
                    {isSaving && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                    {isSaving ? "Saving..." : "Save General Config"}
                  </Button>
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          {/* TAB 2: Document & Invoice Branding */}
          <TabsContent value="branding" className="mt-4">
            <DocumentBrandingTab
              companyName={companyName}
              companyGst={companyGst}
              companyEmail={companyEmail}
              companyPhone={companyPhone}
              invoicePrefix={invoicePrefix}
              gstRate={gstRate}
            />
          </TabsContent>

          {/* TAB 2: Billing & GST settings */}
          <TabsContent value="billing" className="mt-4 space-y-4">
            <Card className="border-border/70 shadow-[var(--shadow-elegant)]">
              <CardHeader>
                <CardTitle className="text-base font-bold">Taxation & Transaction Parameters</CardTitle>
                <CardDescription className="text-xs">Define invoice sequences and tax percentages globally.</CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="space-y-1.5">
                    <Label className="text-xs font-semibold">Default Billing GST Rate (%)</Label>
                    <Select value={gstRate} onValueChange={setGstRate}>
                      <SelectTrigger>
                        <SelectValue placeholder="GST Rate" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="0">0% (Exempt)</SelectItem>
                        <SelectItem value="5">5% (Essential Spares)</SelectItem>
                        <SelectItem value="12">12% (Standard Services)</SelectItem>
                        <SelectItem value="18">18% (Standard CGST/SGST)</SelectItem>
                        <SelectItem value="28">28% (Luxury Parts)</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="space-y-1.5">
                    <Label htmlFor="inv-prefix" className="text-xs font-semibold">Invoice Sequence Prefix</Label>
                    <Input id="inv-prefix" value={invoicePrefix} onChange={e => setInvoicePrefix(e.target.value)} />
                  </div>
                </div>

                <div className="pt-2">
                  <Button
                    size="sm"
                    disabled={!canEditOrgBranding || isSaving}
                    onClick={() => void handleSaveSettings()}
                    className="gap-1.5"
                  >
                    {isSaving && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                    {isSaving ? "Applying..." : "Apply Billing Changes"}
                  </Button>
                </div>
              </CardContent>
            </Card>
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

            <Card className="border-border/70 shadow-[var(--shadow-elegant)]">
              <CardHeader>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <CardTitle className="text-base font-bold flex items-center gap-2">
                      <Smartphone className="h-4 w-4 text-primary" />
                      Background Push Notifications
                    </CardTitle>
                    <CardDescription className="text-xs mt-0.5">
                      Receive real-time system notifications even when this browser tab is closed or your mobile screen is locked.
                    </CardDescription>
                  </div>
                  <Badge variant={deviceSubscribed ? "default" : "secondary"} className="text-xs">
                    {deviceSubscribed ? "This Device Active" : "Not Subscribed"}
                    {pushStatus ? ` · ${pushStatus.activeDeviceCount} device(s)` : ""}
                  </Badge>
                </div>
              </CardHeader>
              <CardContent className="space-y-4">
                {getPlatformPushGuidance().reason && (
                  <div className="rounded-lg border border-amber-500/30 bg-amber-500/10 p-3 text-xs text-amber-800 dark:text-amber-300">
                    {getPlatformPushGuidance().reason}
                  </div>
                )}

                <div className="flex flex-wrap items-center gap-2">
                  <Button
                    type="button"
                    size="sm"
                    variant={deviceSubscribed ? "outline" : "default"}
                    disabled={pushBusy || !getPlatformPushGuidance().supported}
                    onClick={() => void handleToggleDevicePush()}
                    className="gap-1.5 cursor-pointer"
                  >
                    {pushBusy && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                    {deviceSubscribed ? "Disable on This Device" : "Enable Background Push"}
                  </Button>
                  {deviceSubscribed && (
                    <Button
                      type="button"
                      size="sm"
                      variant="secondary"
                      onClick={() =>
                        void sendErpTestPush()
                          .then(() => toast.success("Background push sent! Close or minimize this tab to test."))
                          .catch((err) =>
                            toast.error(err instanceof Error ? err.message : "Test push failed"),
                          )
                      }
                      className="gap-1.5 cursor-pointer"
                    >
                      <BellRing className="h-3.5 w-3.5" />
                      Send Test Background Push
                    </Button>
                  )}
                </div>

                <div className="flex items-center justify-between p-3 rounded-lg border bg-primary/5">
                  <div className="space-y-0.5">
                    <span className="text-xs font-bold block">Master Push Notifications</span>
                    <span className="text-[10px] text-muted-foreground">
                      Enable or pause background push alerts across all your subscribed devices.
                    </span>
                  </div>
                  <Switch
                    checked={pushPrefs.pushEnabled}
                    onCheckedChange={(v) => void handlePrefToggle("pushEnabled", v)}
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {(
                    [
                      { key: "serviceAlerts", label: "Service Management", desc: "Assigned, accepted, completed & closed calls" },
                      { key: "paymentAlerts", label: "Payments & 10 AM Due Reminders", desc: "Payment receipts, partials & daily 10 AM due alerts" },
                      { key: "salesAlerts", label: "Sales & Invoices", desc: "New sales orders, invoices & cancellations" },
                      { key: "customerAlerts", label: "Customer Management", desc: "New customers & profile updates" },
                      { key: "purchaseAlerts", label: "Purchase Management", desc: "Purchase orders created, approved & cancelled" },
                      { key: "inventoryAlerts", label: "Inventory Alerts", desc: "Low stock, out-of-stock & stock adjustments" },
                      { key: "systemAlerts", label: "Support & System Announcements", desc: "Support ticket updates & system alerts" },
                    ] as Array<{ key: keyof PushPreferences; label: string; desc: string }>
                  ).map((item) => (
                    <div
                      key={item.key}
                      className="flex items-center justify-between p-3 rounded-lg border bg-muted/20 gap-2"
                    >
                      <div className="space-y-0.5 min-w-0">
                        <span className="text-xs font-semibold block truncate">{item.label}</span>
                        <span className="text-[10px] text-muted-foreground block">{item.desc}</span>
                      </div>
                      <Switch
                        checked={pushPrefs[item.key]}
                        disabled={!pushPrefs.pushEnabled}
                        onCheckedChange={(v) => void handlePrefToggle(item.key, v)}
                      />
                    </div>
                  ))}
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
