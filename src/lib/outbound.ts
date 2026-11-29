/**
 * Outbound guard: every message the system sends passes through here.
 * Anything that asks for or mentions money, OTPs, PINs, bank details, UPI or links is blocked and logged,
 * because that is exactly what voice-cloning and impersonation scams ask for.
 */
const BLOCK = [
  /\b(otp|one[- ]time (pass)?code|pin|cvv|password)\b/i,
  /\b(upi|gpay|google pay|phonepe|paytm|bhim)\b/i,
  /\b(bank|ifsc|account (no|number)|a\/c|debit card|credit card|net ?banking)\b/i,
  /\b(send|transfer|pay|deposit)\b.{0,20}\b(money|rs\.?|rupees|amount|funds)\b/i,
  /(₹|\brs\.?\s?\d|\binr\s?\d|\brupees\b)/i,
  /(https?:\/\/|www\.|\b[a-z0-9-]+\.(com|in|net|org|io|ly|me|link|xyz)\b)/i,
];

export function blockedReason(text: string): string | null {
  const hit = BLOCK.find((r) => r.test(text));
  return hit ? `matched ${hit.source.slice(0, 40)}` : null;
}
