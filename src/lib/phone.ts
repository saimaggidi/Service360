/**
 * Strips all non-digit characters and caps input at strictly 10 digits.
 */
export function sanitizePhoneInput(value: string): string {
  return value.replace(/\D/g, "").slice(0, 10);
}

/**
 * Returns true if the value contains strictly 10 numeric digits.
 */
export function isValidTenDigitPhone(value: string): boolean {
  return /^\d{10}$/.test(value.replace(/\D/g, ""));
}
