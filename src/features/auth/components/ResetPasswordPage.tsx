import { useState, useMemo } from "react";
import { Link, useRouter } from "@tanstack/react-router";
import { toast } from "sonner";
import {
  AlertCircle,
  ArrowRight,
  CheckCircle2,
  Eye,
  EyeOff,
  Lock,
  Mail,
  ShieldCheck,
} from "lucide-react";
import { Card, CardDescription, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { authService } from "../services/auth.service";
import { hasPermission } from "@/lib/permissions";
import { getFirstAuthorizedRoute } from "@/lib/route-permissions";

export function ResetPasswordPage() {
  const router = useRouter();
  const { token, email } = useMemo(() => {
    if (typeof window === "undefined") return { token: "", email: "" };
    const params = new URLSearchParams(window.location.search);
    return {
      token: params.get("token")?.trim() || "",
      email: params.get("email")?.trim() || "",
    };
  }, []);

  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showNewPassword, setShowNewPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const isMissingParams = !token || !email;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (newPassword.length < 8) {
      setError("Password must be at least 8 characters long.");
      return;
    }
    if (newPassword !== confirmPassword) {
      setError("Passwords do not match.");
      return;
    }

    setIsSubmitting(true);
    try {
      const authRes = await authService.activatePasswordWithToken({
        email,
        token,
        newPassword,
      });

      const fullName =
        authRes.user.fullName?.trim() ||
        `${authRes.user.firstName || ""} ${authRes.user.lastName || ""}`.trim() ||
        authRes.user.email;
      toast.success(`Password set! Welcome to Vyavastha, ${fullName}.`);

      const portalAccess =
        authRes.user.portalAccess ??
        (authRes.user.staffContext ? (authRes.user.securityRole ? "both" : "staff_only") : "erp_only");
      if (portalAccess === "staff_only") {
        router.navigate({ to: "/staff-portal" as never });
        return;
      }
      if (portalAccess === "both") {
        router.navigate({ to: "/portal-select" as never });
        return;
      }
      router.navigate({ to: getFirstAuthorizedRoute(hasPermission) as never });
    } catch (err) {
      const msg =
        err instanceof Error && err.message
          ? err.message
          : "This activation link is invalid or has expired. Please contact your administrator.";
      setError(msg);
      toast.error(msg);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="min-h-dvh w-full bg-slate-50 flex flex-col items-center justify-center px-4 py-8">
      <div className="w-full max-w-[440px] space-y-5">
        <Link
          to="/login"
          className="flex items-center justify-center gap-2.5 hover:opacity-90 transition-opacity"
        >
          <div className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-white border border-slate-200/80 p-1.5 shadow-sm">
            <img
              src="/brand/vyavast-icon.png"
              alt="VYAVAST"
              className="h-full w-full object-contain"
            />
          </div>
          <div className="flex flex-col">
            <img
              src="/brand/vyavast-wordmark-white.png"
              alt="VYAVAST"
              className="h-4 w-auto max-w-[128px] object-contain object-left brightness-0"
            />
            <span className="text-[11px] font-medium text-slate-500 mt-0.5">
              Account Activation
            </span>
          </div>
        </Link>

        <Card className="border border-slate-200/90 bg-white shadow-[0_20px_50px_-12px_rgba(15,23,42,0.08)] rounded-2xl p-6 sm:p-8 space-y-5">
          {isMissingParams ? (
            <div className="space-y-4 text-center py-2">
              <div className="mx-auto grid h-12 w-12 place-items-center rounded-full bg-red-50 text-red-600 border border-red-200">
                <AlertCircle className="h-6 w-6" />
              </div>
              <div className="space-y-1">
                <CardTitle className="text-lg font-bold text-slate-900">
                  Invalid Activation Link
                </CardTitle>
                <CardDescription className="text-xs sm:text-sm text-slate-500">
                  This link is missing required verification details. Please open the full link
                  from your activation email or request a new one from your administrator.
                </CardDescription>
              </div>
              <Button asChild className="w-full h-10 bg-[#1e3a5f] hover:bg-[#162d4b] text-white">
                <Link to="/login">Go to Sign In</Link>
              </Button>
            </div>
          ) : (
            <>
              <div className="space-y-1.5">
                <div className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 border border-emerald-200 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-700 mb-1">
                  <ShieldCheck className="h-3.5 w-3.5" />
                  Secure Account Setup
                </div>
                <CardTitle className="text-xl sm:text-2xl font-bold tracking-tight text-slate-900">
                  Set your password
                </CardTitle>
                <CardDescription className="text-xs sm:text-sm text-slate-500">
                  Create a password to activate your account and sign in to Vyavastha.
                </CardDescription>
              </div>

              <div className="flex items-center gap-2 rounded-xl bg-slate-50 border border-slate-200 px-3 py-2.5 text-xs text-slate-700">
                <Mail className="h-4 w-4 text-slate-400 shrink-0" />
                <span className="font-mono font-medium truncate">{email}</span>
              </div>

              {error && (
                <div
                  role="alert"
                  className="flex items-center gap-2 p-3 bg-red-50 border border-red-200 rounded-xl text-xs sm:text-sm text-red-700"
                >
                  <AlertCircle className="h-4 w-4 text-red-500 shrink-0" />
                  <span>{error}</span>
                </div>
              )}

              <form onSubmit={handleSubmit} className="space-y-4">
                <div className="space-y-1.5">
                  <label
                    htmlFor="reset-new-password"
                    className="text-xs sm:text-[13px] font-semibold text-slate-700 flex items-center justify-between"
                  >
                    <span className="flex items-center gap-1.5">
                      <Lock className="h-3.5 w-3.5 text-slate-400" />
                      New Password
                    </span>
                    <span className="text-[11px] font-normal text-slate-400">Min 8 characters</span>
                  </label>
                  <div className="relative">
                    <Input
                      id="reset-new-password"
                      type={showNewPassword ? "text" : "password"}
                      autoComplete="new-password"
                      placeholder="Create a strong password"
                      value={newPassword}
                      onChange={(e) => setNewPassword(e.target.value)}
                      className="h-11 pr-11 text-sm bg-white border-slate-200 focus-visible:ring-[#163463]/20 focus-visible:border-[#163463]"
                      required
                      autoFocus
                    />
                    <button
                      type="button"
                      aria-label={showNewPassword ? "Hide password" : "Show password"}
                      onClick={() => setShowNewPassword((v) => !v)}
                      className="absolute right-2 top-1/2 -translate-y-1/2 h-8 w-8 flex items-center justify-center rounded-md text-slate-400 hover:text-slate-700 cursor-pointer"
                    >
                      {showNewPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                    </button>
                  </div>
                </div>

                <div className="space-y-1.5">
                  <label
                    htmlFor="reset-confirm-password"
                    className="text-xs sm:text-[13px] font-semibold text-slate-700 flex items-center gap-1.5"
                  >
                    <CheckCircle2 className="h-3.5 w-3.5 text-slate-400" />
                    Confirm Password
                  </label>
                  <div className="relative">
                    <Input
                      id="reset-confirm-password"
                      type={showConfirmPassword ? "text" : "password"}
                      autoComplete="new-password"
                      placeholder="Re-enter your password"
                      value={confirmPassword}
                      onChange={(e) => setConfirmPassword(e.target.value)}
                      className="h-11 pr-11 text-sm bg-white border-slate-200 focus-visible:ring-[#163463]/20 focus-visible:border-[#163463]"
                      required
                    />
                    <button
                      type="button"
                      aria-label={showConfirmPassword ? "Hide password" : "Show password"}
                      onClick={() => setShowConfirmPassword((v) => !v)}
                      className="absolute right-2 top-1/2 -translate-y-1/2 h-8 w-8 flex items-center justify-center rounded-md text-slate-400 hover:text-slate-700 cursor-pointer"
                    >
                      {showConfirmPassword ? (
                        <EyeOff className="h-4 w-4" />
                      ) : (
                        <Eye className="h-4 w-4" />
                      )}
                    </button>
                  </div>
                </div>

                <Button
                  type="submit"
                  disabled={isSubmitting}
                  className="w-full h-11 font-semibold bg-[#1e3a5f] hover:bg-[#162d4b] text-white text-sm rounded-xl shadow-sm flex items-center justify-center gap-2 cursor-pointer"
                >
                  {isSubmitting ? (
                    <div className="flex items-center gap-2">
                      <div className="h-4 w-4 animate-spin rounded-full border-2 border-white border-t-transparent" />
                      <span>Activating account...</span>
                    </div>
                  ) : (
                    <>
                      <span>Activate Account &amp; Sign In</span>
                      <ArrowRight className="h-4 w-4" />
                    </>
                  )}
                </Button>

                <div className="text-center pt-1">
                  <Link
                    to="/login"
                    className="text-xs text-slate-500 hover:text-slate-800 underline underline-offset-2"
                  >
                    Back to Sign In
                  </Link>
                </div>
              </form>
            </>
          )}
        </Card>
      </div>
    </div>
  );
}
