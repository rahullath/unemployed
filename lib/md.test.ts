import { test } from "node:test";
import assert from "node:assert/strict";
import { splitAnswer, niceSalary, shortPlace, mdToHtml } from "./md.ts";

test("splits a typical chatbot answer into its three parts", () => {
  const a = splitAnswer(`Sure! Here they are.\n\n## 1. CV\n# Jane Doe\n- did things\n\n---\n\n## 2. COVER LETTER\nDear Hiring Manager,\nHello.\n\n**FORM ANSWERS**\nWhy this role? Because.`);
  assert.match(a.cv, /^# Jane Doe/);
  assert.match(a.letter, /^Dear Hiring Manager/);
  assert.match(a.answers, /Why this role/);
});

test("an answer with no headings is treated as a CV", () => {
  assert.equal(splitAnswer("# Jane\n- x").cv, "# Jane\n- x");
});

test("salary and place tidy-ups", () => {
  assert.equal(niceSalary("£28392.00 to £31157.00"), "£28,392 – £31,157");
  assert.equal(shortPlace("Birmingham, B15 2UL; Reading, RG1 4SJ; Oxford"), "Birmingham, B15 2UL +2 more");
});

test("markdown renderer escapes HTML", () => {
  assert.doesNotMatch(mdToHtml("<script>x</script>"), /<script>/);
});

test("the email renders rows exactly as Postgres returns them (dates as Date objects)", async () => {
  const { renderEmail } = await import("./email.ts");
  const { html, text } = renderEmail([{ id: "nhs:1", title: "Admin <b>", company: "Trust", location: "Birmingham, B15 2TT",
    url: "https://x", salary_text: "£28392.00 to £31157.00", distance_miles: 2, score: 70, reasons: ["4 miles"],
    closes: new Date("2026-12-29T00:00:00Z"), source: "nhs" }], "https://site");
  assert.match(html, /closes 29 Dec/);
  assert.match(html, /£28,392 – £31,157/);
  assert.doesNotMatch(html, /<b>/);
  assert.match(text, /BIRMINGHAM/);
});
