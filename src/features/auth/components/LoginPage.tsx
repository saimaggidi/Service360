import { useRouter } from "@tanstack/react-router";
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
import { APP_CONFIG } from "@/app/config/app.config";

interface LoginPageProps {
  initialTab?: "login" | "register";
}

export function LoginPage({ initialTab = "login" }: LoginPageProps) {
  const router = useRouter();
  const [activeTab, setActiveTab] = useState<"login" | "register">(initialTab);

  // Sign In States
  const [loginEmail, setLoginEmail] = useState("");
  const [loginPassword, setLoginPassword] = useState("");
  const [showLoginPassword, setShowLoginPassword] = useState(false);
  const [isLoginSubmitting, setIsLoginSubmitting] = useState(false);
  const [loginError, setLoginError] = useState<string | null>(null);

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

      const fullName = authRes.user.fullName?.trim() || `${authRes.user.firstName || ""} ${authRes.user.lastName || ""}`.trim() || authRes.user.email;
      toast.success(`Welcome back, ${fullName}! Successfully signed in.`);
      router.navigate({ to: "/" });
    } catch (apiErr) {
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

  // Handle Organization & User Registration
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
    if (!regPassword || regPassword.length < 8) {
      const err = "Password must be at least 8 characters long.";
      setRegError(err);
      toast.error(err);
      return;
    }

    setIsRegSubmitting(true);

    try {
      const res = await authService.register({
        firstName: regFirstName.trim(),
        lastName: regLastName.trim(),
        organizationName: regOrgName.trim(),
        email: regEmail.trim(),
        mobileNumber: regPhone.trim() || undefined,
        password: regPassword,
      });

      const fullName = res.user.fullName?.trim() || `${res.user.firstName || ""} ${res.user.lastName || ""}`.trim() || `${regFirstName.trim()} ${regLastName.trim()}`.trim();
      toast.success(`Welcome, ${fullName}! Organization "${regOrgName}" registered successfully.`);

      // Navigate to main workspace
      router.navigate({ to: "/" });
    } catch (err) {
      const errorMsg =
        err instanceof Error && err.message
          ? err.message
          : "Registration failed. Please check your inputs or try a different email.";
      setRegError(errorMsg);
      toast.error(errorMsg);
    } finally {
      setIsRegSubmitting(false);
    }
  };

  return (
    <div className="relative min-h-dvh w-full overflow-x-hidden bg-gradient-to-br from-[#091529] via-[#0e1f3b] to-[#162d54] flex flex-col items-center justify-center px-4 py-5 sm:py-8">
      {/* Subtle Enterprise Navy Glow */}
      <div className="absolute top-1/4 left-1/4 h-[320px] w-[320px] -translate-x-1/2 rounded-full bg-sky-500/10 blur-[110px] pointer-events-none" />
      <div className="absolute bottom-1/4 right-1/4 h-[360px] w-[360px] translate-x-1/2 rounded-full bg-primary/20 blur-[120px] pointer-events-none" />

      <div className="w-full max-w-5xl grid md:grid-cols-12 gap-5 md:gap-10 items-center z-10 my-auto">
        {/* Compact Mobile Brand Header (Zero-Scroll Above-the-Fold) */}
        <div className="flex md:hidden items-center justify-center gap-3 pb-1">
          <div className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-white p-1.5 shadow-lg shadow-black/25">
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
              className="h-4 w-auto max-w-[130px] object-contain object-left"
            />
            <span className="text-[11px] font-medium text-slate-300/80 mt-0.5">
              Sales &amp; Service ERP
            </span>
          </div>
        </div>

        {/* Desktop & Tablet Brand Banner Section */}
        <div className="hidden md:block md:col-span-5 text-white space-y-6 pr-2">
          <div className="flex items-center gap-3.5">
            <div className="grid h-12 w-12 shrink-0 place-items-center rounded-2xl bg-white p-2 shadow-xl shadow-black/25">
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
                className="h-5 w-auto max-w-[160px] object-contain object-left"
              />
              <p className="text-xs text-slate-300/80 mt-1">Sales &amp; Service ERP Platform</p>
            </div>
          </div>

          <div className="space-y-3">
            <h1 className="text-3xl font-extrabold tracking-tight lg:text-4xl text-transparent bg-clip-text bg-gradient-to-r from-white via-slate-100 to-sky-200">
              Enterprise Command Center
            </h1>
            <p className="text-sm text-slate-300/90 leading-relaxed">
              Unified operations suite for equipment dealerships, AMC contracts, technician dispatch, and financial ledger governance.
            </p>
          </div>

          <div className="space-y-2.5 pt-1">
            <div className="flex items-start gap-3 bg-white/[0.04] border border-white/10 p-3.5 rounded-xl backdrop-blur-sm">
              <ShieldCheck className="h-5 w-5 text-sky-400 shrink-0 mt-0.5" />
              <div>
                <div className="text-xs font-semibold text-white">Multi-Tenant Organization Workspace</div>
                <div className="text-[11px] text-slate-300/80">Isolated data, custom master configurations, and role-based access control.</div>
              </div>
            </div>

            <div className="flex items-start gap-3 bg-white/[0.04] border border-white/10 p-3.5 rounded-xl backdrop-blur-sm">
              <Sparkles className="h-5 w-5 text-emerald-400 shrink-0 mt-0.5" />
              <div>
                <div className="text-xs font-semibold text-white">Automated Service &amp; AMC Pipelines</div>
                <div className="text-[11px] text-slate-300/80">Scheduled maintenance, contract renewals, billing, and field dispatches.</div>
              </div>
            </div>
          </div>
        </div>

        {/* Auth Forms (Tabbed) */}
        <div className="md:col-span-7">
          <Card className="border-white/10 bg-slate-950/80 backdrop-blur-xl shadow-2xl rounded-2xl text-slate-100 overflow-hidden">

            {/* Segmented Tab Navigation Header */}
            <div className="grid grid-cols-2 border-b border-white/10 bg-slate-900/60 p-1.5 gap-1">
              <button
                type="button"
                onClick={() => {
                  setActiveTab("login");
                  setLoginError(null);
                }}
                className={`min-h-10 py-2 px-3 text-xs sm:text-sm font-semibold rounded-xl transition-all flex items-center justify-center gap-2 cursor-pointer ${activeTab === "login"
                  ? "bg-primary text-primary-foreground shadow-md"
                  : "text-slate-400 hover:text-white hover:bg-white/5"
                  }`}
              >
                <Lock className="h-3.5 w-3.5 shrink-0" />
                <span>Sign In</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setActiveTab("register");
                  setRegError(null);
                }}
                className={`min-h-10 py-2 px-3 text-xs sm:text-sm font-semibold rounded-xl transition-all flex items-center justify-center gap-2 cursor-pointer ${activeTab === "register"
                  ? "bg-primary text-primary-foreground shadow-md"
                  : "text-slate-400 hover:text-white hover:bg-white/5"
                  }`}
              >
                <Building2 className="h-3.5 w-3.5 shrink-0" />
                <span className="sm:hidden">Register</span>
                <span className="hidden sm:inline">Register Org</span>
              </button>
            </div>

            {/* REGISTER TAB CONTENT */}
            {activeTab === "register" ? (
              <div className="p-4 sm:p-6 space-y-4">
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <CardTitle className="text-base sm:text-lg font-bold text-white">
                      Create Organization &amp; Admin
                    </CardTitle>
                    <Badge className="bg-sky-500/15 text-sky-300 border-sky-500/30 text-[10px]">
                      Admin Onboarding
                    </Badge>
                  </div>
                  <CardDescription className="text-slate-400 text-xs">
                    Set up your enterprise workspace and master administrator account.
                  </CardDescription>
                </div>

                {regError && (
                  <div className="flex items-center gap-2 p-3 bg-red-950/50 border border-red-800/80 rounded-xl text-xs text-red-300 animate-in fade-in-50">
                    <AlertCircle className="h-4 w-4 text-red-400 shrink-0" />
                    <span>{regError}</span>
                  </div>
                )}

                <form onSubmit={handleRegister} className="space-y-3">
                  {/* Name fields */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div className="space-y-1">
                      <label htmlFor="reg-first-name" className="text-xs font-medium text-slate-300 flex items-center gap-1.5">
                        <User className="h-3.5 w-3.5 text-slate-400" />
                        First Name <span className="text-red-400">*</span>
                      </label>
                      <Input
                        id="reg-first-name"
                        name="firstName"
                        autoComplete="given-name"
                        type="text"
                        placeholder="e.g. John"
                        value={regFirstName}
                        onChange={(e) => setRegFirstName(e.target.value)}
                        className="h-11 md:h-10 bg-slate-900/90 border-slate-800 text-white placeholder-slate-500 text-sm md:text-xs focus-visible:ring-primary focus-visible:border-primary"
                        required
                      />
                    </div>
                    <div className="space-y-1">
                      <label htmlFor="reg-last-name" className="text-xs font-medium text-slate-300 flex items-center gap-1.5">
                        <User className="h-3.5 w-3.5 text-slate-400" />
                        Last Name <span className="text-red-400">*</span>
                      </label>
                      <Input
                        id="reg-last-name"
                        name="lastName"
                        autoComplete="family-name"
                        type="text"
                        placeholder="e.g. Doe"
                        value={regLastName}
                        onChange={(e) => setRegLastName(e.target.value)}
                        className="h-11 md:h-10 bg-slate-900/90 border-slate-800 text-white placeholder-slate-500 text-sm md:text-xs focus-visible:ring-primary focus-visible:border-primary"
                        required
                      />
                    </div>
                  </div>

                  {/* Organization Name */}
                  <div className="space-y-1">
                    <label htmlFor="reg-org-name" className="text-xs font-medium text-slate-300 flex items-center gap-1.5">
                      <Building2 className="h-3.5 w-3.5 text-slate-400" />
                      Organization / Business Name <span className="text-red-400">*</span>
                    </label>
                    <Input
                      id="reg-org-name"
                      name="organization"
                      autoComplete="organization"
                      type="text"
                      placeholder="e.g. Acme Enterprise Services"
                      value={regOrgName}
                      onChange={(e) => setRegOrgName(e.target.value)}
                      className="h-11 md:h-10 bg-slate-900/90 border-slate-800 text-white placeholder-slate-500 text-sm md:text-xs focus-visible:ring-primary focus-visible:border-primary"
                      required
                    />
                  </div>

                  {/* Email and Mobile Number */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div className="space-y-1">
                      <label htmlFor="reg-email" className="text-xs font-medium text-slate-300 flex items-center gap-1.5">
                        <Mail className="h-3.5 w-3.5 text-slate-400" />
                        Work Email <span className="text-red-400">*</span>
                      </label>
                      <Input
                        id="reg-email"
                        name="email"
                        autoComplete="email"
                        type="email"
                        placeholder="admin@company.com"
                        value={regEmail}
                        onChange={(e) => setRegEmail(e.target.value)}
                        className="h-11 md:h-10 bg-slate-900/90 border-slate-800 text-white placeholder-slate-500 text-sm md:text-xs focus-visible:ring-primary focus-visible:border-primary"
                        required
                      />
                    </div>
                    <div className="space-y-1">
                      <label htmlFor="reg-phone" className="text-xs font-medium text-slate-300 flex items-center gap-1.5">
                        <Phone className="h-3.5 w-3.5 text-slate-400" />
                        Mobile Number
                      </label>
                      <Input
                        id="reg-phone"
                        name="tel"
                        autoComplete="tel"
                        type="tel"
                        placeholder="9876543210"
                        value={regPhone}
                        onChange={(e) => setRegPhone(e.target.value)}
                        className="h-11 md:h-10 bg-slate-900/90 border-slate-800 text-white placeholder-slate-500 text-sm md:text-xs focus-visible:ring-primary focus-visible:border-primary"
                      />
                    </div>
                  </div>

                  {/* Password */}
                  <div className="space-y-1">
                    <label htmlFor="reg-password" className="text-xs font-medium text-slate-300 flex items-center justify-between">
                      <span className="flex items-center gap-1.5">
                        <Lock className="h-3.5 w-3.5 text-slate-400" />
                        Master Password <span className="text-red-400">*</span>
                      </span>
                      <span className="text-[10px] text-slate-400">Min 8 characters</span>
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
                        className="h-11 md:h-10 bg-slate-900/90 border-slate-800 text-white placeholder-slate-500 text-sm md:text-xs pr-11 focus-visible:ring-primary focus-visible:border-primary"
                        required
                      />
                      <button
                        type="button"
                        aria-label={showRegPassword ? "Hide password" : "Show password"}
                        onClick={() => setShowRegPassword(!showRegPassword)}
                        className="absolute right-2 top-1/2 -translate-y-1/2 h-8 w-8 flex items-center justify-center rounded-md text-slate-400 hover:text-slate-200 transition-colors cursor-pointer"
                      >
                        {showRegPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                      </button>
                    </div>
                  </div>

                  <Button
                    type="submit"
                    disabled={isRegSubmitting}
                    className="w-full h-11 mt-1 font-bold bg-primary hover:bg-primary/90 text-primary-foreground text-sm md:text-xs rounded-xl shadow-lg shadow-primary/20 flex items-center justify-center gap-2 cursor-pointer transition-transform active:scale-[0.99]"
                  >
                    {isRegSubmitting ? (
                      <div className="flex items-center gap-2">
                        <div className="h-4 w-4 animate-spin rounded-full border-2 border-primary-foreground border-t-transparent" />
                        <span>Creating Organization...</span>
                      </div>
                    ) : (
                      <>
                        <span>Register &amp; Launch ERP</span>
                        <ArrowRight className="h-4 w-4" />
                      </>
                    )}
                  </Button>

                  <div className="text-center pt-1">
                    <button
                      type="button"
                      onClick={() => setActiveTab("login")}
                      className="text-xs text-slate-400 hover:text-sky-300 transition-colors cursor-pointer"
                    >
                      Already have an account? <span className="text-sky-400 font-semibold underline">Sign In</span>
                    </button>
                  </div>
                </form>
              </div>
            ) : (
              /* SIGN IN TAB CONTENT */
              <div className="p-4 sm:p-6 space-y-4">
                <div className="space-y-1">
                  <CardTitle className="text-base sm:text-lg font-bold text-white">Staff Sign In</CardTitle>
                  <CardDescription className="text-slate-400 text-xs">
                    Sign in with your work email and password.
                  </CardDescription>
                </div>

                {loginError && (
                  <div className="flex items-center gap-2 p-3 bg-red-950/50 border border-red-800/80 rounded-xl text-xs text-red-300 animate-in fade-in-50">
                    <AlertCircle className="h-4 w-4 text-red-400 shrink-0" />
                    <span>{loginError}</span>
                  </div>
                )}

                <form onSubmit={handleLogin} className="space-y-4">
                  <div className="space-y-1.5">
                    <label htmlFor="login-email" className="text-xs font-semibold text-slate-300 flex items-center gap-1.5">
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
                      className="h-11 md:h-10 bg-slate-900 border-slate-800 text-white placeholder-slate-500 focus-visible:ring-primary focus-visible:border-primary text-sm md:text-xs"
                      required
                    />
                  </div>

                  <div className="space-y-1.5">
                    <label htmlFor="login-password" className="text-xs font-semibold text-slate-300 flex items-center gap-1.5">
                      <Lock className="h-3.5 w-3.5 text-slate-400" />
                      Password
                    </label>
                    <div className="relative">
                      <Input
                        id="login-password"
                        name="password"
                        autoComplete="current-password"
                        type={showLoginPassword ? "text" : "password"}
                        placeholder="••••••••"
                        value={loginPassword}
                        onChange={(e) => setLoginPassword(e.target.value)}
                        className="h-11 md:h-10 bg-slate-900 border-slate-800 text-white placeholder-slate-500 focus-visible:ring-primary focus-visible:border-primary text-sm md:text-xs pr-11"
                        required
                      />
                      <button
                        type="button"
                        aria-label={showLoginPassword ? "Hide password" : "Show password"}
                        onClick={() => setShowLoginPassword(!showLoginPassword)}
                        className="absolute right-2 top-1/2 -translate-y-1/2 h-8 w-8 flex items-center justify-center rounded-md text-slate-400 hover:text-slate-200 transition-colors cursor-pointer"
                      >
                        {showLoginPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                      </button>
                    </div>
                  </div>

                  <Button
                    type="submit"
                    disabled={isLoginSubmitting}
                    className="w-full h-11 mt-1 font-bold bg-primary hover:bg-primary/90 text-primary-foreground text-sm md:text-xs rounded-xl shadow-md shadow-primary/20 flex items-center justify-center gap-2 cursor-pointer transition-transform active:scale-[0.99]"
                  >
                    {isLoginSubmitting ? (
                      <div className="flex items-center gap-2">
                        <div className="h-4 w-4 animate-spin rounded-full border-2 border-primary-foreground border-t-transparent" />
                        <span>Authenticating...</span>
                      </div>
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
                      className="text-xs text-slate-400 hover:text-sky-300 transition-colors cursor-pointer"
                    >
                      Need a new enterprise account? <span className="text-sky-400 font-semibold underline">Register Organization</span>
                    </button>
                  </div>
                </form>
              </div>
            )}
          </Card>
        </div>

      </div>
    </div>
  );
}

