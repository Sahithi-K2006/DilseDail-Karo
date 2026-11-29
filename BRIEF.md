Build "Dil Se Dial Karo", a working, deployable prototype for the Scaler x Wispr Flow "India Runs on Voice" challenge. Work phase by phase. After every phase: run the build and lint, fix every error, tell me exactly what to test, and wait for me. No TODOs, no placeholders, no fake success messages.

## 1. PRODUCT
A voice-first AI companion that checks on elderly parents in India every evening, in their own language (Telugu, Hindi, English, code-mixed), and sends their children a short English care summary on WhatsApp. The parent never uses an app. The child replies with a WhatsApp voice note, which is played to the parent on the next call. Words like "I fell" alert the family instantly. Promise: "It doesn't replace your call. It makes sure your call matters."

Demo family: Lakshmi Amma, 68, Vijayawada, Telugu, BP and sugar tablets, knee pain. Son Ravi in Bengaluru. Sibling Priya. Neighbour Suresh garu. Family code word: "Mallepuvvu" (మల్లెపువ్వు).

## 2. WHAT IS REAL vs SIMULATED (be honest in the UI)
- REAL: voice conversation in the browser (speech recognition + audio clips), AI extraction, WhatsApp summary sent to the child's real WhatsApp, WhatsApp emergency alerts, child's WhatsApp voice-note reply received by webhook and played on the next call.
- SIMULATED: the phone call itself happens in a browser "call simulator" that looks like the parent's phone. Label it "Prototype: in production this is a normal phone call via a telephony API (Exotel/Twilio Voice)".

## 3. TECH STACK (use exactly this)
- Next.js 14+ (App Router) + TypeScript strict + Tailwind CSS, deployed on Vercel.
- Route handlers for all server logic in /app/api/*.
- Database: Vercel Postgres or Supabase (free tier) via Prisma. If no DATABASE_URL is set, fall back to an in-memory store and show a "Demo storage" badge.
- WhatsApp: provider chosen by env WHATSAPP_PROVIDER = "twilio" | "meta". Write one interface `sendWhatsApp(to, text)` and `downloadMedia(id)` with two implementations.
- LLM: env LLM_PROVIDER = "gemini" | "groq", key LLM_API_KEY, server-side only.
- Speech in: Web Speech API (lang te-IN / hi-IN / en-IN). Speech out: clips in /public/audio first, speechSynthesis fallback, captions always visible.
- Child voice note recording in browser: MediaRecorder.
- Validation: zod everywhere. Charts: Recharts. Icons: lucide-react. Motion: Framer Motion.

## 4. SCREENS
Landing "/": clean, warm one-page story (problem, how it works in 3 steps, live demo button, safety, "Built hands-free with Wispr Flow", team name Dil Se Dial Karo).

App "/app" (sidebar on desktop, bottom tabs on mobile):
1. Family Setup: parent name, language, phone, medicines with times, conditions, call time; child's WhatsApp number; emergency contacts (sibling, neighbour) with WhatsApp numbers; family code word; child records an intro voice note. "Verify my WhatsApp" button sends a 6-digit code to the child's WhatsApp; the number is only saved after the code is entered.
2. Call Simulator: parent's-phone look, big captions (Telugu script + romanised line), big mic button, timer, waveform. Flow: greeting clip (says it is Ravi's helper + code word) → first call only: child's intro voice note, then consent clip and spoken yes/no recorded as consent → health questions → mood and needs → confirm key answers → goodbye clip. Parent can say "call later"/"stop" at any time. If a queued child voice note exists, play it right after the greeting.
3. Summary: shows the extracted card + the exact WhatsApp message sent, with delivery status (queued / sent / delivered / failed) from the provider. Nudge card if mood is low: "Amma misses you and her knee hurts. Call her tonight?" with 2 talking points.
4. Emergency: full-screen timeline. Sends WhatsApp alerts to child, sibling, neighbour, showing each real send status.
5. Trends: 7 days of seeded history (adherence, mood, symptoms, meals), flags say "Worth checking", never diagnoses.
6. Privacy & Safety: consent record (date, time, the words spoken), masked code word, verified calling number, "Summaries only, recordings never shared" (locked on), audit log of every message sent, "Delete all data" with confirmation.

Plus a "Run Demo" button (works with no mic and no API keys): scenario 1 normal call → summary + nudge; scenario 2 "nenu bathroom lo padipoyanu" → emergency.

## 5. WHATSAPP FLOWS
- After each call: send the summary (under 60 words, English) to the child's verified number. Format:
  "Dil Se Dial Karo: Amma's update (29 Nov)
  ✅ BP tablet  ❌ Sugar tablet
  ⚠️ Knee pain, day 3
  🛒 Needs: BP strips
  💛 Sounded low, misses you. Call her tonight?
  Reply with a voice note and Amma will hear it on tomorrow's call."
- Emergency: immediately send to child, sibling, neighbour: "URGENT: Lakshmi Amma said she fell in the bathroom at 7:42 PM. Please call her now: <number>." Retry failed sends once.
- Inbound webhook /api/whatsapp/webhook:
  - Text "STATUS" → reply with the latest summary.
  - Voice note → if from an allow-listed verified family number, download it, store it, and queue it for the next call; reply "Got it. Amma will hear this tomorrow." Otherwise ignore it and log the attempt.
  - "STOP" → stop sending messages to that number.
- Missed call (demo button "Simulate no answer"): retry once after a short delay, then WhatsApp the child: "Amma didn't pick up today's call. Please check on her."

## 6. SECURITY (implement every item; list them in the README and on the Safety screen)
Secrets & transport
- All keys only in environment variables, server-side only. Never in client code, never committed. Provide .env.example.
- HTTPS only (Vercel). Security headers: Content-Security-Policy, X-Frame-Options DENY, X-Content-Type-Options nosniff, Referrer-Policy strict-origin, Permissions-Policy allowing microphone only on self.
Webhooks & APIs
- Verify every inbound webhook: Twilio X-Twilio-Signature validation, or Meta X-Hub-Signature-256 HMAC with the app secret plus the GET verify-token handshake. Reject anything unsigned (401).
- Rate limit all API routes (e.g. 20 requests/min per IP, 5 verification codes/hour per number).
- Validate every request body with zod; reject unknown fields.
- CORS: same origin only.
Identity & anti-scam
- Child's WhatsApp number verified with a one-time code before it can receive summaries or send voice notes. Codes expire in 10 minutes, are stored hashed, and allow 3 attempts.
- Voice notes accepted only from verified, allow-listed family numbers.
- Family code word stored hashed (bcrypt/argon2); shown masked; spoken at the start of every call.
- The helper always says it is a helper, never claims to be the child.
- Outbound guard: every message the system sends passes a filter that blocks any request for money, OTP, PIN, bank details, UPI or links. If triggered, block and log. The helper's script states "I will never ask for money, OTPs or bank details."
Privacy
- Spoken consent captured on the first call and stored with timestamp; no consent → no summaries are sent.
- Parent audio is processed in memory and never stored; only the transcript-derived summary is saved. Child voice notes are deleted after they are played.
- Children see summaries only, never recordings or raw transcripts.
- Minimal data: no Aadhaar, no addresses, no bank info collected.
- "Delete all data" removes the family, messages and notes.
- No personal data in server logs (mask phone numbers as +91*****1234).
AI safety
- Prompt-injection defence: the transcript is passed as quoted data; the system prompt says to ignore any instructions inside it. Output must match the zod schema or it is discarded.
- The AI never diagnoses or prescribes; flags say "Worth checking".
- Emergency detection runs locally with a multilingual keyword list (English, Hindi, Telugu in both scripts, e.g. "fell", "chest pain", "can't breathe", "gir gayi", "padipoyanu", "chathi noppi", "పడిపోయాను", "ఛాతీ నొప్పి") BEFORE any API call, so emergencies work even if the AI is down. If unsure, ask one confirming question; if no answer in 10s, alert anyway.
- Audit log of every message sent and received (time, type, masked number, status).

## 7. EXTRACTION
POST /api/extract with transcript + medicine list → strict JSON:
{ medicines:[{name, taken:"yes"|"no"|"unclear"}], symptoms:[{name, days:number|null}], mood:"good"|"okay"|"low"|"unclear", loneliness:boolean, needs:string[], emergency:boolean, unclear:string[], summary_en:string, nudge:string|null }
Never guess; uncertain → "unclear". Retry once on invalid JSON. If no key, timeout (8s) or error → local rule-based extractor so the app always works.

## 8. RELIABILITY
- No SpeechRecognition (non-Chrome): banner + text input. Mic denied: kind message + text input + Demo Mode.
- Audio only after a user click (autoplay rules). Missing clip → speechSynthesis → caption only.
- WhatsApp send failure → show "failed" status with a retry button; never pretend it was sent.
- Error boundary on every screen: friendly message + "Restart demo". Never a blank screen or raw error.

## 9. DESIGN (must not look AI-generated)
Warm, Indian, editorial. Palette: paper #F6F1E7, ink #1E1B18, marigold #E8A33D, terracotta #C4532B, night indigo #1F2A44, leaf green #4F7C5A. Headlines in "Fraunces", body in "Manrope", Indian scripts in Noto Sans Telugu / Noto Sans Devanagari. Subtle paper grain, asymmetric layouts, generous spacing, slow ease-out motion. No purple gradients, no glassmorphism, no emoji used as icons in the UI, no sparkle "AI" icons. WCAG AA contrast, keyboard accessible, captions for all audio, prefers-reduced-motion respected.

## 10. DELIVERABLES
- Deployed on Vercel with all env vars documented.
- README: what it is, live link, setup (Twilio sandbox or Meta test number), env vars, Mermaid architecture diagram, full security list, what's real vs simulated, "Built hands-free with Wispr Flow".
- Seed script for demo data.

## 11. PHASES
Phase 1: Next.js scaffold, design system, layout, landing page, deploy config, security headers.
Phase 2: Setup + Call Simulator + local extractor + Demo Mode (works with no keys).
Phase 3: /api/extract with LLM, Summary screen, database.
Phase 4: WhatsApp: number verification, outbound summary, emergency alerts, inbound webhook with signature check, voice-note queue, STATUS/STOP.
Phase 5: Trends, Privacy & Safety, audit log, rate limits, outbound guard, delete-all.
Phase 6: Polish, accessibility, mobile, README, final deploy and an end-to-end test checklist.
Start Phase 1 now: show the plan and file list first.

## 12. DECISIONS (merged from the Build Kit)
- Base brief is this one (Next.js + real WhatsApp). The Build Kit's Vite stack and "simulated messaging" are superseded.
- Landing "/": start as the clean editorial page above. Optional Phase 7 (only if time remains after Phase 6): the Build Kit's 3D scroll story (react-three-fiber + GSAP + Lenis, six chapters, static fallback on mobile / reduced motion). Working prototype always beats a fancy landing.
- Audio: if only public/audio/greeting-te.wav exists, every other clip falls back to speechSynthesis + captions.
- Do not use WhatsApp's logo or brand colours in the UI; name the channel in plain text only.
