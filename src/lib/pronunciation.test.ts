import { test } from "node:test";
import assert from "node:assert/strict";
import { numberWords, toSpeak, transliterate } from "./pronunciation.ts";

const latin = /[A-Za-z]/;

test("dictionary words become native script", () => {
  assert.equal(toSpeak("మీ BP tablet వేసుకున్నారా?", "te"), "మీ బీపీ టాబ్లెట్ వేసుకున్నారా?");
  assert.equal(toSpeak("क्या आपने sugar की tablet ली?", "hi"), "क्या आपने शुगर की टैबलेट ली?");
  assert.equal(toSpeak("Ravi, Mallepuvvu, WhatsApp, OTP, doctor, bill", "te"), "రవి, మల్లెపువ్వు, వాట్సాప్, ఓటీపీ, డాక్టర్, బిల్లు");
  assert.equal(toSpeak("Arjun, Gulmohar, WhatsApp, OTP", "hi"), "अर्जुन, गुलमोहर, व्हाट्सऐप, ओटीपी");
});

test("numbers as words", () => {
  assert.equal(numberWords(3, "te"), "మూడు");
  assert.equal(numberWords(21, "te"), "ఇరవై ఒకటి");
  assert.equal(numberWords(42, "hi"), "बयालीस");
  assert.equal(numberWords(100, "hi"), "सौ");
  assert.equal(toSpeak("day 3", "hi"), "डे तीन");
});

test("unknown names are transliterated, never left in Latin", () => {
  assert.equal(transliterate("Suresh", "te"), "సురేష్");
  assert.equal(transliterate("Ramesh", "te"), "రమేష్");
  for (const s of ["te", "hi"] as const) for (const w of ["Metformin", "Anitha", "Krishna", "Thyronorm 50mg"]) assert.doesNotMatch(toSpeak(w, s), latin, `${w} ${s}`);
  assert.equal(transliterate("Krishna", "te"), "క్రిష్న");
});
