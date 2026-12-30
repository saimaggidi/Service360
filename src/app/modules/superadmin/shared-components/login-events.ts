/** Labels for `login_activity_logs.event_type`. */
export const LOGIN_EVENT_LABELS: Record<string, string> = {
  login_success: "Login",
  session_active: "Active (no login needed)",
  login_failed: "Failed login",
  logout: "Logout",
  session_expired: "Session expired",
  session_revoked: "Session revoked",
};

export function loginEventLabel(eventType: string): string {
  return LOGIN_EVENT_LABELS[eventType] ?? eventType;
}
