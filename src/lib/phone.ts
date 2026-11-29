/** "+91 98765 43210" -> "+919876543210" (E.164). */
export const normalize = (n: string) => `+${n.replace(/\D/g, "")}`;

/** "+919876543210" -> "+91*****3210". Use in every log line and audit entry. */
export const mask = (n: string) => {
  const e = normalize(n);
  return `${e.slice(0, 3)}*****${e.slice(-4)}`;
};
