import type { CompanyBranding } from "@/types/branding.types";

/**
 * Splits intra-state GST into equal CGST and SGST amounts using integer-paise
 * arithmetic so decimal rupees (e.g. 180.50 -> 90.25 + 90.25) never drift.
 */
export function splitIntraStateTax(taxTotal: number): {
  cgstAmount: number;
  sgstAmount: number;
} {
  const safeTotal = Number(taxTotal);
  if (!Number.isFinite(safeTotal) || safeTotal <= 0) {
    return { cgstAmount: 0, sgstAmount: 0 };
  }
  const totalPaise = Math.round(safeTotal * 100);
  const cgstPaise = Math.round(totalPaise / 2);
  const sgstPaise = totalPaise - cgstPaise;
  return {
    cgstAmount: cgstPaise / 100,
    sgstAmount: sgstPaise / 100,
  };
}

/**
 * Parses a configured GST percentage while preserving explicit "0" (tax-exempt)
 * instead of treating 0 as falsy and falling back to 18%.
 */
export function parseGstRate(
  raw: string | number | null | undefined,
  fallback = 18,
): number {
  if (raw === undefined || raw === null) return fallback;
  if (typeof raw === "string" && raw.trim() === "") return fallback;
  const parsed = Number(raw);
  if (!Number.isFinite(parsed) || parsed < 0) return fallback;
  return parsed;
}

/**
 * Extracts a normalized 2-digit Indian GST state code from an explicit code or GSTIN prefix.
 */
export function extractGstinStateCode(
  gstin?: string | null,
  explicitStateCode?: string | null,
): string | undefined {
  const cleanCode = (explicitStateCode || "").trim();
  if (/^\d{2}$/.test(cleanCode)) return cleanCode;
  const cleanGstin = (gstin || "").trim();
  const match = cleanGstin.match(/^(\d{2})/);
  return match ? match[1] : undefined;
}

/**
 * Determines whether a transaction is inter-state (IGST) based on explicit flags
 * or differing seller/party GST state codes or state names.
 */
export function detectInterStateSupply(
  branding: CompanyBranding,
  party?: {
    stateCode?: string | null;
    gstin?: string | null;
    stateName?: string | null;
  },
  explicitInterState?: boolean,
): boolean {
  if (typeof explicitInterState === "boolean") {
    return explicitInterState;
  }

  const sellerCode = extractGstinStateCode(branding.gstin, branding.stateCode);
  const partyCode = extractGstinStateCode(party?.gstin, party?.stateCode);
  if (sellerCode && partyCode) {
    return sellerCode !== partyCode;
  }

  const sellerState = (branding.stateName || "").trim().toLowerCase();
  const partyState = (party?.stateName || "").trim().toLowerCase();
  if (sellerState && partyState) {
    return sellerState !== partyState;
  }

  return false;
}

export function formatInr(amount: number): string {
  return `₹${Number(amount || 0).toLocaleString("en-IN", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
}

export function numberToWordsINR(num: number): string {
  if (!num || Number.isNaN(num) || num <= 0) return "Rupees Zero Only";
  const rounded = Math.round(num);
  const ones = [
    "",
    "One",
    "Two",
    "Three",
    "Four",
    "Five",
    "Six",
    "Seven",
    "Eight",
    "Nine",
    "Ten",
    "Eleven",
    "Twelve",
    "Thirteen",
    "Fourteen",
    "Fifteen",
    "Sixteen",
    "Seventeen",
    "Eighteen",
    "Nineteen",
  ];
  const tens = [
    "",
    "",
    "Twenty",
    "Thirty",
    "Forty",
    "Fifty",
    "Sixty",
    "Seventy",
    "Eighty",
    "Ninety",
  ];

  const inWords = (n: number): string => {
    if (n < 20) return ones[n];
    if (n < 100)
      return (
        tens[Math.floor(n / 10)] + (n % 10 !== 0 ? ` ${ones[n % 10]}` : "")
      );
    if (n < 1000)
      return `${ones[Math.floor(n / 100)]} Hundred${n % 100 !== 0 ? ` ${inWords(n % 100)}` : ""}`;
    if (n < 100000)
      return `${inWords(Math.floor(n / 1000))} Thousand${n % 1000 !== 0 ? ` ${inWords(n % 1000)}` : ""}`;
    if (n < 10000000)
      return `${inWords(Math.floor(n / 100000))} Lakh${n % 100000 !== 0 ? ` ${inWords(n % 100000)}` : ""}`;
    return `${inWords(Math.floor(n / 10000000))} Crore${n % 10000000 !== 0 ? ` ${inWords(n % 10000000)}` : ""}`;
  };

  return `Rupees ${inWords(rounded)} Only`;
}

const SAFE_IMAGE_DATA_URL_RE =
  /^data:image\/(png|jpeg|jpg|webp|gif|svg\+xml);base64,[a-z0-9+/=\s]+$/i;

/**
 * Validates URLs rendered into printable/HTML invoice templates to block
 * javascript:, vbscript:, data:text/html, or SVG data URIs containing script payloads.
 */
export function sanitizeRenderUrl(rawUrl?: string | null): string | undefined {
  const trimmed = (rawUrl || "").trim();
  if (!trimmed) return undefined;

  if (trimmed.startsWith("/") && !trimmed.startsWith("//")) {
    return trimmed;
  }

  if (trimmed.toLowerCase().startsWith("data:")) {
    if (!SAFE_IMAGE_DATA_URL_RE.test(trimmed)) {
      return undefined;
    }
    if (/^data:image\/svg\+xml;/i.test(trimmed)) {
      const b64 = trimmed.slice(trimmed.indexOf(",") + 1);
      try {
        const decoded =
          typeof atob === "function"
            ? atob(b64.replace(/\s+/g, ""))
            : Buffer.from(b64, "base64").toString("utf8");
        if (
          /<script|\bon[a-z]+\s*=|javascript:|<iframe|<object|<embed/i.test(
            decoded,
          )
        ) {
          return undefined;
        }
      } catch {
        return undefined;
      }
    }
    return trimmed;
  }

  try {
    const parsed = new URL(trimmed);
    if (
      parsed.protocol === "https:" ||
      parsed.protocol === "http:" ||
      parsed.protocol === "blob:"
    ) {
      return trimmed;
    }
  } catch {
    return undefined;
  }

  return undefined;
}
