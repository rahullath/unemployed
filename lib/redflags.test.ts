import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { checkAdvert } from "./redflags.ts";
import { compileChecker } from "../scripts/build-checker.mjs";

const ids = (t: string) => checkAdvert(t).flags.map((f) => f.id);
const PAD = " You will join a friendly team in Leeds, working Monday to Friday, with a salary of £26,000 and 25 days of holiday each year.";

test("a paid course dressed as a job is a stop", () => {
  const r = checkAdvert("Junior Data Analyst. No experience needed! A small training fee applies. Job guaranteed once you complete the course." + PAD);
  assert.equal(r.verdict, "stop");
  assert.deepEqual(r.flags.filter((f) => f.level === "stop").map((f) => f.id), ["pays", "course"]);
  assert.match(r.flags[0].quote, /training fee/);
});

test("an employer warning people about scams isn't flagged for it", () => {
  for (const s of [
    "We will never ask you for a registration fee or your bank details.",
    "Please beware of scams: we do not charge an upfront fee.",
    "There are no training costs, and the course is free of charge.",
    "Do not send your passport or bank details by email.",
  ]) assert.equal(checkAdvert("Administrator. " + s + PAD).verdict, "clear", s);
});

test("a warning in one sentence doesn't excuse another", () => {
  assert.ok(ids("We never charge for interviews. A refundable deposit of £50 secures your place." + PAD).includes("pays"));
});

test("right to work checks after an offer are normal", () => {
  assert.equal(checkAdvert("Successful candidates must provide a passport and proof of address." + PAD).verdict, "clear");
  assert.ok(ids("To apply, email your passport and bank account details to us today." + PAD).includes("details"));
});

test("the disability guaranteed interview scheme is not a course", () => {
  assert.equal(checkAdvert("We run a guaranteed interview scheme for disabled applicants who meet the criteria." + PAD).verdict, "clear");
});

test("money mules, private chats, comment bait and personal emails", () => {
  assert.ok(ids("You will receive payments into your personal bank account and send them on." + PAD).includes("money-through-you"));
  assert.ok(ids("Send your CV on WhatsApp to apply." + PAD).includes("chat"));
  assert.ok(ids("We're hiring! Comment “interested” and I'll send the link").includes("bait"));
  assert.ok(ids("Like and comment to get the job link").includes("bait"));
  assert.ok(ids("Email hr.globaljobs@gmail.com with your CV." + PAD).includes("email"));
});

test("ordinary adverts stay clear", () => {
  for (const s of [
    "Data Officer, Band 4. £26,530 to £29,114 a year. You will check patient records, run weekly reports in Excel and comment on trends for the team. Closing date 20 January.",
    "Retail assistant, £12.60 per hour. Full training given and uniform provided. You will process payments at the till and message customers when orders arrive.",
    "Marketing assistant, £25,000. You'll plan WhatsApp campaigns and our social channels. Experience with Canva helps. Apply on our website by Friday.",
    "Finance Assistant. £24,000. You will process payments, reconcile the bank account and answer supplier questions. Hybrid, two days in the Bristol office.",
  ]) assert.deepEqual(ids(s), [], s);
});

test("short or empty text gets no all-clear", () => {
  assert.equal(checkAdvert("").verdict, "short");
  assert.equal(checkAdvert("Hiring now in Leeds").verdict, "short");
});

test("a clear result never says the job is real", () => {
  const r = checkAdvert("Administrator." + PAD);
  assert.equal(r.verdict, "clear");
  assert.match(r.summary, /not proof/);
});

test("the public checker was rebuilt after the rules changed (npm run checker)", () => {
  assert.equal(readFileSync(new URL("../docs/check/redflags.js", import.meta.url), "utf8"), compileChecker());
});
