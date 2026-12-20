import React, { useState, useEffect } from "react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Field } from "@/components/data-primitives";
import { toast } from "sonner";
import { Check, Copy, MessageCircle, ShieldCheck } from "lucide-react";

export interface ShareCredentialsData {
  name: string;
  email: string;
  password: string;
  roleName: string;
  phone?: string | null;
}

export interface ShareCredentialsDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  credentials: ShareCredentialsData | null;
}

function normalizeWhatsAppDigits(raw: string): string {
  const digits = raw.replace(/\D/g, "");
  if (digits.length === 10) return `91${digits}`;
  return digits;
}

/**
 * Modal shown immediately after registering a new user so the administrator
 * can copy or share login credentials (email + password) via WhatsApp.
 */
export function ShareCredentialsDialog({
  open,
  onOpenChange,
  credentials,
}: ShareCredentialsDialogProps) {
  const [phone, setPhone] = useState("");
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (open && credentials) {
      setPhone(credentials.phone || "");
      setCopied(false);
    }
  }, [open, credentials]);

  if (!credentials) return null;

  const loginUrl =
    typeof window !== "undefined" ? `${window.location.origin}/login` : "/login";

  const messageText = [
    `Hello ${credentials.name},`,
    ``,
    `Your Service360 account has been created (${credentials.roleName}).`,
    `Login URL: ${loginUrl}`,
    `Email: ${credentials.email}`,
    `Password: ${credentials.password}`,
    ``,
    `Please sign in and change your password if needed.`,
  ].join("\n");

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(messageText);
      setCopied(true);
      toast.success("Login credentials copied to clipboard");
      setTimeout(() => setCopied(false), 2000);
    } catch {
      toast.error("Unable to copy to clipboard");
    }
  };

  const handleShareWhatsApp = () => {
    const digits = normalizeWhatsAppDigits(phone);
    if (!digits) {
      toast.error("Please enter a valid WhatsApp phone number");
      return;
    }
    const url = `https://wa.me/${digits}?text=${encodeURIComponent(messageText)}`;
    window.open(url, "_blank", "noopener,noreferrer");
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2 text-base">
            <ShieldCheck className="h-5 w-5 text-emerald-600" />
            User Registered — Share Login Credentials
          </DialogTitle>
          <DialogDescription className="text-xs">
            Share the email address and initial password with{" "}
            <span className="font-semibold text-foreground">{credentials.name}</span> so they can
            log in with <span className="font-semibold text-foreground">{credentials.roleName}</span>{" "}
            permissions.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4 py-2">
          <div className="rounded-xl border border-border/70 bg-muted/30 p-3.5 space-y-2 text-xs">
            <div className="flex items-center justify-between gap-2">
              <span className="text-muted-foreground">Security Role</span>
              <span className="font-semibold text-foreground">{credentials.roleName}</span>
            </div>
            <div className="flex items-center justify-between gap-2">
              <span className="text-muted-foreground">Email Address</span>
              <span className="font-mono font-semibold text-foreground">{credentials.email}</span>
            </div>
            <div className="flex items-center justify-between gap-2">
              <span className="text-muted-foreground">Initial Password</span>
              <span className="font-mono font-semibold text-foreground">{credentials.password}</span>
            </div>
          </div>

          <Field label="WhatsApp Number">
            <Input
              placeholder="e.g. 9876543210 or +91 9876543210"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              className="h-10 text-sm"
            />
          </Field>
        </div>

        <DialogFooter className="flex-col sm:flex-row gap-2">
          <Button
            type="button"
            variant="outline"
            onClick={() => void handleCopy()}
            className="gap-1.5 cursor-pointer"
          >
            {copied ? <Check className="h-4 w-4 text-emerald-600" /> : <Copy className="h-4 w-4" />}
            {copied ? "Copied" : "Copy Credentials"}
          </Button>
          <Button
            type="button"
            onClick={handleShareWhatsApp}
            className="gap-1.5 bg-emerald-600 hover:bg-emerald-700 text-white cursor-pointer"
          >
            <MessageCircle className="h-4 w-4" />
            Share via WhatsApp
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
