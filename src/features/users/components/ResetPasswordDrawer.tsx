import React, { useState, useEffect } from "react";
import { Sheet, SheetContent } from "@/components/ui/sheet";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Field } from "@/components/data-primitives";
import { generateStrongPassword } from "../utils/password-generator";
import { toast } from "sonner";
import { Check, Eye, EyeOff, Loader2, Lock, RefreshCw } from "lucide-react";

export interface ResetPasswordTarget {
  id: string;
  name: string;
  email: string;
}

export interface ResetPasswordDrawerProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  user: ResetPasswordTarget | null;
  onSave: (userId: string, newPassword: string) => Promise<void> | void;
}

/**
 * Side drawer for resetting a user's password, matching the grouped-card
 * layout of RegisterUserDrawer and EditUserDrawer.
 */
export function ResetPasswordDrawer({
  open,
  onOpenChange,
  user,
  onSave,
}: ResetPasswordDrawerProps) {
  const [newPassword, setNewPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    if (open) {
      setNewPassword("");
      setShowPassword(false);
    }
  }, [open, user?.id]);

  const handleSubmit = async (e?: React.FormEvent) => {
    e?.preventDefault();
    if (!user) return;
    if (!newPassword.trim() || newPassword.trim().length < 6) {
      toast.error("Password must be at least 6 characters");
      return;
    }

    try {
      setIsSubmitting(true);
      await onSave(user.id, newPassword);
      onOpenChange(false);
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : "Failed to reset password");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent
        hideCloseButton
        className="w-full sm:max-w-2xl overflow-y-auto p-0 flex flex-col h-full bg-background border-l shadow-2xl"
      >
        {/* Sticky Header */}
        <div className="sticky top-0 z-10 border-b bg-background/95 px-6 py-4 backdrop-blur shrink-0 flex items-center justify-between gap-3">
          <div>
            <div className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
              Security · Password
            </div>
            <h2 className="mt-1 text-lg font-bold text-foreground">Reset Password</h2>
            <p className="text-xs text-muted-foreground mt-0.5">
              Set or generate a new login password for {user?.name ?? "this user"}.
            </p>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => onOpenChange(false)}
              disabled={isSubmitting}
              className="cursor-pointer h-8 text-xs font-medium"
            >
              Cancel
            </Button>
            <Button
              type="button"
              size="sm"
              onClick={() => void handleSubmit()}
              disabled={isSubmitting}
              className="gap-1.5 font-bold bg-primary text-white hover:bg-primary/95 cursor-pointer shadow-xs h-8 text-xs px-3.5"
            >
              {isSubmitting ? (
                <>
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  Updating...
                </>
              ) : (
                <>
                  <Check className="h-3.5 w-3.5" />
                  Change Password
                </>
              )}
            </Button>
          </div>
        </div>

        {/* Grouped Card Form Body */}
        <form onSubmit={handleSubmit} className="p-6 space-y-5 flex-1 overflow-y-auto bg-muted/15">
          {user && (
            <div className="rounded-xl border border-border/70 bg-card p-5 space-y-2 shadow-2xs">
              <h3 className="text-sm font-semibold text-foreground">Account</h3>
              <div className="rounded-lg border border-border/60 bg-muted/30 px-3.5 py-2.5 text-xs space-y-1">
                <div className="font-semibold text-foreground">{user.name}</div>
                <div className="text-muted-foreground font-mono">{user.email}</div>
              </div>
            </div>
          )}

          <div className="rounded-xl border border-border/70 bg-card p-5 space-y-4 shadow-2xs">
            <div>
              <h3 className="text-sm font-semibold text-foreground">New credentials</h3>
              <p className="text-xs text-muted-foreground mt-0.5">
                Enter a custom password (minimum 6 characters) or generate a random one
              </p>
            </div>

            <Field label="New Security Password" required>
              <div className="flex items-center gap-2">
                <div className="relative flex-1">
                  <Lock className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                  <Input
                    name="reset-user-new-password"
                    type={showPassword ? "text" : "password"}
                    placeholder="Min 6 characters"
                    className="pl-9 pr-9 h-10 bg-background text-sm font-mono"
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    autoComplete="new-password"
                    required
                  />
                  <button
                    type="button"
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground cursor-pointer"
                    onClick={() => setShowPassword((p) => !p)}
                    aria-label={showPassword ? "Hide password" : "Show password"}
                  >
                    {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                </div>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => {
                    setNewPassword(generateStrongPassword());
                    setShowPassword(true);
                  }}
                  className="h-10 gap-1.5 px-3 text-xs font-medium shrink-0 cursor-pointer"
                  title="Generate new password"
                >
                  <RefreshCw className="h-3.5 w-3.5" />
                  Generate
                </Button>
              </div>
            </Field>
          </div>
        </form>
      </SheetContent>
    </Sheet>
  );
}
