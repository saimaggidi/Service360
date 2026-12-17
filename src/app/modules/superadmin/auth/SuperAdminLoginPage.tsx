import React, { useEffect, useState } from "react";
import { useRouter } from "@tanstack/react-router";
import { Eye, EyeOff, Loader2, Lock, User } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { superAdminApi, superAdminAuthStorage } from "../shared-components/superadmin-api";

export function SuperAdminLoginPage() {
  const router = useRouter();
  const [identifier, setIdentifier] = useState("");
  const [password, setPassword] = useState("");
  const [showPw, setShowPw] = useState(false);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    const token = superAdminAuthStorage.getToken();
    if (!token) return;
    superAdminApi
      .me()
      .then(() => {
        void router.navigate({ to: "/superadmin/dashboard" });
      })
      .catch(() => {
        superAdminAuthStorage.clear();
      });
  }, [router]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!identifier.trim() || !password) {
      toast.error("Enter username/email and password");
      return;
    }
    try {
      setLoading(true);
      const res = await superAdminApi.login(identifier.trim(), password);
      superAdminAuthStorage.setSession(res.token, res.superAdmin);
      toast.success(`Welcome back, ${res.superAdmin.fullName}`);
      void router.navigate({ to: "/superadmin/dashboard" });
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Authentication failed");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-dvh flex items-center justify-center bg-gradient-to-br from-slate-950 via-slate-900 to-indigo-950 p-4">
      <Card className="w-full max-w-md border-slate-800 bg-slate-900/95 text-slate-100 shadow-2xl">
        <CardHeader className="space-y-3 text-center">
          <div className="mx-auto flex items-center justify-center gap-2.5">
            <div className="grid h-10 w-10 shrink-0 place-items-center rounded-lg bg-white p-1.5 shadow-xs">
              <img
                src="/brand/vyavast-icon.png"
                alt="VYAVAST"
                className="h-full w-full object-contain"
              />
            </div>
            <img
              src="/brand/vyavast-wordmark-white.png"
              alt="VYAVAST"
              className="h-5 w-auto max-w-[150px] object-contain object-left"
            />
          </div>
          <CardTitle className="text-xl font-bold tracking-tight text-white">
            Super Admin Control Panel
          </CardTitle>
          <CardDescription className="text-slate-400 text-xs">
            Authorized platform administrators only. All access and actions are audited.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="space-y-1.5">
              <Label htmlFor="sa-identifier" className="text-xs text-slate-300">
                Username or Email
              </Label>
              <div className="relative">
                <User className="h-4 w-4 text-slate-500 absolute left-3 top-1/2 -translate-y-1/2" />
                <Input
                  id="sa-identifier"
                  type="text"
                  autoComplete="username"
                  placeholder="superadmin@vyavast.com"
                  value={identifier}
                  onChange={(e) => setIdentifier(e.target.value)}
                  className="pl-9 h-11 sm:h-10 bg-slate-950 border-slate-700 text-slate-100 placeholder:text-slate-500"
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="sa-password" className="text-xs text-slate-300">
                Password
              </Label>
              <div className="relative">
                <Lock className="h-4 w-4 text-slate-500 absolute left-3 top-1/2 -translate-y-1/2" />
                <Input
                  id="sa-password"
                  type={showPw ? "text" : "password"}
                  autoComplete="current-password"
                  placeholder="Enter your password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="pl-9 pr-10 h-11 sm:h-10 bg-slate-950 border-slate-700 text-slate-100 placeholder:text-slate-500"
                />
                <button
                  type="button"
                  onClick={() => setShowPw((v) => !v)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-200"
                >
                  {showPw ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
            </div>

            <Button
              type="submit"
              disabled={loading}
              className="w-full bg-indigo-600 hover:bg-indigo-500 text-white font-semibold h-11 sm:h-10"
            >
              {loading ? <Loader2 className="h-4 w-4 animate-spin mr-2" /> : null}
              Sign In to Control Panel
            </Button>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
