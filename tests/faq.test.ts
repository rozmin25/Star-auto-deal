import test from "node:test";
import assert from "node:assert/strict";

process.env.NEXT_PUBLIC_SITE_URL = "https://www.stardeal.example";
import { faqInputFromFormData, faqSchema } from "@/lib/validation/faq";
// eslint-disable-next-line @typescript-eslint/no-require-imports
const { faqJsonLd, serializeJsonLd } = require("@/lib/seo") as typeof import("@/lib/seo");

const ok = { question: "Do you offer test drives?", answer: "Please contact us to arrange a visit.", published: true };

test("faq: valid input passes and is trimmed", () => {
  const r = faqSchema.parse({ ...ok, question: "  Do you offer test drives?  " });
  assert.equal(r.question, "Do you offer test drives?");
});
test("faq: rejects too short / too long / missing fields", () => {
  for (const patch of [{ question: "Why?" }, { question: "x".repeat(201) }, { answer: "ok" }, { answer: "x".repeat(3001) }, { question: "   " }, { published: "yes" }])
    assert.equal(faqSchema.safeParse({ ...ok, ...patch }).success, false, JSON.stringify(patch).slice(0, 40));
});
test("faq: form reader strips control characters, reads the checkbox, ignores unknown fields", () => {
  const fd = new FormData(); fd.set("question", "Ques\u0000tion here?"); fd.set("answer", "Line one\nLine two"); fd.set("published", "on"); fd.set("id", "evil"); fd.set("sortOrder", "-5");
  const r = faqInputFromFormData(fd) as Record<string, unknown>;
  assert.equal(r.question, "Question here?"); assert.equal(r.answer, "Line one\nLine two"); assert.equal(r.published, true);
  assert.equal("id" in r, false); assert.equal("sortOrder" in r, false);
  assert.equal((faqInputFromFormData(new FormData()) as { published: boolean }).published, false);
});
test("faq JSON-LD: FAQPage structure and safe serialisation", () => {
  const j = faqJsonLd([{ question: "Q one?", answer: "A one." }, { question: "Q </script> two?", answer: "A <b>two</b>" }]) as any;
  assert.equal(j["@type"], "FAQPage"); assert.equal(j.mainEntity.length, 2); assert.equal(j.mainEntity[0]["@type"], "Question");
  assert.equal(j.mainEntity[0].acceptedAnswer.text, "A one.");
  const s = serializeJsonLd(j); assert.ok(!s.includes("<") && JSON.parse(s).mainEntity[1].name === "Q </script> two?");
});
