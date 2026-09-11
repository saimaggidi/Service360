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

      const fullName = `${authRes.user.firstName || ""} ${authRes.user.lastName || ""}`.trim() || authRes.user.email;
      toast.success(`Welcome back, ${fullName}! Successfully signed in.`);
      router.navigate({ to: "/" });
    } catch (apiErr: any) {
      const errorMsg = apiErr?.message || "Invalid email or password. Please verify your credentials.";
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

      const fullName = `${res.user.firstName} ${res.user.lastName}`;
      toast.success(`Welcome, ${fullName}! Organization "${regOrgName}" registered successfully.`);
      
      // Navigate to main workspace
      router.navigate({ to: "/" });
    } catch (err: any) {
      const errorMsg = err?.message || "Registration failed. Please check your inputs or try a different email.";
      setRegError(errorMsg);
      toast.error(errorMsg);
    } finally {
      setIsRegSubmitting(false);
    }
  };

  return (
    <div className="relative min-h-screen w-full bg-gradient-to-br from-slate-900 via-slate-950 to-indigo-950 flex flex-col items-center justify-center px-4 py-8">
      {/* Decorative Blur Orbs */}
      <div className="absolute top-1/4 left-1/4 h-[350px] w-[350px] -translate-x-1/2 rounded-full bg-indigo-500/15 blur-[100px] pointer-events-none" />
      <div className="absolute bottom-1/4 right-1/4 h-[400px] w-[400px] translate-x-1/2 rounded-full bg-primary/15 blur-[120px] pointer-events-none" />

      <div className="w-full max-w-5xl grid md:grid-cols-12 gap-8 items-center z-10 my-auto">
        
        {/* Brand Banner section */}
        <div className="md:col-span-5 text-white space-y-6 pr-2">
          <div className="flex items-center gap-3">
            <div className="inline-flex h-12 w-12 items-center justify-center rounded-2xl bg-gradient-to-tr from-primary to-indigo-500 text-primary-foreground font-black text-2xl shadow-xl shadow-primary/30 border border-white/10">
              S
            </div>
            <div>
              <span className="text-xl font-bold tracking-tight text-white flex items-center gap-1.5">
                Service360 <Badge variant="outline" className="text-[10px] text-indigo-300 border-indigo-400/30 bg-indigo-500/10">v{APP_CONFIG.version}</Badge>
              </span>
              <p className="text-[11px] text-slate-400">Sales & Service ERP Platform</p>
            </div>
          </div>

          <div className="space-y-3">
            <h1 className="text-3xl font-extrabold tracking-tight sm:text-4xl text-transparent bg-clip-text bg-gradient-to-r from-white via-slate-100 to-indigo-200">
              Command Center
            </h1>
            <p className="text-sm text-slate-300/90 leading-relaxed">
              Complete operations suite for multi-branch equipment dealerships, AMC management, technician dispatches, and financial ledger governance.
            </p>
          </div>

          {/* Feature Highlights */}
          <div className="space-y-2.5 pt-2">
            <div className="flex items-start gap-3 bg-slate-800/40 border border-slate-700/40 p-3 rounded-xl backdrop-blur-sm">
              <ShieldCheck className="h-5 w-5 text-primary shrink-0 mt-0.5" />
              <div>
                <div className="text-xs font-semibold text-white">Multi-Tenant Organization Architecture</div>
                <div className="text-[11px] text-slate-400">Isolated workspace, custom master data, and RBAC security rules.</div>
              </div>
            </div>

            <div className="flex items-start gap-3 bg-slate-800/40 border border-slate-700/40 p-3 rounded-xl backdrop-blur-sm">
              <Sparkles className="h-5 w-5 text-indigo-400 shrink-0 mt-0.5" />
              <div>
                <div className="text-xs font-semibold text-white">Automated Service & AMC Pipelines</div>
                <div className="text-[11px] text-slate-400">Scheduled maintenance, contract renewals, and field dispatches.</div>
              </div>
            </div>

            <div className="flex items-center justify-between text-[11px] text-slate-400 bg-slate-900/60 border border-slate-800 px-3 py-2 rounded-lg">
              <span className="flex items-center gap-1.5 text-emerald-400">
                <span className="h-2 w-2 rounded-full bg-emerald-400 animate-pulse" />
                Backend API Connected
              </span>
              <span className="text-[10px] text-slate-500 font-mono">http://localhost:9000</span>
            </div>
          </div>
        </div>

        {/* Auth Forms (Tabbed) */}
        <div className="md:col-span-7 space-y-4">
          <Card className="border-slate-800 bg-slate-950/85 backdrop-blur-xl shadow-2xl text-slate-100 overflow-hidden">
            
            {/* Tab Navigation Header */}
            <div className="flex border-b border-slate-800 bg-slate-900/50 p-1">
              <button
                type="button"
                onClick={() => {
                  setActiveTab("login");
                  setLoginError(null);
                }}
                className={`flex-1 py-2.5 text-xs font-semibold rounded-lg transition-all flex items-center justify-center gap-2 ${
                  activeTab === "login"
                    ? "bg-primary text-primary-foreground shadow-md"
                    : "text-slate-400 hover:text-white hover:bg-slate-800/50"
                }`}
              >
                <Lock className="h-3.5 w-3.5" />
                Sign In to Account
              </button>
              <button
                type="button"
                onClick={() => {
                  setActiveTab("register");
                  setRegError(null);
                }}
                className={`flex-1 py-2.5 text-xs font-semibold rounded-lg transition-all flex items-center justify-center gap-2 ${
                  activeTab === "register"
                    ? "bg-primary text-primary-foreground shadow-md"
                    : "text-slate-400 hover:text-white hover:bg-slate-800/50"
                }`}
              >
                <Building2 className="h-3.5 w-3.5" />
                Register Organization
              </button>
            </div>

            {/* REGISTER TAB CONTENT */}
            {activeTab === "register" ? (
              <div className="p-6 space-y-4">
                <div className="space-y-1">
                  <div className="flex items-center justify-between">
                    <CardTitle className="text-lg font-bold text-white flex items-center gap-2">
                      <span>Create Organization & Admin</span>
                      <Badge className="bg-indigo-500/20 text-indigo-300 border-indigo-500/30 text-[10px]">
                        Admin Onboarding
                      </Badge>
                    </CardTitle>
                  </div>
                  <CardDescription className="text-slate-400 text-xs">
                    Registers your enterprise organization and creates the master administrator profile.
                  </CardDescription>
                </div>

                {regError && (
                  <div className="flex items-center gap-2 p-3 bg-red-950/50 border border-red-800/80 rounded-lg text-xs text-red-300 animate-in fade-in-50">
                    <AlertCircle className="h-4 w-4 text-red-400 shrink-0" />
                    <span>{regError}</span>
                  </div>
                )}

                <form onSubmit={handleRegister} className="space-y-3.5">
                  {/* Name fields */}
                  <div className="grid grid-cols-2 gap-3">
                    <div className="space-y-1">
                      <label className="text-xs font-medium text-slate-300 flex items-center gap-1.5">
                        <User className="h-3.5 w-3.5 text-slate-400" />
                        First Name <span className="text-red-400">*</span>
                      </label>
                      <Input
                        type="text"
                        placeholder="e.g. John"
                        value={regFirstName}
                        onChange={(e) => setRegFirstName(e.target.value)}
                        className="h-9 bg-slate-900/90 border-slate-800 text-white placeholder-slate-500 text-xs focus-visible:ring-primary focus-visible:border-primary"
                        required
                      />
                    </div>
                    <div className="space-y-1">
                      <label className="text-xs font-medium text-slate-300 flex items-center gap-1.5">
                        <User className="h-3.5 w-3.5 text-slate-400" />
                        Last Name <span className="text-red-400">*</span>
                      </label>
                      <Input
                        type="text"
                        placeholder="e.g. Doe"
                        value={regLastName}
                        onChange={(e) => setRegLastName(e.target.value)}
                        className="h-9 bg-slate-900/90 border-slate-800 text-white placeholder-slate-500 text-xs focus-visible:ring-primary focus-visible:border-primary"
                        required
                      />
                    </div>
                  </div>

                  {/* Organization Name */}
                  <div className="space-y-1">
                    <label className="text-xs font-medium text-slate-300 flex items-center gap-1.5">
                      <Building2 className="h-3.5 w-3.5 text-slate-400" />
                      Organization / Company Name <span className="text-red-400">*</span>
                    </label>
                    <Input
                      type="text"
                      placeholder="e.g. Acme Enterprise Services"
                      value={regOrgName}
                      onChange={(e) => setRegOrgName(e.target.value)}
                      className="h-9 bg-slate-900/90 border-slate-800 text-white placeholder-slate-500 text-xs focus-visible:ring-primary focus-visible:border-primary"
                      required
                    />
                  </div>

                  {/* Email and Mobile Number */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div className="space-y-1">
                      <label className="text-xs font-medium text-slate-300 flex items-center gap-1.5">
                        <Mail className="h-3.5 w-3.5 text-slate-400" />
                        Work Email <span className="text-red-400">*</span>
                      </label>
                      <Input
                        type="email"
                        placeholder="admin@company.com"
                        value={regEmail}
                        onChange={(e) => setRegEmail(e.target.value)}
                        className="h-9 bg-slate-900/90 border-slate-800 text-white placeholder-slate-500 text-xs focus-visible:ring-primary focus-visible:border-primary"
                        required
                      />
                    </div>
                    <div className="space-y-1">
                      <label className="text-xs font-medium text-slate-300 flex items-center gap-1.5">
                        <Phone className="h-3.5 w-3.5 text-slate-400" />
                        Mobile Number
                      </label>
                      <Input
                        type="tel"
                        placeholder="9876543210"
                        value={regPhone}
                        onChange={(e) => setRegPhone(e.target.value)}
                        className="h-9 bg-slate-900/90 border-slate-800 text-white placeholder-slate-500 text-xs focus-visible:ring-primary focus-visible:border-primary"
                      />
                    </div>
                  </div>

                  {/* Password */}
                  <div className="space-y-1">
                    <label className="text-xs font-medium text-slate-300 flex items-center justify-between">
                      <span className="flex items-center gap-1.5">
                        <Lock className="h-3.5 w-3.5 text-slate-400" />
                        Master Password <span className="text-red-400">*</span>
                      </span>
                      <span className="text-[10px] text-slate-400">Min 8 characters</span>
                    </label>
                    <div className="relative">
                      <Input
                        type={showRegPassword ? "text" : "password"}
                        placeholder="••••••••"
                        value={regPassword}
                        onChange={(e) => setRegPassword(e.target.value)}
                        className="h-9 bg-slate-900/90 border-slate-800 text-white placeholder-slate-500 text-xs pr-10 focus-visible:ring-primary focus-visible:border-primary"
                        required
                      />
                      <button
                        type="button"
                        onClick={() => setShowRegPassword(!showRegPassword)}
                        className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-200 transition-colors"
                      >
                        {showRegPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                      </button>
                    </div>
                  </div>

                  <Button
                    type="submit"
                    disabled={isRegSubmitting}
                    className="w-full h-10 mt-2 font-bold bg-primary hover:bg-primary/90 text-primary-foreground text-xs shadow-lg shadow-primary/20 flex items-center justify-center gap-2 cursor-pointer transition-transform active:scale-[0.99]"
                  >
                    {isRegSubmitting ? (
                      <div className="flex items-center gap-2">
                        <div className="h-4 w-4 animate-spin rounded-full border-2 border-primary-foreground border-t-transparent" />
                        <span>Creating Organization...</span>
                      </div>
                    ) : (
                      <>
                        <span>Register Organization & Launch ERP</span>
                        <ArrowRight className="h-4 w-4" />
                      </>
                    )}
                  </Button>

                  <div className="text-center pt-1">
                    <button
                      type="button"
                      onClick={() => setActiveTab("login")}
                      className="text-xs text-slate-400 hover:text-primary transition-colors cursor-pointer"
                    >
                      Already have an account? <span className="text-primary font-semibold underline">Sign In</span>
                    </button>
                  </div>
                </form>
              </div>
            ) : (
              /* SIGN IN TAB CONTENT */
              <div className="p-6 space-y-4">
                <div className="space-y-1">
                  <CardTitle className="text-lg font-bold text-white">Staff Sign In</CardTitle>
                  <CardDescription className="text-slate-400 text-xs">
                    Authenticate using your registered email and password.
                  </CardDescription>
                </div>

                {loginError && (
                  <div className="flex items-center gap-2 p-3 bg-red-950/50 border border-red-800/80 rounded-lg text-xs text-red-300 animate-in fade-in-50">
                    <AlertCircle className="h-4 w-4 text-red-400 shrink-0" />
                    <span>{loginError}</span>
                  </div>
                )}

                <form onSubmit={handleLogin} className="space-y-4">
                  <div className="space-y-1.5">
                    <label className="text-xs font-semibold text-slate-300 flex items-center gap-1.5">
                      <Mail className="h-3.5 w-3.5 text-slate-400" />
                      Work Email Address
                    </label>
                    <Input
                      type="email"
                      placeholder="admin@company.com"
                      value={loginEmail}
                      onChange={(e) => setLoginEmail(e.target.value)}
                      className="h-10 bg-slate-900 border-slate-800 text-white placeholder-slate-500 focus-visible:ring-primary focus-visible:border-primary text-xs"
                      required
                    />
                  </div>

                  <div className="space-y-1.5">
                    <label className="text-xs font-semibold text-slate-300 flex items-center justify-between">
                      <span className="flex items-center gap-1.5">
                        <Lock className="h-3.5 w-3.5 text-slate-400" />
                        Password
                      </span>
                    </label>
                    <div className="relative">
                      <Input
                        type={showLoginPassword ? "text" : "password"}
                        placeholder="••••••••"
                        value={loginPassword}
                        onChange={(e) => setLoginPassword(e.target.value)}
                        className="h-10 bg-slate-900 border-slate-800 text-white placeholder-slate-500 focus-visible:ring-primary focus-visible:border-primary text-xs pr-10"
                        required
                      />
                      <button
                        type="button"
                        onClick={() => setShowLoginPassword(!showLoginPassword)}
                        className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-200 transition-colors"
                      >
                        {showLoginPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                      </button>
                    </div>
                  </div>

                  <Button
                    type="submit"
                    disabled={isLoginSubmitting}
                    className="w-full h-10 mt-2 font-bold bg-primary hover:bg-primary/90 text-primary-foreground text-xs shadow-md shadow-primary/10 flex items-center justify-center gap-2 cursor-pointer transition-transform active:scale-[0.99]"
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
                      className="text-xs text-slate-400 hover:text-primary transition-colors cursor-pointer"
                    >
                      Need a new enterprise account? <span className="text-primary font-semibold underline">Register Organization</span>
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

