export const screens = [
  { slug: "setup", label: "Family", phase: 2, blurb: "Parent details, medicines, call time, verified WhatsApp numbers and the family code word." },
  { slug: "call", label: "Call", phase: 2, blurb: "Amma's phone during the evening call: captions, mic, and the scripted demo." },
  { slug: "summary", label: "Summary", phase: 3, blurb: "The care card, the exact message sent to Ravi with delivery status, and the nudge to call." },
  { slug: "emergency", label: "Emergency", phase: 4, blurb: "Alert timeline to Ravi, Priya and Suresh garu with real send status." },
  { slug: "trends", label: "Trends", phase: 5, blurb: "Seven days of tablets, mood, symptoms and meals. Flags say “Worth checking”." },
  { slug: "safety", label: "Privacy", phase: 5, blurb: "Consent record, code word, audit log of every message, and delete all data." },
] as const;

export type ScreenSlug = (typeof screens)[number]["slug"];
