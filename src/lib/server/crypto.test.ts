import { test } from "node:test";
import assert from "node:assert/strict";
import { checkSecret, hashSecret, metaValid, twilioValid } from "./crypto.ts";
import { blockedReason } from "../outbound.ts";
import { mask, normalize } from "../phone.ts";
import { emergencyMessage, missedMessage, verificationMessage, summaryMessage } from "../message.ts";
import { emergencyKind } from "../keywords.ts";

test("webhook signatures match values computed independently with openssl", () => {
  const params = new URLSearchParams({ From: "whatsapp:+919876543210", Body: "STATUS", NumMedia: "0" });
  const url = "https://example.com/api/whatsapp/webhook";
  assert.ok(twilioValid("secret123", url, params, "Lf6ZuQt9t25Je3tZd9vOj/HK+W4="));
  assert.ok(!twilioValid("secret123", url, params, null), "unsigned is rejected");
  assert.ok(!twilioValid("wrong", url, params, "Lf6ZuQt9t25Je3tZd9vOj/HK+W4="));
  params.set("Body", "STOP");
  assert.ok(!twilioValid("secret123", url, params, "Lf6ZuQt9t25Je3tZd9vOj/HK+W4="), "tampered body is rejected");
  assert.ok(metaValid("appsecret", '{"entry":[]}', "sha256=516e371c4b5b8fa353481608247afeb6337226a016782642203afa11d248b191"));
  assert.ok(!metaValid("appsecret", '{"entry":[1]}', "sha256=516e371c4b5b8fa353481608247afeb6337226a016782642203afa11d248b191"));
});

test("secrets are hashed with a salt and checked", () => {
  const h = hashSecret("123456");
  assert.notEqual(h, hashSecret("123456"));
  assert.ok(!h.includes("123456"));
  assert.ok(checkSecret("123456", h));
  assert.ok(!checkSecret("123457", h));
  assert.ok(checkSecret("mallepuvvu", hashSecret("Mallepuvvu")), "code word is case-insensitive");
});

test("outbound guard blocks scam-shaped messages and passes ours", () => {
  for (const bad of ["Please share the OTP", "Send money to this UPI id", "Pay Rs 500 now", "Transfer ₹2000", "Update your bank account number", "Click https://bit.ly/x", "visit amma-help.in"])
    assert.ok(blockedReason(bad), bad);
  const x = { medicines: [{ name: "BP", taken: "yes" as const }], symptoms: [{ name: "Knee pain", days: 3 }], meals: "yes" as const, mood: "low" as const, loneliness: true, needs: ["BP strips"], emergency: false, unclear: [], summary_en: "", nudge: "Call her" };
  for (const ok of [summaryMessage(x, "Amma", new Date()), emergencyMessage("fell", "Lakshmi Amma", "Amma", new Date(), "+91 90000 00001"), missedMessage("Amma")])
    assert.equal(blockedReason(ok), null, ok);
});

test("alerts describe the emergency without quoting the transcript", () => {
  assert.equal(emergencyKind("nenu bathroom lo padipoyanu"), "fell");
  assert.equal(emergencyKind("ఛాతీ నొప్పి"), "chest");
  assert.equal(emergencyKind("saans nahi aa rahi"), "breath");
  const msg = emergencyMessage("fell", "Lakshmi Amma", "Amma", new Date("2026-11-29T14:12:00Z"), "+91 90000 00001");
  assert.equal(msg, "URGENT: Lakshmi Amma said she fell on the evening call at 7:42 PM. Please call her now: +91 90000 00001.");
  assert.match(emergencyMessage("chest", "Rao garu", "Nanna", new Date(), "+91 1"), /he has chest pain.*call him/);
  assert.match(verificationMessage("042517"), /042517/);
});

test("numbers are normalised and masked for logs", () => {
  assert.equal(normalize("+91 98765 43210"), "+919876543210");
  assert.equal(mask("+91 98765 43210"), "+91*****3210");
});
