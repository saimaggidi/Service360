import { useEffect, useRef, useState } from "react";
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Eye,
  EyeOff,
  KeyRound,
  Lock,
  Mail,
} from "lucide-react";
import { toast } from "sonner";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  InputOTP,
  InputOTPGroup,
  InputOTPSlot,
} from "@/components/ui/input-otp";
import { authService } from "../services/auth.service";
import { ApiError } from "@/services/api/api-error";

const CODE_LENGTH = 6;

interface ForgotPasswordDialogProps {
  open: boolean;
  initialEmail?: string;
  onOpenChange: (open: boolean) => void;
  onPasswordResetSuccess?: (email: string) => void;
}

function formatWait(seconds: number): string {
  if (seconds < 60) return `${seconds}s`;
  return `${Math.floor(seconds / 60)}m ${String(seconds % 60).padStart(2, "0")}s`;
}

export function ForgotPasswordDialog({
  open,
  initialEmail = "",
  onOpenChange,
  onPasswordResetSuccess,
}: ForgotPasswordDialogProps) {
  const [step, setStep] = useState<"email" | "verify" | "done">("email");
  const [email, setEmail] = useState(initialEmail);
  const [otp, setOtp] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showNewPassword, setShowNewPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isResending, setIsResending] = useState(false);
  const [resendAt, setResendAt] = useState(0);
  const [sendsLeft, setSendsLeft] = useState<number | null>(null);
  const [now, setNow] = useState(() => Date.now());
  const otpInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (open) {
      setStep("email");
      setEmail(initialEmail);
      setOtp("");
      setNewPassword("");
      setConfirmPassword("");
      setShowNewPassword(false);
      setShowConfirmPassword(false);
      setError(null);
      setResendAt(0);
      setSendsLeft(null);
    }
  }, [open, initialEmail]);

  useEffect(() => {
    if (!open || resendAt <= 0) return;
    setNow(Date.now());
    const timer = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(timer);
  }, [open, resendAt]);

  const secondsLeft = Math.max(0, Math.ceil((resendAt - now) / 1000));
  const isWaiting = secondsLeft > 0;
  const isLimitReached = sendsLeft === 0 && isWaiting;

  const requestOtp = async (targetEmail: string) => {
    try {
      const result = await authService.requestForgotPasswordOtp(targetEmail);
      setResendAt(Date.now() + (result.resendAfterSeconds ?? 60) * 1000);
      if (typeof result.sendsLeft === "number") {
        setSendsLeft(result.sendsLeft);
      }
    } catch (err) {
      const retryAfter = ApiError.isApiError(err) ? err.details?.retryAfterSeconds : undefined;
      if (typeof retryAfter === "number") {
        setResendAt(Date.now() + retryAfter * 1000);
        if (ApiError.isApiError(err) && err.status === 429) {
          setSendsLeft(0);
        }
      }
      throw err;
    }
  };

  const handleRequestOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    const trimmed = email.trim().toLowerCase();
    if (!trimmed) {
      setError("Please enter your registered email address.");
      return;
    }
    setIsSubmitting(true);
    try {
      await requestOtp(trimmed);
      setEmail(trimmed);
      setOtp("");
      setStep("verify");
      toast.success("If an account exists for that email, a reset code has been sent.");
    } catch (err) {
      const msg =
        err instanceof Error && err.message
          ? err.message
          : "Could not send reset code. Please try again.";
      setError(msg);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleResend = async () => {
    setError(null);
    setIsResending(true);
    try {
      await requestOtp(email.trim().toLowerCase());
      setOtp("");
      toast.success("A new reset code is on its way.");
      otpInputRef.current?.focus();
    } catch (err) {
      const msg =
        err instanceof Error && err.message
          ? err.message
          : "Could not resend reset code. Please try again.";
      setError(msg);
    } finally {
      setIsResending(false);
    }
  };

  const handleResetPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (otp.length !== CODE_LENGTH) {
      setError("Please enter the 6-digit verification code.");
      return;
    }
    if (newPassword.length < 8) {
      setError("New password must be at least 8 characters long.");
      return;
    }
    if (newPassword !== confirmPassword) {
      setError("Passwords do not match.");
      return;
    }
    setIsSubmitting(true);
    try {
      await authService.resetPasswordWithOtp({
        email: email.trim().toLowerCase(),
        otp,
        newPassword,
      });
      setStep("done");
      toast.success("Password updated successfully! You can now sign in.");
      onPasswordResetSuccess?.(email.trim().toLowerCase());
    } catch (err) {
      const msg =
        err instanceof Error && err.message
          ? err.message
          : "Failed to reset password. Please check the code and try again.";
      setError(msg);
      if (ApiError.isApiError(err) && err.code.startsWith("Otp.")) {
        setOtp("");
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="inset-x-auto bottom-auto left-1/2 top-1/2 w-[calc(100vw-2rem)] max-w-md -translate-x-1/2 -translate-y-1/2 rounded-2xl p-5 sm:p-6 data-[state=closed]:slide-out-to-bottom-0 data-[state=open]:slide-in-from-bottom-0 data-[state=closed]:zoom-out-95 data-[state=open]:zoom-in-95 [&>div:first-child]:hidden">
        {step === "email" && (
          <>
            <DialogHeader>
              <DialogTitle className="flex items-center gap-2 text-slate-900">
                <KeyRound className="h-5 w-5 text-[#1e3a5f]" />
                Reset your password
              </DialogTitle>
              <DialogDescription className="text-xs sm:text-sm text-slate-500">
                Enter your registered work email address and we&apos;ll send you a 6-digit
                verification code.
              </DialogDescription>
            </DialogHeader>

            {error && (
              <div
                role="alert"
                className="flex items-center gap-2 p-3 bg-red-50 border border-red-200 rounded-xl text-xs text-red-700"
              >
                <AlertCircle className="h-4 w-4 text-red-500 shrink-0" />
                <span>{error}</span>
              </div>
            )}

            <form onSubmit={handleRequestOtp} className="space-y-4 pt-1">
              <div className="space-y-1.5">
                <label
                  htmlFor="forgot-email"
                  className="text-xs font-semibold text-slate-700 flex items-center gap-1.5"
                >
                  <Mail className="h-3.5 w-3.5 text-slate-400" />
                  Work Email Address
                </label>
                <Input
                  id="forgot-email"
                  type="email"
                  autoComplete="email"
                  placeholder="name@company.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="h-11 bg-white border-slate-200 text-sm focus-visible:ring-[#163463]/20 focus-visible:border-[#163463]"
                  required
                  autoFocus
                />
              </div>

              <div className="flex items-center justify-end gap-2 pt-1">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => onOpenChange(false)}
                  className="h-10 text-xs sm:text-sm"
                >
                  Cancel
                </Button>
                <Button
                  type="submit"
                  disabled={isSubmitting || isLimitReached}
                  className="h-10 bg-[#1e3a5f] hover:bg-[#162d4b] text-white text-xs sm:text-sm gap-1.5"
                >
                  {isSubmitting
                    ? "Sending code..."
                    : isLimitReached
                      ? `Wait ${formatWait(secondsLeft)}`
                      : "Send Reset Code"}
                  {!isSubmitting && !isLimitReached && <ArrowRight className="h-4 w-4" />}
                </Button>
              </div>
            </form>
          </>
        )}

        {step === "verify" && (
          <>
            <DialogHeader>
              <DialogTitle className="flex items-center gap-2 text-slate-900">
                <Lock className="h-5 w-5 text-[#1e3a5f]" />
                Enter code &amp; new password
              </DialogTitle>
              <DialogDescription className="text-xs sm:text-sm text-slate-500">
                We sent a 6-digit code to{" "}
                <span className="font-semibold text-slate-800 break-all">{email}</span>.
                Valid for 10 minutes.
              </DialogDescription>
            </DialogHeader>

            {error && (
              <div
                role="alert"
                className="flex items-center gap-2 p-3 bg-red-50 border border-red-200 rounded-xl text-xs text-red-700"
              >
                <AlertCircle className="h-4 w-4 text-red-500 shrink-0" />
                <span>{error}</span>
              </div>
            )}

            <form onSubmit={handleResetPassword} className="space-y-4 pt-1">
              <div className="space-y-2">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-semibold text-slate-700">6-digit verification code</span>
                  <button
                    type="button"
                    disabled={isWaiting || isResending || sendsLeft === 0}
                    onClick={handleResend}
                    className="font-semibold text-[#1e3a5f] disabled:text-slate-400 hover:underline cursor-pointer disabled:cursor-not-allowed"
                  >
                    {isResending
                      ? "Sending..."
                      : isWaiting
                        ? `Resend in ${formatWait(secondsLeft)}`
                        : sendsLeft === 0
                          ? "Hourly limit reached"
                          : "Resend code"}
                  </button>
                </div>
                {sendsLeft !== null && (
                  <p className="text-[11px] text-slate-500 text-right">
                    {sendsLeft === 0
                      ? "Maximum 3 codes sent this hour."
                      : `${sendsLeft} of 3 code${sendsLeft === 1 ? "" : "s"} remaining this hour`}
                  </p>
                )}
                <InputOTP
                  ref={otpInputRef}
                  autoFocus
                  maxLength={CODE_LENGTH}
                  value={otp}
                  onChange={setOtp}
                  pattern="^\d+$"
                  pasteTransformer={(pasted) => pasted.replace(/\D/g, "")}
                  inputMode="numeric"
                  autoComplete="one-time-code"
                  disabled={isSubmitting}
                  containerClassName="justify-center"
                >
                  <InputOTPGroup className="gap-2">
                    {Array.from({ length: CODE_LENGTH }, (_, index) => (
                      <InputOTPSlot
                        key={index}
                        index={index}
                        className="h-11 w-10 rounded-lg border border-slate-300 bg-white text-base font-bold text-slate-900 first:rounded-lg last:rounded-lg"
                      />
                    ))}
                  </InputOTPGroup>
                </InputOTP>
              </div>

              <div className="space-y-1.5">
                <label
                  htmlFor="forgot-new-password"
                  className="text-xs font-semibold text-slate-700 flex items-center justify-between"
                >
                  <span>New Password</span>
                  <span className="text-[11px] font-normal text-slate-400">Min 8 characters</span>
                </label>
                <div className="relative">
                  <Input
                    id="forgot-new-password"
                    type={showNewPassword ? "text" : "password"}
                    autoComplete="new-password"
                    placeholder="Enter new password"
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    className="h-10 pr-10 text-sm"
                    required
                  />
                  <button
                    type="button"
                    aria-label={showNewPassword ? "Hide password" : "Show password"}
                    onClick={() => setShowNewPassword((v) => !v)}
                    className="absolute right-2 top-1/2 -translate-y-1/2 h-8 w-8 flex items-center justify-center text-slate-400 hover:text-slate-700 cursor-pointer"
                  >
                    {showNewPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                </div>
              </div>

              <div className="space-y-1.5">
                <label
                  htmlFor="forgot-confirm-password"
                  className="text-xs font-semibold text-slate-700 block"
                >
                  Confirm New Password
                </label>
                <div className="relative">
                  <Input
                    id="forgot-confirm-password"
                    type={showConfirmPassword ? "text" : "password"}
                    autoComplete="new-password"
                    placeholder="Re-enter new password"
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    className="h-10 pr-10 text-sm"
                    required
                  />
                  <button
                    type="button"
                    aria-label={showConfirmPassword ? "Hide password" : "Show password"}
                    onClick={() => setShowConfirmPassword((v) => !v)}
                    className="absolute right-2 top-1/2 -translate-y-1/2 h-8 w-8 flex items-center justify-center text-slate-400 hover:text-slate-700 cursor-pointer"
                  >
                    {showConfirmPassword ? (
                      <EyeOff className="h-4 w-4" />
                    ) : (
                      <Eye className="h-4 w-4" />
                    )}
                  </button>
                </div>
              </div>

              <div className="flex items-center justify-between gap-2 pt-1">
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={() => {
                    setStep("email");
                    setError(null);
                  }}
                  className="gap-1 text-xs text-slate-600"
                >
                  <ArrowLeft className="h-3.5 w-3.5" />
                  Change email
                </Button>
                <Button
                  type="submit"
                  disabled={isSubmitting || otp.length !== CODE_LENGTH}
                  className="h-10 bg-[#1e3a5f] hover:bg-[#162d4b] text-white text-xs sm:text-sm"
                >
                  {isSubmitting ? "Resetting..." : "Update Password"}
                </Button>
              </div>
            </form>
          </>
        )}

        {step === "done" && (
          <div className="space-y-4 py-2 text-center">
            <div className="mx-auto grid h-12 w-12 place-items-center rounded-full bg-emerald-50 text-emerald-600 border border-emerald-200">
              <CheckCircle2 className="h-6 w-6" />
            </div>
            <div className="space-y-1">
              <h3 className="text-lg font-bold text-slate-900">Password Updated</h3>
              <p className="text-xs sm:text-sm text-slate-500">
                Your password for <span className="font-semibold text-slate-800">{email}</span> has
                been changed. You can now sign in with your new password.
              </p>
            </div>
            <Button
              type="button"
              onClick={() => onOpenChange(false)}
              className="w-full h-10 bg-[#1e3a5f] hover:bg-[#162d4b] text-white"
            >
              Back to Sign In
            </Button>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}
