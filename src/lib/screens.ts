export const screens = [
  { slug: "setup", label: "Family" },
  { slug: "call", label: "Call" },
  { slug: "summary", label: "Summary" },
  { slug: "emergency", label: "Emergency" },
  { slug: "trends", label: "Trends" },
  { slug: "safety", label: "Privacy" },
] as const;

export type ScreenSlug = (typeof screens)[number]["slug"];
