import { createFileRoute, useRouter } from "@tanstack/react-router";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { toast } from "sonner";
import { Lock, Mail, Shield, ShieldAlert, UserCheck, Users, Eye, EyeOff } from "lucide-react";
import { setActiveUser } from "@/lib/permissions";

export const Route = createFileRoute("/login")({
  head: () => ({
    meta: [
      { title: "Sign In — Service360" },
      {
        name: "description",
        content: "Access your staff member account on the Service360 Sales & Service Command Center.",
      },
    ],
  }),
  component: LoginPage,
});

// Default seed users from staffDatabase and users registry list
const staffMembers = [
  { id: "USR-001", name: "Anand Krishnan", email: "anand.k@service360.in", role: "Administrator", branch: "BLR-Main", color: "#EF4444" },
  { id: "USR-002", name: "Rajesh Gupta", email: "rajesh.g@service360.in", role: "Branch Manager", branch: "HYD-Regional", color: "#3B82F6" },
  { id: "USR-003", name: "Meera Nair", email: "meera.n@service360.in", role: "Sales Executive", branch: "BLR-Main", color: "#10B981" },
  { id: "USR-004", name: "Vikram Malhotra", email: "vikram.m@service360.in", role: "Service Technician", branch: "CHN-Regional", color: "#F59E0B" },
  { id: "USR-005", name: "Priya Sharma", email: "priya.s@service360.in", role: "Accounts", branch: "BLR-Main", color: "#8B5CF6" },
  { id: "USR-006", name: "Suresh Pillai", email: "suresh.p@service360.in", role: "Support Agent", branch: "HYD-Regional", color: "#EC4899" },
];

function LoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleLogin = (e: React.FormEvent) => {
    e.preventDefault();

    if (!email.trim() || !password.trim()) {
      toast.error("Please fill in both Email and Password fields.");
      return;
    }

    setIsSubmitting(true);

    // Look for matching mock staff member (case-insensitive email matching)
    const matchedStaff = staffMembers.find(
      (member) => member.email.toLowerCase() === email.trim().toLowerCase()
    );

    setTimeout(() => {
      setIsSubmitting(false);

      if (matchedStaff && password === "P@ssword123") {
        // Log in the user
        localStorage.setItem("service360_is_logged_in", "true");
        setActiveUser({
          id: matchedStaff.id,
          name: matchedStaff.name,
          email: matchedStaff.email,
          role: matchedStaff.role,
          branch: matchedStaff.branch,
        });

        toast.success(`Welcome back, ${matchedStaff.name}! Logged in as ${matchedStaff.role}.`);
        router.navigate({ to: "/" });
      } else if (matchedStaff) {
        toast.error("Incorrect Password. (Hint: Use 'P@ssword123' for mock accounts)");
      } else {
        toast.error("No staff member account found with this email address.");
      }
    }, 800);
  };

  const handleQuickLogin = (member: typeof staffMembers[0]) => {
    setEmail(member.email);
    setPassword("P@ssword123");
    toast.info(`Autofilled credentials for ${member.name}`);
  };

  return (
    <div className="relative min-h-screen w-full bg-gradient-to-br from-slate-900 via-slate-950 to-indigo-950 flex flex-col items-center justify-center px-4 py-8">
      {/* Decorative Blur Orbs */}
      <div className="absolute top-1/4 left-1/4 h-[300px] w-[300px] -translate-x-1/2 rounded-full bg-indigo-500/10 blur-[80px]" />
      <div className="absolute bottom-1/4 right-1/4 h-[350px] w-[350px] translate-x-1/2 rounded-full bg-primary/10 blur-[100px]" />

      <div className="w-full max-w-5xl grid md:grid-cols-12 gap-6 items-center z-10">
        
        {/* Brand Banner section */}
        <div className="md:col-span-6 text-white space-y-6 pr-4">
          <div className="inline-flex h-11 w-11 items-center justify-center rounded-xl bg-primary text-primary-foreground font-black text-xl shadow-lg shadow-primary/20">
            S
          </div>
          <div className="space-y-2">
            <h1 className="text-3xl font-extrabold tracking-tight sm:text-4xl text-transparent bg-clip-text bg-gradient-to-r from-white via-slate-100 to-indigo-200">
              Service360 Command Center
            </h1>
            <p className="text-sm text-slate-400 leading-relaxed">
              Enterprise-grade Sales & Service ERP. Log in using your registered staff account credentials to access your designated branch operations dashboard.
            </p>
          </div>

          <div className="grid grid-cols-2 gap-3 text-xs text-slate-400">
            <div className="flex items-center gap-2 bg-slate-800/30 border border-slate-700/30 p-2.5 rounded-lg">
              <Shield className="h-4 w-4 text-primary shrink-0" />
              <span>RBAC Policy Access Control</span>
            </div>
            <div className="flex items-center gap-2 bg-slate-800/30 border border-slate-700/30 p-2.5 rounded-lg">
              <UserCheck className="h-4 w-4 text-emerald-500 shrink-0" />
              <span>Staff Activity Audit Logged</span>
            </div>
          </div>
        </div>

        {/* Login form Card & Quick emulation panel */}
        <div className="md:col-span-6 space-y-4">
          <Card className="border-slate-800 bg-slate-950/80 backdrop-blur-md shadow-2xl text-slate-100">
            <CardHeader className="pb-4">
              <CardTitle className="text-xl font-bold text-white">Staff Sign In</CardTitle>
              <CardDescription className="text-slate-400 text-xs">
                Enter your system email and access password below.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <form onSubmit={handleLogin} className="space-y-4">
                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-slate-300 flex items-center gap-1.5">
                    <Mail className="h-3.5 w-3.5 text-slate-400" />
                    System Email Address
                  </label>
                  <Input
                    type="email"
                    placeholder="e.g. name@service360.in"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="h-10 bg-slate-900 border-slate-800 text-white placeholder-slate-500 focus-visible:ring-primary focus-visible:border-primary text-xs"
                    required
                  />
                </div>

                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-slate-300 flex items-center gap-1.5">
                    <Lock className="h-3.5 w-3.5 text-slate-400" />
                    Password
                  </label>
                  <div className="relative">
                    <Input
                      type={showPassword ? "text" : "password"}
                      placeholder="••••••••"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      className="h-10 bg-slate-900 border-slate-800 text-white placeholder-slate-500 focus-visible:ring-primary focus-visible:border-primary text-xs pr-10"
                      required
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword(!showPassword)}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-200 transition-colors"
                    >
                      {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                    </button>
                  </div>
                </div>

                <Button
                  type="submit"
                  disabled={isSubmitting}
                  className="w-full h-10 mt-2 font-bold bg-primary hover:bg-primary/90 text-primary-foreground text-xs shadow-md shadow-primary/10 flex items-center justify-center gap-1"
                >
                  {isSubmitting ? (
                    <div className="h-4 w-4 animate-spin rounded-full border-2 border-primary-foreground border-t-transparent" />
                  ) : (
                    <span>Authenticate Account</span>
                  )}
                </Button>
              </form>
            </CardContent>
          </Card>

          {/* Quick simulation helper panel */}
          <Card className="border-slate-800/80 bg-slate-950/40 text-slate-300">
            <CardHeader className="py-3 px-4 border-b border-slate-800/50">
              <CardTitle className="text-xs font-bold uppercase tracking-wider text-slate-400 flex items-center gap-1.5">
                <Users className="h-4 w-4 text-primary" />
                Quick-Login Emulator Panel
              </CardTitle>
            </CardHeader>
            <CardContent className="p-3">
              <div className="grid grid-cols-2 gap-2">
                {staffMembers.map((member) => (
                  <button
                    key={member.id}
                    onClick={() => handleQuickLogin(member)}
                    className="flex flex-col items-start gap-0.5 rounded-lg border border-slate-800 hover:border-slate-700 bg-slate-900/50 hover:bg-slate-900 p-2 text-left transition-colors cursor-pointer group"
                  >
                    <span className="font-semibold text-[10px] text-white flex items-center justify-between w-full">
                      {member.name}
                    </span>
                    <span className="text-[8px] text-slate-400 flex items-center gap-1">
                      <span className="h-1.5 w-1.5 rounded-full" style={{ backgroundColor: member.color }} />
                      {member.role}
                    </span>
                  </button>
                ))}
              </div>
            </CardContent>
          </Card>
        </div>

      </div>
    </div>
  );
}
