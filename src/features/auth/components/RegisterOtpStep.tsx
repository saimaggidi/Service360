import { useEffect, useRef, useState } from "react";
import { AlertCircle, ArrowLeft, ArrowRight, MailCheck } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { CardDescription, CardTitle } from "@/components/ui/card";
import {
  InputOTP,
  InputOTPGroup,
  InputOTPSlot,
} from "@/components/ui/input-otp";
import { ApiError } from "@/services/api/api-error";

const CODE_LENGTH = 6;

interface RegisterOtpStepProps {
  email: string;
  /** Epoch milliseconds from which another code may be requested. */
  resendAt: number;
  sendsLeft?: number;
  /** Verifies the code. Rejects with the API error when the code is wrong. */
  onVerify: (otp: string) => Promise<void>;
  onResend: () => Promise<void>;
  onBack: () => void;
  title?: string;
  submitLabel?: string;
  verifyingLabel?: string;
  backLabel?: string;
}

function formatWait(seconds: number): string {
  if (seconds < 60) return `${seconds}s`;
  return `${Math.floor(seconds / 60)}m ${String(seconds % 60).padStart(2, "0")}s`;
}

export function RegisterOtpStep({
  email,
  resendAt,
  sendsLeft,
  onVerify,
  onResend,
  onBack,
  title = "Verify your email",
  submitLabel = "Verify & Create Organization",
  verifyingLabel = "Creating Organization...",
  backLabel = "Change email or details",
}: RegisterOtpStepProps) {
  const [otp, setOtp] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [isVerifying, setIsVerifying] = useState(false);
  const [isResending, setIsResending] = useState(false);
  const [now, setNow] = useState(() => Date.now());
  const inputRef = useRef<HTMLInputElement>(null);

  const secondsLeft = Math.max(0, Math.ceil((resendAt - now) / 1000));
  const isWaiting = secondsLeft > 0;

  useEffect(() => {
    setNow(Date.now());
    const timer = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(timer);
  }, [resendAt]);

  // The input is disabled (and loses focus) while verifying; give it back for the next try.
  useEffect(() => {
    if (!isVerifying) inputRef.current?.focus();
  }, [isVerifying]);

  const handleVerify = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isVerifying || otp.length !== CODE_LENGTH) return;
    setError(null);
    setIsVerifying(true);
    try {
      await onVerify(otp);
    } catch (err) {
      setError(
        err instanceof Error && err.message
          ? err.message
          : "Verification failed. Please try again.",
      );
      // Keep the code when it was not the problem (network, server), so the user can just retry.
      if (ApiError.isApiError(err) && err.code.startsWith("Otp.")) {
        setOtp("");
      }
    } finally {
      setIsVerifying(false);
    }
  };

  const handleResend = async () => {
    setError(null);
    setIsResending(true);
    try {
      await onResend();
      setOtp("");
      toast.success("A new code is on its way.");
      inputRef.current?.focus();
    } catch (err) {
      setError(
        err instanceof Error && err.message
          ? err.message
          : "Could not send a new code. Try again.",
      );
    } finally {
      setIsResending(false);
    }
  };

  return (
    <div className="p-5 sm:p-8 space-y-5">
      <div className="space-y-1.5">
        <CardTitle className="text-xl sm:text-2xl font-bold tracking-tight text-slate-900 flex items-center gap-2">
          <MailCheck className="h-5 w-5 text-[#1e3a5f] shrink-0" />
          {title}
        </CardTitle>
        <CardDescription className="text-slate-500 text-xs sm:text-sm">
          Enter the 6-digit code we sent to{" "}
          <span className="font-semibold text-slate-800 break-all">
            {email}
          </span>
          . It is valid for 10 minutes. Check your spam folder if you don&apos;t
          see it.
        </CardDescription>
      </div>

      {error && (
        <div
          id="otp-error"
          role="alert"
          className="flex items-center gap-2 p-3 bg-red-50 border border-red-200 rounded-xl text-xs sm:text-sm text-red-700 animate-in fade-in-50"
        >
          <AlertCircle className="h-4 w-4 text-red-500 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      <form onSubmit={handleVerify} className="space-y-5">
        <InputOTP
          ref={inputRef}
          autoFocus
          maxLength={CODE_LENGTH}
          value={otp}
          onChange={setOtp}
          pattern="^\d+$"
          pasteTransformer={(pasted) => pasted.replace(/\D/g, "")}
          inputMode="numeric"
          autoComplete="one-time-code"
          aria-label="Verification code"
          aria-invalid={Boolean(error)}
          aria-describedby={error ? "otp-error" : undefined}
          disabled={isVerifying}
          containerClassName="justify-center"
        >
          <InputOTPGroup className="gap-2 sm:gap-3">
            {Array.from({ length: CODE_LENGTH }, (_, index) => (
              <InputOTPSlot
                key={index}
                index={index}
                className="h-12 w-10 sm:h-14 sm:w-12 rounded-lg border border-slate-300 bg-white text-lg sm:text-xl font-bold text-slate-900 first:rounded-lg last:rounded-lg"
              />
            ))}
          </InputOTPGroup>
        </InputOTP>

        <Button
          type="submit"
          disabled={isVerifying || otp.length !== CODE_LENGTH}
          className="w-full h-11 font-semibold bg-[#1e3a5f] hover:bg-[#162d4b] text-white text-sm rounded-xl shadow-sm flex items-center justify-center gap-2 cursor-pointer transition-all active:scale-[0.99]"
        >
          {isVerifying ? (
            <>
              <div className="h-4 w-4 animate-spin rounded-full border-2 border-white border-t-transparent" />
              <span>{verifyingLabel}</span>
            </>
          ) : (
            <>
              <span>{submitLabel}</span>
              <ArrowRight className="h-4 w-4" />
            </>
          )}
        </Button>

        <div className="flex flex-wrap items-center justify-between gap-2 text-xs sm:text-[13px]">
          <button
            type="button"
            onClick={onBack}
            disabled={isVerifying}
            className="flex items-center gap-1.5 text-slate-500 hover:text-slate-800 transition-colors cursor-pointer disabled:opacity-50"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            {backLabel}
          </button>
          <button
            type="button"
            onClick={handleResend}
            disabled={isWaiting || isResending || isVerifying || sendsLeft === 0}
            className="font-semibold text-[#1e3a5f] underline underline-offset-2 cursor-pointer disabled:cursor-not-allowed disabled:text-slate-400 disabled:no-underline"
          >
            {isResending
              ? "Sending..."
              : isWaiting
                ? `Resend code in ${formatWait(secondsLeft)}`
                : sendsLeft === 0
                  ? "Hourly limit reached"
                  : "Resend code"}
          </button>
        </div>
        {typeof sendsLeft === "number" && (
          <p className="text-[11px] text-slate-500 text-center">
            {sendsLeft === 0
              ? "Maximum 3 codes sent this hour. Try again after the timer expires."
              : `${sendsLeft} of 3 code${sendsLeft === 1 ? "" : "s"} remaining this hour`}
          </p>
        )}
      </form>
    </div>
  );
}
