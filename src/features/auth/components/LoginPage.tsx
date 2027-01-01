import { Link, useRouter } from "@tanstack/react-router";
import { hasPermission } from "@/lib/permissions";
import { getFirstAuthorizedRoute } from "@/lib/route-permissions";
import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardDescription, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { toast } from "sonner";
import {
  Lock,
  Mail,
  ShieldCheck,
  Eye,
  EyeOff,
  Building2,
  Phone,
  User,
  Sparkles,
  ArrowRight,
  AlertCircle,
} from "lucide-react";
import { authService } from "../services/auth.service";
import { RegisterOtpStep } from "./RegisterOtpStep";
import { ForgotPasswordDialog } from "./ForgotPasswordDialog";
import { ApiError } from "@/services/api/api-error";
import { APP_CONFIG } from "@/app/config/app.config";
import { isValidTenDigitPhone, sanitizePhoneInput } from "@/lib/phone";

interface LoginPageProps {
  initialTab?: "login" | "register";
}

const PW_LOCKOUT_STORAGE_KEY = "service360_pw_lockout";

function loadPwLockoutMap(): Record<string, number> {
  if (typeof window === "undefined") return {};
  try {
    const raw = localStorage.getItem(PW_LOCKOUT_STORAGE_KEY);
    return raw ? (JSON.parse(raw) as Record<string, number>) : {};
  } catch {
    return {};
  }
}

function savePwLockout(email: string, lockedUntilMs: number | null): void {
  if (typeof window === "undefined") return;
  try {
    const map = loadPwLockoutMap();
    const key = email.trim().toLowerCase();
    if (!key) return;
    if (lockedUntilMs && lockedUntilMs > Date.now()) {
      map[key] = lockedUntilMs;
    } else {
      delete map[key];
    }
    localStorage.setItem(PW_LOCKOUT_STORAGE_KEY, JSON.stringify(map));
  } catch {
    // ignore storage errors
  }
}

function formatCountdown(seconds: number): string {
  const m = Math.floor(seconds / 60);
  const s = seconds % 60;
  return `${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
}

export function LoginPage({ initialTab = "login" }: LoginPageProps) {
  const router = useRouter();
  const [activeTab, setActiveTab] = useState<"login" | "register">(initialTab);

  // Sign In States
  const [loginMethod, setLoginMethod] = useState<"password" | "otp">("password");
  const [loginEmail, setLoginEmail] = useState("");
  const [loginPassword, setLoginPassword] = useState("");
  const [showLoginPassword, setShowLoginPassword] = useState(false);
  const [isLoginSubmitting, setIsLoginSubmitting] = useState(false);
  const [loginError, setLoginError] = useState<string | null>(null);
  const [forgotOpen, setForgotOpen] = useState(false);
  const [isLoginOtpStep, setIsLoginOtpStep] = useState(false);
  const [sentLoginOtp, setSentLoginOtp] = useState<{
    email: string;
    expiresAt: number;
    resendAt: number;
    sendsLeft?: number;
  } | null>(null);
  const [pwLockUntilMap, setPwLockUntilMap] = useState<Record<string, number>>(() =>
    loadPwLockoutMap(),
  );
  const [lockNow, setLockNow] = useState(() => Date.now());

  // Register States
  const [regFirstName, setRegFirstName] = useState("");
  const [regLastName, setRegLastName] = useState("");
  const [regOrgName, setRegOrgName] = useState("");
  const [regEmail, setRegEmail] = useState("");
  const [regPhone, setRegPhone] = useState("");
  const [regPassword, setRegPassword] = useState("");
  const [showRegPassword, setShowRegPassword] = useState(false);
  const [isRegSubmitting, setIsRegSubmitting] = useState(false);
  const [regError, setRegError] = useState<string | null>(null);
  const [isOtpStep, setIsOtpStep] = useState(false);
  const [sentOtp, setSentOtp] = useState<{
    email: string;
    expiresAt: number;
    resendAt: number;
    sendsLeft?: number;
  } | null>(null);

  const normalizedLoginEmail = loginEmail.trim().toLowerCase();
  const pwLockedUntil = normalizedLoginEmail ? (pwLockUntilMap[normalizedLoginEmail] ?? 0) : 0;
  const pwLockSecondsLeft = Math.max(0, Math.ceil((pwLockedUntil - lockNow) / 1000));
  const isPasswordLocked = pwLockSecondsLeft > 0;

  useEffect(() => {
    if (pwLockedUntil <= Date.now()) return;
    setLockNow(Date.now());
    const timer = setInterval(() => {
      const now = Date.now();
      setLockNow(now);
      if (now >= pwLockedUntil) {
        savePwLockout(normalizedLoginEmail, null);
        setPwLockUntilMap(loadPwLockoutMap());
      }
    }, 1000);
    return () => clearInterval(timer);
  }, [pwLockedUntil, normalizedLoginEmail]);

  useEffect(() => {
    // Check if query parameter specifies register
    if (typeof window !== "undefined") {
      const params = new URLSearchParams(window.location.search);
      const tabParam = params.get("tab");
      if (tabParam === "register") {
        setActiveTab("register");
      }
    }
  }, []);

  const redirectAfterLogin = (authUser: {
    fullName?: string;
    firstName?: string;
    lastName?: string;
    email: string;
    portalAccess?: "staff_only" | "erp_only" | "both";
    staffContext?: unknown;
    securityRole?: unknown;
  }) => {
    const fullName =
      authUser.fullName?.trim() ||
      `${authUser.firstName || ""} ${authUser.lastName || ""}`.trim() ||
      authUser.email;
    toast.success(`Welcome back, ${fullName}! Successfully signed in.`);
    const portalAccess =
      authUser.portalAccess ??
      (authUser.staffContext ? (authUser.securityRole ? "both" : "staff_only") : "erp_only");
    if (portalAccess === "staff_only") {
      router.navigate({ to: "/staff-portal" as never });
      return;
    }
    if (portalAccess === "both") {
      router.navigate({ to: "/portal-select" as never });
      return;
    }
    const landingRoute = getFirstAuthorizedRoute(hasPermission);
    router.navigate({ to: landingRoute as never });
  };

  // Handle Sign In via real backend API
  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoginError(null);

    if (!loginEmail.trim() || !loginPassword.trim()) {
      setLoginError("Please enter both email address and password.");
      toast.error("Please fill in both email and password.");
      return;
    }

    setIsLoginSubmitting(true);

    try {
      const authRes = await authService.login({
        email: loginEmail.trim(),
        password: loginPassword,
      });
      savePwLockout(loginEmail, null);
      setPwLockUntilMap(loadPwLockoutMap());
      redirectAfterLogin(authRes.user);
    } catch (apiErr) {
      if (
        ApiError.isApiError(apiErr) &&
        (apiErr.code === "Auth.passwordLocked" || apiErr.status === 429)
      ) {
        const retrySec =
          typeof apiErr.details?.retryAfterSeconds === "number"
            ? apiErr.details.retryAfterSeconds
            : 600;
        const lockedUntilMs = Date.now() + retrySec * 1000;
        savePwLockout(loginEmail, lockedUntilMs);
        setPwLockUntilMap(loadPwLockoutMap());
        setLockNow(Date.now());
      }
      const errorMsg =
        apiErr instanceof Error && apiErr.message
          ? apiErr.message
          : "Invalid email or password. Please verify your credentials.";
      setLoginError(errorMsg);
      toast.error(errorMsg);
    } finally {
      setIsLoginSubmitting(false);
    }
  };

  const sendLoginOtp = async () => {
    const email = loginEmail.trim().toLowerCase();
    try {
      const result = await authService.requestLoginOtp(email);
      setSentLoginOtp({
        email,
        expiresAt: Date.now() + result.expiresInSeconds * 1000,
        resendAt: Date.now() + result.resendAfterSeconds * 1000,
        sendsLeft: result.sendsLeft,
      });
    } catch (err) {
      const retryAfter = ApiError.isApiError(err) ? err.details?.retryAfterSeconds : undefined;
      if (typeof retryAfter === "number") {
        setSentLoginOtp((prev) =>
          prev?.email === email
            ? {
                ...prev,
                resendAt: Date.now() + retryAfter * 1000,
                ...(ApiError.isApiError(err) && err.status === 429 ? { sendsLeft: 0 } : {}),
              }
            : prev,
        );
      }
      throw err;
    }
  };

  const handleRequestLoginOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoginError(null);

    const email = loginEmail.trim().toLowerCase();
    if (!email) {
      setLoginError("Please enter your email address.");
      toast.error("Please enter your email address.");
      return;
    }

    if (sentLoginOtp?.email === email && sentLoginOtp.expiresAt > Date.now()) {
      setIsLoginOtpStep(true);
      return;
    }

    setIsLoginSubmitting(true);
    try {
      await sendLoginOtp();
      toast.success("Verification code sent to your email.");
      setIsLoginOtpStep(true);
    } catch (apiErr) {
      const errorMsg =
        apiErr instanceof Error && apiErr.message
          ? apiErr.message
          : "You are not authorized";
      setLoginError(errorMsg);
      toast.error(errorMsg);
    } finally {
      setIsLoginSubmitting(false);
    }
  };

  const handleVerifyLoginOtp = async (otp: string) => {
    const authRes = await authService.loginWithOtp({
      email: loginEmail.trim(),
      otp,
    });
    savePwLockout(loginEmail, null);
    setPwLockUntilMap(loadPwLockoutMap());
    redirectAfterLogin(authRes.user);
  };

  // Registration step 1: check the details, then email a verification code
  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    setRegError(null);

    // Validation
    if (!regFirstName.trim() || !regLastName.trim()) {
      const err = "Please enter both First Name and Last Name.";
      setRegError(err);
      toast.error(err);
      return;
    }
    if (!regOrgName.trim()) {
      const err = "Please enter your Organization / Business Name.";
      setRegError(err);
      toast.error(err);
      return;
    }
    if (!regEmail.trim()) {
      const err = "Please provide a valid work email address.";
      setRegError(err);
      toast.error(err);
      return;
    }
    if (regPhone.trim() && !isValidTenDigitPhone(regPhone)) {
      const err = "Mobile number must be exactly 10 digits.";
      setRegError(err);
      toast.error(err);
      return;
    }
    if (!regPassword || regPassword.length < 8) {
      const err = "Password must be at least 8 characters long.";
      setRegError(err);
      toast.error(err);
      return;
    }

    // Coming back with the same email: the code already sent is still good, so don't spend another.
    const email = regEmail.trim().toLowerCase();
    if (sentOtp?.email === email && sentOtp.expiresAt > Date.now()) {
      setIsOtpStep(true);
      return;
    }

    setIsRegSubmitting(true);
    try {
      await sendRegistrationOtp();
      setIsOtpStep(true);
    } catch (err) {
      const errorMsg =
        err instanceof Error && err.message
          ? err.message
          : "Could not send the verification code. Please try again.";
      setRegError(errorMsg);
      toast.error(errorMsg);
    } finally {
      setIsRegSubmitting(false);
    }
  };

  const sendRegistrationOtp = async () => {
    const email = regEmail.trim().toLowerCase();
    try {
      const result = await authService.requestRegistrationOtp({
        email,
        fullName: `${regFirstName.trim()} ${regLastName.trim()}`,
        mobileNumber: regPhone.trim() || undefined,
      });
      setSentOtp({
        email,
        expiresAt: Date.now() + result.expiresInSeconds * 1000,
        resendAt: Date.now() + result.resendAfterSeconds * 1000,
        sendsLeft: result.sendsLeft,
      });
    } catch (err) {
      // Show the server's wait on the resend button when a limit was hit.
      const retryAfter = ApiError.isApiError(err) ? err.details?.retryAfterSeconds : undefined;
      if (typeof retryAfter === "number") {
        setSentOtp((prev) =>
          prev?.email === email ? { ...prev, resendAt: Date.now() + retryAfter * 1000 } : prev,
        );
      }
      throw err;
    }
  };

  // Final step: the API checks the code and creates the organization. Errors show in the code step.
  const handleVerifyOtp = async (otp: string) => {
    const res = await authService.register({
      firstName: regFirstName.trim(),
      lastName: regLastName.trim(),
      organizationName: regOrgName.trim(),
      email: regEmail.trim(),
      mobileNumber: regPhone.trim() || undefined,
      password: regPassword,
      otp,
    });

    const fullName =
      res.user.fullName?.trim() || `${regFirstName.trim()} ${regLastName.trim()}`.trim();
    toast.success(`Welcome, ${fullName}! Organization "${regOrgName}" registered successfully.`);
    router.navigate({ to: getFirstAuthorizedRoute(hasPermission) as never });
  };

  return (
    <div className="min-h-dvh w-full overflow-x-hidden bg-slate-50 flex flex-col lg:flex-row">
      {/* Desktop Left Brand Showcase Panel */}
      <aside className="hidden lg:flex lg:w-[46%] relative flex-col justify-between overflow-hidden bg-gradient-to-br from-[#0f2547] via-[#163463] to-[#1d4580] p-8 xl:p-12 text-white">
        {/* Subtle Architectural Grid & Soft Radial Glow */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 opacity-20"
          style={{
            backgroundImage:
              "radial-gradient(circle at 1px 1px, rgba(255,255,255,0.28) 1px, transparent 0)",
            backgroundSize: "24px 24px",
          }}
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-24 -right-24 h-80 w-80 rounded-full bg-sky-400/20 blur-3xl"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -bottom-24 -left-24 h-80 w-80 rounded-full bg-blue-500/20 blur-3xl"
        />

        {/* Brand Lockup */}
        <Link
          to="/"
          className="relative z-10 flex items-center gap-3.5 w-fit hover:opacity-90 transition-opacity cursor-pointer"
          title="Back to VYAVAST Home"
        >
          <div className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-white p-1.5 shadow-lg shadow-black/20">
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
              className="h-4.5 w-auto max-w-[150px] object-contain object-left"
            />
            <span className="text-[11px] font-medium text-sky-100/75 mt-1">
              Sales &amp; Service ERP Platform
            </span>
          </div>
        </Link>

        {/* Editorial Headline & Capability Highlights */}
        <div className="relative z-10 my-auto space-y-6 py-8">
          <div className="space-y-3">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-white/10 border border-white/15 px-3 py-1 text-[11px] font-semibold tracking-wide text-sky-100">
              <Sparkles className="h-3.5 w-3.5 text-sky-300" />
              Enterprise Operations Suite
            </span>
            <h1 className="text-3xl lg:text-4xl font-extrabold tracking-tight leading-tight text-white">
              One workspace for sales, service &amp; finance.
            </h1>
            <p className="text-sm text-sky-100/80 leading-relaxed max-w-md">
              Manage equipment dealerships, AMC contracts, field technician dispatches, and GST ledger governance with clarity.
            </p>
          </div>

          <div className="space-y-3 max-w-md">
            <div className="flex items-start gap-3 rounded-xl bg-white/[0.08] border border-white/10 p-3.5 backdrop-blur-sm">
              <div className="grid h-8 w-8 shrink-0 place-items-center rounded-lg bg-sky-400/15 text-sky-300">
                <ShieldCheck className="h-4 w-4" />
              </div>
              <div>
                <div className="text-xs font-semibold text-white">
                  Multi-Tenant Organization Workspace
                </div>
                <div className="text-[11px] text-sky-100/75 mt-0.5">
                  Isolated branch data, custom master catalogs, and role-based permissions.
                </div>
              </div>
            </div>

            <div className="flex items-start gap-3 rounded-xl bg-white/[0.08] border border-white/10 p-3.5 backdrop-blur-sm">
              <div className="grid h-8 w-8 shrink-0 place-items-center rounded-lg bg-emerald-400/15 text-emerald-300">
                <Sparkles className="h-4 w-4" />
              </div>
              <div>
                <div className="text-xs font-semibold text-white">
                  Automated Service &amp; AMC Pipelines
                </div>
                <div className="text-[11px] text-sky-100/75 mt-0.5">
                  Scheduled visits, warranty tracking, invoicing, and technician settlements.
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Subtle Footer Trust Strip */}
        <div className="relative z-10 flex items-center gap-2 text-[11px] font-medium text-sky-100/65">
          <span>Multi-Branch</span>
          <span>•</span>
          <span>RBAC Governance</span>
          <span>•</span>
          <span>Real-Time Dispatch</span>
        </div>
      </aside>

      {/* Light Auth Workspace (Mobile Fullscreen + Desktop Right Pane) */}
      <main className="flex-1 flex flex-col items-center justify-center px-4 py-5 sm:px-8 sm:py-10 bg-slate-50">
        <div className="w-full max-w-[480px] lg:max-w-[520px] space-y-4">
          {/* Compact Mobile & Tablet Brand Header */}
          <Link
            to="/"
            className="flex lg:hidden items-center justify-center gap-2.5 pb-1 hover:opacity-90 transition-opacity cursor-pointer"
            title="Back to VYAVAST Home"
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
                Sales &amp; Service ERP
              </span>
            </div>
          </Link>

          {/* Crisp White Auth Card */}
          <Card className="border border-slate-200/90 bg-white shadow-[0_20px_50px_-12px_rgba(15,23,42,0.08)] rounded-2xl text-slate-900 overflow-hidden">
            {/* Top Segmented Sign-In Method Switcher (shown on Sign In screen) */}
            {activeTab === "login" && !isLoginOtpStep && (
              <div className="p-2 pb-0">
                <div className="grid grid-cols-2 rounded-xl bg-slate-100 p-1 gap-1">
                  <button
                    type="button"
                    onClick={() => {
                      setLoginMethod("password");
                      setLoginError(null);
                    }}
                    className={`min-h-10 py-2 px-3 text-xs sm:text-sm font-semibold rounded-lg transition-all flex items-center justify-center gap-2 cursor-pointer ${
                      loginMethod === "password"
                        ? "bg-white text-slate-900 shadow-xs"
                        : "text-slate-500 hover:text-slate-800"
                    }`}
                  >
                    <Lock className="h-3.5 w-3.5 shrink-0" />
                    <span>Email &amp; Password</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setLoginMethod("otp");
                      setLoginError(null);
                    }}
                    className={`min-h-10 py-2 px-3 text-xs sm:text-sm font-semibold rounded-lg transition-all flex items-center justify-center gap-2 cursor-pointer ${
                      loginMethod === "otp"
                        ? "bg-white text-slate-900 shadow-xs"
                        : "text-slate-500 hover:text-slate-800"
                    }`}
                  >
                    <Mail className="h-3.5 w-3.5 shrink-0" />
                    <span>Login with OTP</span>
                  </button>
                </div>
              </div>
            )}

            {/* REGISTER TAB CONTENT */}
            {activeTab === "register" && isOtpStep && sentOtp ? (
              <RegisterOtpStep
                email={sentOtp.email}
                resendAt={sentOtp.resendAt}
                sendsLeft={sentOtp.sendsLeft}
                onVerify={handleVerifyOtp}
                onResend={sendRegistrationOtp}
                onBack={() => setIsOtpStep(false)}
              />
            ) : activeTab === "register" ? (
              <div className="p-5 sm:p-8 space-y-5">
                <div className="space-y-1.5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <CardTitle className="text-xl sm:text-2xl font-bold tracking-tight text-slate-900">
                      Create Organization
                    </CardTitle>
                    <Badge
                      variant="secondary"
                      className="bg-sky-50 text-[#163463] border border-sky-200/80 text-[11px] font-semibold"
                    >
                      Admin Onboarding
                    </Badge>
                  </div>
                  <CardDescription className="text-slate-500 text-xs sm:text-sm">
                    Set up your enterprise workspace and master administrator account.
                  </CardDescription>
                </div>

                {regError && (
                  <div className="flex items-center gap-2 p-3 bg-red-50 border border-red-200 rounded-xl text-xs sm:text-sm text-red-700 animate-in fade-in-50">
                    <AlertCircle className="h-4 w-4 text-red-500 shrink-0" />
                    <span>{regError}</span>
                  </div>
                )}

                <form onSubmit={handleRegister} className="space-y-4">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                    <div className="space-y-1.5">
                      <label htmlFor="reg-first-name" className="text-xs sm:text-[13px] font-semibold text-slate-700 flex items-center gap-1.5">
                        <User className="h-3.5 w-3.5 text-slate-400" />
                        First Name <span className="text-red-500">*</span>
                      </label>
                      <Input
                        id="reg-first-name"
                        name="firstName"
                        autoComplete="given-name"
                        type="text"
                        placeholder="e.g. John"
                        value={regFirstName}
                        onChange={(e) => setRegFirstName(e.target.value)}
                        className="h-11 bg-white border-slate-200 text-slate-900 placeholder:text-slate-400 text-sm focus-visible:ring-[#163463]/20 focus-visible:border-[#163463]"
                        required
                      />
                    </div>
                    <div className="space-y-1.5">
                      <label htmlFor="reg-last-name" className="text-xs sm:text-[13px] font-semibold text-slate-700 flex items-center gap-1.5">
                        <User className="h-3.5 w-3.5 text-slate-400" />
                        Last Name <span className="text-red-500">*</span>
                      </label>
                      <Input
                        id="reg-last-name"
                        name="lastName"
                        autoComplete="family-name"
                        type="text"
                        placeholder="e.g. Doe"
                        value={regLastName}
                        onChange={(e) => setRegLastName(e.target.value)}
                        className="h-11 bg-white border-slate-200 text-slate-900 placeholder:text-slate-400 text-sm focus-visible:ring-[#163463]/20 focus-visible:border-[#163463]"
                        required
                      />
                    </div>
                  </div>

                  <div className="space-y-1.5">
                    <label htmlFor="reg-org-name" className="text-xs sm:text-[13px] font-semibold text-slate-700 flex items-center gap-1.5">
                      <Building2 className="h-3.5 w-3.5 text-slate-400" />
                      Organization / Business Name <span className="text-red-500">*</span>
                    </label>
                    <Input
                      id="reg-org-name"
                      name="organization"
                      autoComplete="organization"
                      type="text"
                      placeholder="e.g. Acme Enterprise Services"
                      value={regOrgName}
                      onChange={(e) => setRegOrgName(e.target.value)}
                      className="h-11 bg-white border-slate-200 text-slate-900 placeholder:text-slate-400 text-sm focus-visible:ring-[#163463]/20 focus-visible:border-[#163463]"
                      required
                    />
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                    <div className="space-y-1.5">
                      <label htmlFor="reg-email" className="text-xs sm:text-[13px] font-semibold text-slate-700 flex items-center gap-1.5">
                        <Mail className="h-3.5 w-3.5 text-slate-400" />
                        Work Email <span className="text-red-500">*</span>
                      </label>
                      <Input
                        id="reg-email"
                        name="email"
                        autoComplete="email"
                        type="email"
                        placeholder="admin@company.com"
                        value={regEmail}
                        onChange={(e) => setRegEmail(e.target.value)}
                        className="h-11 bg-white border-slate-200 text-slate-900 placeholder:text-slate-400 text-sm focus-visible:ring-[#163463]/20 focus-visible:border-[#163463]"
                        required
                      />
                    </div>
                    <div className="space-y-1.5">
                      <label htmlFor="reg-phone" className="text-xs sm:text-[13px] font-semibold text-slate-700 flex items-center gap-1.5">
                        <Phone className="h-3.5 w-3.5 text-slate-400" />
                        Mobile Number
                      </label>
                      <Input
                        id="reg-phone"
                        name="tel"
                        autoComplete="tel"
                        type="tel"
                        inputMode="numeric"
                        maxLength={10}
                        placeholder="9876543210"
                        value={regPhone}
                        onChange={(e) => setRegPhone(sanitizePhoneInput(e.target.value))}
                        className="h-11 bg-white border-slate-200 text-slate-900 placeholder:text-slate-400 text-sm focus-visible:ring-[#163463]/20 focus-visible:border-[#163463]"
                      />
                    </div>
                  </div>

                  <div className="space-y-1.5">
                    <label htmlFor="reg-password" className="text-xs sm:text-[13px] font-semibold text-slate-700 flex items-center justify-between">
                      <span className="flex items-center gap-1.5">
                        <Lock className="h-3.5 w-3.5 text-slate-400" />
                        Master Password <span className="text-red-500">*</span>
                      </span>
                      <span className="text-[11px] font-normal text-slate-400">Min 8 characters</span>
                    </label>
                    <div className="relative">
                      <Input
                        id="reg-password"
                        name="newPassword"
                        autoComplete="new-password"
                        type={showRegPassword ? "text" : "password"}
                        placeholder="••••••••"
                        value={regPassword}
                        onChange={(e) => setRegPassword(e.target.value)}
                        className="h-11 bg-white border-slate-200 text-slate-900 placeholder:text-slate-400 text-sm pr-11 focus-visible:ring-[#163463]/20 focus-visible:border-[#163463]"
                        required
                      />
                      <button
                        type="button"
                        aria-label={showRegPassword ? "Hide password" : "Show password"}
                        onClick={() => setShowRegPassword(!showRegPassword)}
                        className="absolute right-2 top-1/2 -translate-y-1/2 h-8 w-8 flex items-center justify-center rounded-md text-slate-400 hover:text-slate-700 transition-colors cursor-pointer"
                      >
                        {showRegPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                      </button>
                    </div>
                  </div>

                  <Button
                    type="submit"
                    disabled={isRegSubmitting}
                    className="w-full h-11 mt-1 font-semibold bg-[#1e3a5f] hover:bg-[#162d4b] text-white text-sm rounded-xl shadow-sm flex items-center justify-center gap-2 cursor-pointer transition-all active:scale-[0.99]"
                  >
                    {isRegSubmitting ? (
                      <div className="flex items-center gap-2">
                        <div className="h-4 w-4 animate-spin rounded-full border-2 border-white border-t-transparent" />
                        <span>Sending code...</span>
                      </div>
                    ) : (
                      <>
                        <span>Continue</span>
                        <ArrowRight className="h-4 w-4" />
                      </>
                    )}
                  </Button>

                  <div className="text-center pt-1">
                    <button
                      type="button"
                      onClick={() => setActiveTab("login")}
                      className="text-xs sm:text-[13px] text-slate-500 hover:text-slate-800 transition-colors cursor-pointer"
                    >
                      Already have an account?{" "}
                      <span className="text-[#1e3a5f] font-semibold underline underline-offset-2">
                        Sign In
                      </span>
                    </button>
                  </div>
                </form>
              </div>
            ) : isLoginOtpStep && sentLoginOtp ? (
              <RegisterOtpStep
                email={sentLoginOtp.email}
                resendAt={sentLoginOtp.resendAt}
                sendsLeft={sentLoginOtp.sendsLeft}
                title="Enter sign-in code"
                submitLabel="Verify & Sign In"
                verifyingLabel="Signing in..."
                backLabel="Change email"
                onVerify={handleVerifyLoginOtp}
                onResend={sendLoginOtp}
                onBack={() => {
                  setIsLoginOtpStep(false);
                  setLoginError(null);
                }}
              />
            ) : (
              /* SIGN IN TAB CONTENT */
              <div className="p-5 sm:p-8 space-y-5">
                <div className="space-y-1.5">
                  <CardTitle className="text-xl sm:text-2xl font-bold tracking-tight text-slate-900">
                    Welcome back
                  </CardTitle>
                  <CardDescription className="text-slate-500 text-xs sm:text-sm">
                    Sign in to your organization workspace.
                  </CardDescription>
                </div>

                {loginMethod === "password" && isPasswordLocked && (
                  <div className="rounded-xl border border-amber-300 bg-amber-50 p-3.5 text-xs sm:text-sm text-amber-900 space-y-2">
                    <div className="flex items-start gap-2">
                      <AlertCircle className="h-4 w-4 text-amber-600 shrink-0 mt-0.5" />
                      <div className="space-y-0.5">
                        <p className="font-semibold">
                          Password login frozen for {formatCountdown(pwLockSecondsLeft)}
                        </p>
                        <p className="text-xs text-amber-800">
                          Too many wrong password attempts. You can use{" "}
                          <strong>Login with OTP</strong> to sign in right away.
                        </p>
                      </div>
                    </div>
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => {
                        setLoginMethod("otp");
                        setLoginError(null);
                      }}
                      className="h-8 w-full border-amber-400 bg-white text-amber-900 hover:bg-amber-100 text-xs font-semibold cursor-pointer gap-1.5"
                    >
                      <Mail className="h-3.5 w-3.5" />
                      Switch to Login with OTP
                    </Button>
                  </div>
                )}

                {loginError && !(loginMethod === "password" && isPasswordLocked) && (
                  <div className="flex items-center gap-2 p-3 bg-red-50 border border-red-200 rounded-xl text-xs sm:text-sm text-red-700 animate-in fade-in-50">
                    <AlertCircle className="h-4 w-4 text-red-500 shrink-0" />
                    <span>{loginError}</span>
                  </div>
                )}

                {loginMethod === "otp" ? (
                  <form onSubmit={handleRequestLoginOtp} className="space-y-4">
                    <div className="space-y-1.5">
                      <label
                        htmlFor="login-otp-email"
                        className="text-xs sm:text-[13px] font-semibold text-slate-700 flex items-center gap-1.5"
                      >
                        <Mail className="h-3.5 w-3.5 text-slate-400" />
                        Registered Email Address
                      </label>
                      <Input
                        id="login-otp-email"
                        name="email"
                        autoComplete="email"
                        type="email"
                        placeholder="you@company.com"
                        value={loginEmail}
                        onChange={(e) => {
                          setLoginEmail(e.target.value);
                          if (loginError) setLoginError(null);
                        }}
                        className="h-11 bg-white border-slate-200 text-slate-900 placeholder:text-slate-400 focus-visible:ring-[#163463]/20 focus-visible:border-[#163463] text-sm"
                        required
                      />
                    </div>

                    <Button
                      type="submit"
                      disabled={isLoginSubmitting}
                      className="w-full h-11 mt-1 font-semibold bg-[#1e3a5f] hover:bg-[#162d4b] text-white text-sm rounded-xl shadow-sm flex items-center justify-center gap-2 cursor-pointer transition-all active:scale-[0.99]"
                    >
                      {isLoginSubmitting ? (
                        <div className="flex items-center gap-2">
                          <div className="h-4 w-4 animate-spin rounded-full border-2 border-white border-t-transparent" />
                          <span>Sending OTP...</span>
                        </div>
                      ) : (
                        <>
                          <span>Send OTP</span>
                          <ArrowRight className="h-4 w-4" />
                        </>
                      )}
                    </Button>

                    <div className="text-center pt-1">
                      <button
                        type="button"
                        onClick={() => setActiveTab("register")}
                        className="text-xs sm:text-[13px] text-slate-500 hover:text-slate-800 transition-colors cursor-pointer"
                      >
                        New organization?{" "}
                        <span className="text-[#1e3a5f] font-semibold underline underline-offset-2">
                          Create an account
                        </span>
                      </button>
                    </div>
                  </form>
                ) : (
                <form onSubmit={handleLogin} className="space-y-4">
                  <div className="space-y-1.5">
                    <label htmlFor="login-email" className="text-xs sm:text-[13px] font-semibold text-slate-700 flex items-center gap-1.5">
                      <Mail className="h-3.5 w-3.5 text-slate-400" />
                      Work Email Address
                    </label>
                    <Input
                      id="login-email"
                      name="email"
                      autoComplete="email"
                      type="email"
                      placeholder="admin@company.com"
                      value={loginEmail}
                      onChange={(e) => setLoginEmail(e.target.value)}
                      className="h-11 bg-white border-slate-200 text-slate-900 placeholder:text-slate-400 focus-visible:ring-[#163463]/20 focus-visible:border-[#163463] text-sm"
                      required
                    />
                  </div>

                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between gap-2">
                      <label htmlFor="login-password" className="text-xs sm:text-[13px] font-semibold text-slate-700 flex items-center gap-1.5">
                        <Lock className="h-3.5 w-3.5 text-slate-400" />
                        Password
                      </label>
                      <button
                        type="button"
                        onClick={() => setForgotOpen(true)}
                        className="text-xs font-semibold text-[#1e3a5f] hover:underline cursor-pointer"
                      >
                        Forgot password?
                      </button>
                    </div>
                    <div className="relative">
                      <Input
                        id="login-password"
                        name="password"
                        autoComplete="current-password"
                        type={showLoginPassword ? "text" : "password"}
                        placeholder="••••••••"
                        value={loginPassword}
                        disabled={isPasswordLocked || isLoginSubmitting}
                        onChange={(e) => setLoginPassword(e.target.value)}
                        className="h-11 bg-white border-slate-200 text-slate-900 placeholder:text-slate-400 focus-visible:ring-[#163463]/20 focus-visible:border-[#163463] text-sm pr-11 disabled:opacity-60 disabled:cursor-not-allowed"
                        required
                      />
                      <button
                        type="button"
                        aria-label={showLoginPassword ? "Hide password" : "Show password"}
                        onClick={() => setShowLoginPassword(!showLoginPassword)}
                        className="absolute right-2 top-1/2 -translate-y-1/2 h-8 w-8 flex items-center justify-center rounded-md text-slate-400 hover:text-slate-700 transition-colors cursor-pointer"
                      >
                        {showLoginPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                      </button>
                    </div>
                  </div>

                  <Button
                    type="submit"
                    disabled={isLoginSubmitting || isPasswordLocked}
                    className="w-full h-11 mt-1 font-semibold bg-[#1e3a5f] hover:bg-[#162d4b] text-white text-sm rounded-xl shadow-sm flex items-center justify-center gap-2 cursor-pointer transition-all active:scale-[0.99] disabled:opacity-60"
                  >
                    {isLoginSubmitting ? (
                      <div className="flex items-center gap-2">
                        <div className="h-4 w-4 animate-spin rounded-full border-2 border-white border-t-transparent" />
                        <span>Signing in...</span>
                      </div>
                    ) : isPasswordLocked ? (
                      <span>Frozen ({formatCountdown(pwLockSecondsLeft)})</span>
                    ) : (
                      <>
                        <span>Sign In</span>
                        <ArrowRight className="h-4 w-4" />
                      </>
                    )}
                  </Button>

                  <div className="text-center pt-1">
                    <button
                      type="button"
                      onClick={() => setActiveTab("register")}
                      className="text-xs sm:text-[13px] text-slate-500 hover:text-slate-800 transition-colors cursor-pointer"
                    >
                      New organization?{" "}
                      <span className="text-[#1e3a5f] font-semibold underline underline-offset-2">
                        Create an account
                      </span>
                    </button>
                  </div>
                </form>
                )}
              </div>
            )}
          </Card>
        </div>
      </main>

      <ForgotPasswordDialog
        open={forgotOpen}
        initialEmail={loginEmail.trim()}
        onOpenChange={setForgotOpen}
        onPasswordResetSuccess={(resetEmail) => {
          setLoginEmail(resetEmail);
          setLoginPassword("");
        }}
      />
    </div>
  );
}

