import React, { useEffect, useState } from "react";
import { Loader2, Save } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { superAdminApi, superAdminAuthStorage } from "../shared-components/superadmin-api";
import { SuperAdminLayout } from "../shared-components/SuperAdminLayout";

export function SettingsPage() {
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [sessionTimeoutMinutes, setSessionTimeoutMinutes] = useState("60");
  const [auditRetentionDays, setAuditRetentionDays] = useState("365");
  const [activityRetentionDays, setActivityRetentionDays] = useState("180");
  const [notifyFailedLogins, setNotifyFailedLogins] = useState(true);
  const [notifyNewOrgs, setNotifyNewOrgs] = useState(true);

  useEffect(() => {
    superAdminApi
      .getSettings()
      .then((s) => {
        setSessionTimeoutMinutes(String(s.sessionTimeoutMinutes ?? 60));
        setAuditRetentionDays(String(s.auditRetentionDays ?? 365));
        setActivityRetentionDays(String(s.activityRetentionDays ?? 180));
        setNotifyFailedLogins(Boolean(s.notifyFailedLogins));
        setNotifyNewOrgs(Boolean(s.notifyNewOrgs));
      })
      .catch((err) => toast.error(err instanceof Error ? err.message : "Failed to load settings"))
      .finally(() => setLoading(false));
  }, []);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      setSaving(true);
      await superAdminApi.updateSettings({
        sessionTimeoutMinutes: Number(sessionTimeoutMinutes),
        auditRetentionDays: Number(auditRetentionDays),
        activityRetentionDays: Number(activityRetentionDays),
        notifyFailedLogins,
        notifyNewOrgs,
      });
      toast.success("Super Admin settings saved");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to save settings");
    } finally {
      setSaving(false);
    }
  };

  return (
    <SuperAdminLayout title="Platform Security & Retention Settings" breadcrumb="Settings">
      {loading ? (
        <div className="py-12 text-center text-xs text-slate-500">
          <Loader2 className="h-4 w-4 animate-spin inline mr-2" /> Loading settings...
        </div>
      ) : (
        <form onSubmit={handleSave} className="max-w-2xl space-y-4">
          <Card>
            <CardHeader><CardTitle className="text-sm font-bold">Session &amp; Log Retention</CardTitle></CardHeader>
            <CardContent className="space-y-4 text-xs">
              <div className="grid sm:grid-cols-3 gap-3">
                <div className="space-y-1.5">
                  <Label className="text-xs">Session Timeout (mins)</Label>
                  <Input type="number" min={5} max={1440} value={sessionTimeoutMinutes} onChange={(e) => setSessionTimeoutMinutes(e.target.value)} />
                </div>
                <div className="space-y-1.5">
                  <Label className="text-xs">Audit Log Retention (days)</Label>
                  <Input type="number" min={30} max={3650} value={auditRetentionDays} onChange={(e) => setAuditRetentionDays(e.target.value)} />
                </div>
                <div className="space-y-1.5">
                  <Label className="text-xs">Activity Log Retention (days)</Label>
                  <Input type="number" min={7} max={3650} value={activityRetentionDays} onChange={(e) => setActivityRetentionDays(e.target.value)} />
                </div>
              </div>

              <div className="flex items-center justify-between pt-2">
                <div>
                  <div className="font-semibold text-slate-900">Failed Login Alerts</div>
                  <div className="text-slate-500">Surface failed authentication spikes in Notifications</div>
                </div>
                <Switch checked={notifyFailedLogins} onCheckedChange={setNotifyFailedLogins} />
              </div>

              <div className="flex items-center justify-between">
                <div>
                  <div className="font-semibold text-slate-900">New Organization Alerts</div>
                  <div className="text-slate-500">Track newly onboarded organizations on dashboard</div>
                </div>
                <Switch checked={notifyNewOrgs} onCheckedChange={setNotifyNewOrgs} />
              </div>

              <Button type="submit" disabled={saving} className="gap-1.5">
                <Save className="h-3.5 w-3.5" />
                {saving ? "Saving..." : "Save Configuration"}
              </Button>
            </CardContent>
          </Card>
        </form>
      )}
    </SuperAdminLayout>
  );
}

export function ProfilePage() {
  const stored = superAdminAuthStorage.getUser();
  const [fullName, setFullName] = useState(stored?.fullName || "");
  const [email, setEmail] = useState(stored?.email || "");
  const [savingProfile, setSavingProfile] = useState(false);

  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [savingPw, setSavingPw] = useState(false);

  const handleProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      setSavingProfile(true);
      const updated = await superAdminApi.updateProfile({ fullName, email });
      const token = superAdminAuthStorage.getToken();
      if (token) superAdminAuthStorage.setSession(token, updated);
      toast.success("Profile updated");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to update profile");
    } finally {
      setSavingProfile(false);
    }
  };

  const handlePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      setSavingPw(true);
      await superAdminApi.changePassword(currentPassword, newPassword);
      toast.success("Password updated");
      setCurrentPassword("");
      setNewPassword("");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to change password");
    } finally {
      setSavingPw(false);
    }
  };

  return (
    <SuperAdminLayout title="My Profile & Security" breadcrumb="My Profile">
      <div className="grid md:grid-cols-2 gap-4 max-w-4xl">
        <Card>
          <CardHeader><CardTitle className="text-sm font-bold">Super Admin Profile</CardTitle></CardHeader>
          <CardContent>
            <form onSubmit={handleProfile} className="space-y-3 text-xs">
              <div className="space-y-1.5">
                <Label className="text-xs">Full Name</Label>
                <Input value={fullName} onChange={(e) => setFullName(e.target.value)} />
              </div>
              <div className="space-y-1.5">
                <Label className="text-xs">Email</Label>
                <Input type="email" value={email} onChange={(e) => setEmail(e.target.value)} />
              </div>
              <Button type="submit" size="sm" disabled={savingProfile}>
                {savingProfile ? "Saving..." : "Update Profile"}
              </Button>
            </form>
          </CardContent>
        </Card>

        <Card>
          <CardHeader><CardTitle className="text-sm font-bold">Change Password</CardTitle></CardHeader>
          <CardContent>
            <form onSubmit={handlePassword} className="space-y-3 text-xs">
              <div className="space-y-1.5">
                <Label className="text-xs">Current Password</Label>
                <Input type="password" value={currentPassword} onChange={(e) => setCurrentPassword(e.target.value)} required />
              </div>
              <div className="space-y-1.5">
                <Label className="text-xs">New Password (min 10 chars)</Label>
                <Input type="password" value={newPassword} onChange={(e) => setNewPassword(e.target.value)} required minLength={10} />
              </div>
              <Button type="submit" size="sm" disabled={savingPw}>
                {savingPw ? "Updating..." : "Change Password"}
              </Button>
            </form>
          </CardContent>
        </Card>
      </div>
    </SuperAdminLayout>
  );
}
