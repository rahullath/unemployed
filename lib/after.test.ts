import { test } from "node:test";
import assert from "node:assert/strict";
import { daysQuiet, noReply, followUp, tally } from "./followup.ts";
import { likelyQuestions, interviewPack } from "./interview.ts";
import { payload, screen } from "./support.ts";
import { parseProfile } from "./profile.ts";

const today = new Date("2027-01-31T09:00:00Z");
test("no reply after three weeks, counted from the closing date when that's later", () => {
  assert.equal(noReply({ status: "applied", applied_on: "2027-01-10" }, today), true);
  assert.equal(noReply({ status: "applied", applied_on: "2027-01-11" }, today), false);
  assert.equal(daysQuiet({ status: "applied", applied_on: "2027-01-01", closes: "2027-01-25" }, today), 6);
  assert.equal(daysQuiet({ status: "applied", applied_on: "2027-01-01", closes: "2027-02-25" }, today), 0);
});
test("an answer, or a missing date, is never silence", () => {
  for (const status of ["interview", "rejected", "offer", "new"]) assert.equal(noReply({ status, applied_on: "2026-10-01" }, today), false);
  assert.equal(noReply({ status: "applied", applied_on: null }, today), false);
});
test("the follow-up uses only what's known", () => {
  const m = followUp("Sam Taylor", { title: "Data Officer", company: "Harbour Trust", applied_on: "2027-01-05" });
  assert.match(m.body, /Data Officer role at Harbour Trust on 5 January/);
  assert.match(followUp("", { title: "X", company: "" }).body, /your organisation and wanted[\s\S]*\[your name\]/);
});
test("the card counts a week or everything, and adds up", () => {
  const jobs = [
    { status: "applied", applied_on: "2027-01-30" }, { status: "interview", applied_on: "2027-01-29" },
    { status: "rejected", applied_on: "2026-12-01" }, { status: "applied", applied_on: null }, { status: "saved", applied_on: null },
  ];
  assert.deepEqual(tally(jobs, 7, today), { sent: 2, waiting: 1, no: 0, interviews: 1 });
  const all = tally(jobs, null, today);
  assert.deepEqual(all, { sent: 4, waiting: 2, no: 1, interviews: 1 });
  assert.equal(all.waiting + all.no + all.interviews, all.sent);
});

const { profile } = parseProfile({ name: "Sam", target_roles: ["Data analyst"], skills: ["Excel", "SQL", "R"], stories: [
  { title: "Café supervisor", what: "Ran the till, trained 4 new staff", result: "Cut waste", skills: ["Excel"] },
  { title: "Dissertation", what: "Cleaned and analysed 50,000 records", result: "First", skills: ["SQL"] },
] });
const job = { title: "Data Officer", company: "Harbour Trust", location: "Leeds", description: "Use Excel and SQL to write reports for our team. Attention to detail matters. You will speak to patients." };
test("questions come from the advert and use the person's own stories", () => {
  const qs = likelyQuestions(profile, job);
  assert.equal(qs.find((q) => /uses Excel/.test(q.q))?.story?.title, "Café supervisor");
  assert.equal(qs.find((q) => /uses SQL/.test(q.q))?.story?.title, "Dissertation");
  assert.ok(!qs.some((q) => /uses R\b/.test(q.q)), "a one-letter skill isn't matched inside words");
  assert.ok(qs.some((q) => /upset or hard to please/.test(q.q)));
  assert.ok(qs.length <= 10);
});
test("no stories or advert still gives a usable set", () => {
  const { profile: empty } = parseProfile({});
  const qs = likelyQuestions(empty, { title: "Cleaner", company: "", location: "", description: "" });
  assert.ok(qs.length >= 5 && qs.every((q) => q.story === null));
  assert.match(interviewPack(empty, { title: "Cleaner", company: "", location: "", description: "" }), /isn't saved/);
});
test("support messages carry what was typed and the screen, never a job id", () => {
  assert.equal(screen("/job/alert%3Aacme%7Cclerk"), "/unemployed/job");
  assert.equal(screen("/"), "/unemployed/today");
  const p = payload("fake", "  Course advert ", "", "/jobs");
  assert.deepEqual(p, { kind: "problem", message: "[A bad job got through] Course advert", contact: "", page: "/unemployed/jobs" });
});
