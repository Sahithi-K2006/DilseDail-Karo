# Dil Se Dial Karo

**It doesn't replace your call. It makes sure your call matters.**

A voice-first companion that checks on elderly parents in India every evening, in their own language (Telugu, Hindi, or either mixed with English), and sends their children a short English care summary on WhatsApp. The parent never uses an app. The child replies with a WhatsApp voice note, which is played on the next call. Words like "I fell" alert the whole family at once.

Built for the Scaler × Wispr Flow **India Runs on Voice** challenge by team **Dil Se Dial Karo**.

**Live demo:** add your Vercel URL here after deploying (see [Deploy](#deploy)).

**Built hands-free with Wispr Flow.**

---

## Try it in 30 seconds

Open the app and press **Run the demo**. It needs no microphone and no API keys. Pick the demo language on the Call screen: Telugu, Telugu + English, Hindi or Hindi + English. Telugu demos are Lakshmi Amma; Hindi demos are Kamla Devi (70, Varanasi, son Arjun in Pune).

Every line is spoken, helper and parent alike: the caption appears when its audio starts, and the next line waits for it to end plus 800 ms. **Pause**, **Replay line** and speed (0.75x / 1x / 1.25x) sit under the captions, and the current speaker is highlighted.

1. **A normal evening.** Lakshmi Amma (68, Vijayawada) took her BP tablet, forgot her Sugar tablet, has had knee pain for 3 days, misses her son Ravi and is out of BP strips. You get the summary, the exact WhatsApp message and a nudge to call her.
2. **A fall.** She says "nenu bathroom lo padipoyanu". The call stops and the family is alerted.
3. **Simulate no answer.** Two tries, then Ravi gets a WhatsApp message.

## What's real and what's simulated

| Real | Simulated |
|---|---|
| Voice conversation in the browser (Web Speech API + recorded Telugu clips, captions always on) | The phone call itself: a browser "call simulator". In production this is a normal phone call via a telephony API (Exotel / Twilio Voice). |
| AI summary (Gemini or Groq), with an on-device fallback | The 7 days of history on Trends are labelled sample data until real calls replace them |
| WhatsApp summary to the child's verified number, with delivery status from the provider | |
| WhatsApp emergency alerts to child, sibling and neighbour | |
| Child's WhatsApp voice note received by webhook and played on the next call | |

## Screens

| Screen | What it shows |
|---|---|
| `/` | The story, how it works, safety, what's real |
| `/app/setup` | Parent, medicines, call time, family numbers (each verified with a WhatsApp code), code word, child's intro voice note |
| `/app/call` | The parent's phone: captions in Telugu/Hindi script + romanised + English, mic, timer, typed answers, demos |
| `/app/summary` | Care card, nudge with two talking points, the exact WhatsApp message and its live status, voice reply |
| `/app/emergency` | Alert timeline with each real send status and retry |
| `/app/trends` | 7 days of tablets, mood, symptoms, meals; "Worth checking" flags, never diagnoses |
| `/app/safety` | Consent record, masked code word, sender number, locked "summaries only", audit log, security list, delete all data |

## Architecture

```mermaid
flowchart LR
  subgraph Browser["Browser (parent's phone simulator + child's screens)"]
    Call["Call simulator<br/>Web Speech API, audio clips, captions"]
    Local["On-device emergency check<br/>+ rule-based extractor"]
    UI["Setup · Summary · Emergency · Trends · Safety"]
  end

  subgraph Server["Next.js route handlers (Vercel)"]
    Guard["Guard: same-origin, rate limit, zod strict"]
    Extract["/api/extract"]
    Calls["/api/calls · /api/emergency · /api/missed"]
    Verify["/api/verify/*"]
    Hook["/api/whatsapp/webhook<br/>signature checked"]
    Out["send(): verified? not STOP? outbound guard"]
    KV[("Postgres via Prisma<br/>or server memory")]
  end

  LLM["Gemini / Groq"]
  WA["WhatsApp<br/>Twilio or Meta Cloud API"]
  Phone["Child & family phones"]

  Call --> Local --> Extract
  Extract --> LLM
  Call --> Calls
  UI --> Verify
  Calls --> Out
  Verify --> Out
  Out --> WA --> Phone
  Phone -- "STATUS, STOP, voice note" --> WA -- webhook --> Hook
  Hook --> Out
  Guard -.-> Extract & Calls & Verify
  Calls & Verify & Hook --> KV
```

The emergency check runs in the browser **before** any API call, so an alert never depends on the AI being up.

## Run it locally

Needs Node 22 or newer.

```bash
npm install
```

```bash
cp .env.example .env.local
```

```bash
npm run dev
```

Open http://localhost:3000. Everything works with an empty `.env.local`: demos, the call simulator and the on-device extractor. A "Demo storage" badge means no database is connected.

Checks:

```bash
npm test
```

```bash
npm run lint && npm run build
```

Voice input works best in Chrome or Edge. Other browsers get a banner and a text box.

## Environment variables

All of them are server-side only and optional. Never commit `.env.local`.

| Variable | What it does |
|---|---|
| `LLM_PROVIDER` | `gemini` (default) or `groq` |
| `LLM_API_KEY` | Free-tier key. Without it the on-device extractor is used, and the UI says so |
| `LLM_MODEL` | Optional model override (defaults: `gemini-2.5-flash`, `llama-3.3-70b-versatile`) |
| `WHATSAPP_PROVIDER` | `twilio` (default) or `meta` |
| `TWILIO_ACCOUNT_SID`, `TWILIO_AUTH_TOKEN` | From the Twilio console |
| `TWILIO_WHATSAPP_FROM` | The sandbox sender, e.g. `whatsapp:+14155238886` |
| `META_ACCESS_TOKEN`, `META_PHONE_NUMBER_ID` | From the Meta app's WhatsApp page |
| `META_APP_SECRET` | Used to check `X-Hub-Signature-256` on the webhook |
| `META_VERIFY_TOKEN` | Any random string; the same value goes in Meta's webhook settings |
| `DATABASE_URL` | Postgres (Vercel Postgres, Neon or Supabase). Without it data lives in server memory |
| `APP_BASE_URL` | Your public `https://` URL. Used to check Twilio signatures and for delivery receipts |

## WhatsApp setup

### Option 1: Twilio sandbox (easiest)

1. Sign up at twilio.com. Open **Console → Messaging → Try it out → Send a WhatsApp message**.
2. From each family phone, send the join code shown (e.g. `join something-word`) to the sandbox number.
3. Put `TWILIO_ACCOUNT_SID`, `TWILIO_AUTH_TOKEN` and `TWILIO_WHATSAPP_FROM` in `.env.local` (and later in Vercel).
4. After deploying, set the sandbox's **When a message comes in** URL to `https://YOUR-APP.vercel.app/api/whatsapp/webhook` (method POST).
5. In **Family Setup**, press **Verify my WhatsApp** and type the code you receive. Do the same for each emergency contact.

The sandbox only allows free-form messages within 24 hours of the phone last messaging it. Send `STATUS` to it shortly before a demo.

### Option 2: Meta WhatsApp Cloud API

1. developers.facebook.com → Create app → Business → add WhatsApp. Add your phone as a test recipient.
2. Set `WHATSAPP_PROVIDER=meta`, `META_ACCESS_TOKEN`, `META_PHONE_NUMBER_ID`, `META_APP_SECRET` and `META_VERIFY_TOKEN`.
3. Webhook URL: `https://YOUR-APP.vercel.app/api/whatsapp/webhook`, with your verify token. Subscribe to `messages`.

### What the family can send

| Message | Result |
|---|---|
| `STATUS` | The latest summary |
| A voice note | Saved, played after the greeting on the next call, then deleted. Reply: "Got it. Amma will hear this on tomorrow's call." |
| `STOP` / `START` | Stop / resume messages to that number |
| Anything from an unverified number | Ignored and logged |

## Deploy

1. Push this repo to GitHub.
2. vercel.com → **Add New → Project** → import the repo. Framework: Next.js. Deploy.
3. **Storage → Create → Postgres** (or paste a Neon/Supabase `DATABASE_URL`). A database is needed on Vercel: without one each server instance has its own memory, so WhatsApp replies can land where your data isn't.
4. Add the environment variables above, including `APP_BASE_URL=https://YOUR-APP.vercel.app`. Redeploy.
5. Create the table once, from your machine with the production `DATABASE_URL`:

   ```bash
   npx prisma db push
   ```

   ```bash
   npm run seed
   ```

6. Paste the webhook URL into Twilio or Meta (above).

## Security

Every item below is implemented, and also listed on the Privacy & Safety screen.

**Secrets & transport**
- All keys live in server environment variables only. Nothing secret is sent to the browser; `.env.local` is git-ignored; `.env.example` documents every variable.
- HTTPS on Vercel, plus Content-Security-Policy, `X-Frame-Options: DENY`, `X-Content-Type-Options: nosniff`, `Referrer-Policy: strict-origin`, HSTS, and `Permissions-Policy` allowing the microphone on this site only.

**Webhooks & APIs**
- Every inbound webhook is verified: Twilio `X-Twilio-Signature` (HMAC-SHA1) or Meta `X-Hub-Signature-256` (HMAC-SHA256 with the app secret), plus Meta's GET verify-token handshake. Unsigned or wrongly signed requests get 401.
- Rate limits on every route (20 requests/min per IP by default), at most 5 verification codes an hour per number, and limits on alert bursts.
- Every request body is validated with zod strict schemas; unknown fields are rejected. Bodies are capped at 64 KB.
- Same-origin only: cross-site requests get 403.

**Identity & anti-scam**
- Every family WhatsApp number is verified with a 6-digit WhatsApp code before it can receive anything or send voice notes. Codes are hashed with scrypt, expire in 10 minutes and allow 3 attempts.
- Voice notes are accepted only from verified family numbers; media is fetched only from the provider's own host.
- The family code word is stored hashed (scrypt), shown masked, and spoken at the start of every call.
- The helper always says it is a helper and never claims to be the child.
- Outbound guard: every message the system sends is checked for money, OTP, PIN, bank, UPI, amounts or links. Matches are blocked and logged. The helper's script says "I will never ask for money, OTPs or bank details."

**Privacy**
- Spoken consent on the first call, stored with time and words. No consent, no summaries.
- Parent audio is never recorded, stored or uploaded by this app. Speech-to-text is done by the browser's Web Speech API (Chrome uses Google's speech service for this). The server stores only the summary, never the transcript.
- Children see summaries only, never recordings or transcripts. Voice notes are deleted once played (and expire after 7 days).
- No Aadhaar, address or bank details are collected.
- **Delete all data** removes the family, consent, calls, numbers, messages and voice notes from the server and the browser.
- Server logs mask phone numbers (`+91*****1234`) and never contain message text.

**AI safety**
- Prompt-injection defence: the transcript is passed as quoted data and the system prompt says to ignore instructions inside it. Output must match the zod schema or it is discarded (one stricter retry, then the on-device extractor).
- The AI never diagnoses or prescribes; flags say "Worth checking".
- Emergency detection runs on the device with a multilingual keyword list (English, Hindi, Telugu in both scripts) before any API call. The AI can never cancel it. Unsure words get one confirming question; no answer in 10 seconds raises the alert anyway.
- Audit log of every message sent and received: time, type, masked number, status.

## Demo checklist (before judging)

Run through this on the deployed link, in Chrome, the day of the demo.

- [ ] `npm test`, `npm run lint` and `npm run build` pass
- [ ] Landing page loads; **Run the demo** starts the normal-evening demo with no mic
- [ ] Normal demo ends with the care card, nudge and the WhatsApp message preview
- [ ] Run both demos in **Hindi** too (Kamla Devi): every line is heard, captions appear with the audio
- [ ] Pause, Replay line and 1.25x work during a demo
- [ ] Settings: the robot and 3D scenes switch off and stay off after a reload
- [ ] With Twilio keys and a verified number: the summary **arrives on your phone** and the status turns to Delivered
- [ ] **Demo: a fall** shows the emergency panel; alerts arrive on every verified phone; the Emergency screen timeline updates
- [ ] **Simulate no answer** sends the missed-call message
- [ ] Send `STATUS` from your phone and get the latest summary back
- [ ] Send a voice note, get "Got it…", then start a real call: it plays after the greeting
- [ ] Send `STOP` (messages stop), then `START`
- [ ] A real call in Chrome with the mic: answer in Telugu; consent is recorded on Privacy & Safety
- [ ] Remove `LLM_API_KEY`: the summary still appears, labelled "On-device extractor (no AI key set)"
- [ ] In Firefox or Safari: the "Voice works best in Chrome" banner and text input work
- [ ] On a phone: bottom tabs work and the demo buttons are above the call
- [ ] Privacy & Safety shows the audit log with masked numbers
- [ ] Send `STATUS` to the sandbox within 24 hours before recording, so the window is open

**Things that can fail in front of judges, and the fallback:** the WhatsApp sandbox's 24-hour window (send `STATUS` first), a missing Telugu voice in the browser (captions still show; add the clips), and the free LLM tier rate-limiting (the on-device extractor takes over and says so).

## Voices and languages

**One consistent voice per character**, generated with the free [edge-tts](https://pypi.org/project/edge-tts/) package:

| Character | Telugu modes | Hindi modes |
|---|---|---|
| Kavya, the helper | `te-IN-ShrutiNeural`, rate −10% | `hi-IN-SwaraNeural`, rate −10% |
| The parent (demo only) | same voice, rate −15%, pitch −25 Hz | same voice, rate −15%, pitch −25 Hz |

(edge-tts takes pitch in Hz only; −25 Hz is about −12% for these voices.)

Files live at `public/audio/{mode}/{lineId}.mp3` (104 lines across `te`, `te-en`, `hi`, `hi-en`). To regenerate after changing any line:

```bash
pip install edge-tts
```

```bash
npm run audio
```

That exports every line to `public/audio/lines.json`, then generates only the lines whose text changed and records the exact text of each file in `public/audio/generated.json`. The app plays an mp3 only if its recorded text matches what it is about to say, so a stale clip is never played. Playback order: generated mp3 → the browser's te-IN / hi-IN voice (never an English voice) → caption only.

**Pronunciation.** Every line has a `display` text (what you read, with a romanised line under it) and a `speak` text (what the voice reads). Speak text is always fully Telugu or Devanagari script: `src/lib/pronunciation.ts` converts English words through a dictionary (BP → బీపీ / बीपी, sugar → షుగర్ / शुगर, WhatsApp → వాట్సాప్ / व्हाट्सऐप, names like Ravi and Mallepuvvu), turns numbers into words, and transliterates anything unknown (a custom medicine or name). In mixed modes the English words stay visible in the display text.

**Four modes** in Family Setup: Telugu, Telugu + English mix, Hindi, Hindi + English mix. Speech recognition uses te-IN or hi-IN and accepts English words; extraction and emergency keywords cover Telugu (both scripts), Hindi (Devanagari and romanised) and English.

## Settings, 3D and the robot

The gear button (bottom right, every page) opens **Settings** with two switches, saved in the browser:

- **Robot buddy**: a small 3D robot that follows your cursor, leans as it moves, looks at the pointer, blinks and waves when you stop. Off on touch screens.
- **3D scenes**: the floating keypad phone (click it to ring), paper notes, marigolds and heart in the hero, the shield-and-lock in the Safety section, and tilting cards.

Both default to off for anyone whose system asks for reduced motion. three.js loads only when a scene is on, canvases mount when they first scroll into view, and they pause when off screen.

## Limitations

- One family per deployment and no sign-in: anyone with the link can edit the family or delete data. Real families need accounts.
- Rate limits are kept in memory per server instance.
- The call is simulated in the browser; production needs a telephony integration.
- Sandbox/test WhatsApp numbers can only message phones that joined or were added as test recipients.

## Tech

Next.js (App Router), TypeScript strict, Tailwind CSS, zod, Prisma + Postgres (optional), Recharts, three.js + react-three-fiber + drei, lucide-react, Web Speech API, MediaRecorder, edge-tts (build-time voice generation). Fonts: Fraunces, Manrope, Noto Sans Telugu, Noto Sans Devanagari.
