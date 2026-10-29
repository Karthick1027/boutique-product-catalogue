import { site } from "@/config/site";

const E164_DIGITS = /^[1-9]\d{7,14}$/;

const LOCAL_MOBILE = /^[6-9]\d{9}$/; // Indian mobile numbers start with 6–9

/**
 * Normalises a phone number to "+<country code><number>":
 * - international input ("+44 20…", "0044 20…") keeps its country code;
 * - an Indian mobile typed locally ("98765 43210", "098765 43210",
 *   "91 98765 43210") becomes "+919876543210".
 * Returns null for anything else, so a message is never sent to a guessed number.
 */
export function normalizePhone(input: string | null | undefined, defaultCountryCode: string = site.defaultCountryCode): string | null {
  const value = (input ?? "").trim();
  if (!value) return null;
  let digits: string;
  if (value.startsWith("+")) {
    digits = value.replace(/\D/g, "");
  } else if (value.startsWith("00")) {
    digits = value.replace(/\D/g, "").replace(/^00/, "");
  } else {
    const local = value.replace(/\D/g, "").replace(/^0/, "");
    if (LOCAL_MOBILE.test(local)) digits = `${defaultCountryCode}${local}`;
    else if (local.startsWith(defaultCountryCode) && LOCAL_MOBILE.test(local.slice(defaultCountryCode.length))) digits = local;
    else return null;
  }
  return E164_DIGITS.test(digits) ? `+${digits}` : null;
}

/**
 * The digits wa.me expects for the bakery's number: country code + number with
 * the plus sign and formatting removed ("+91 98765 43210" → "919876543210").
 */
export function toWhatsAppDigits(configured: string | null | undefined): string | null {
  return normalizePhone(configured)?.slice(1) ?? null;
}

/** Customer WhatsApp numbers follow the same rules as the bakery number. */
export const normalizeCustomerPhone = normalizePhone;

/** Readable display: "+919876543210" → "+91 98765 43210". */
export function formatPhoneForDisplay(international: string): string {
  const digits = international.replace(/\D/g, "");
  if (digits.startsWith("91") && digits.length === 12) {
    return `+91 ${digits.slice(2, 7)} ${digits.slice(7)}`;
  }
  return digits ? `+${digits}` : "";
}
