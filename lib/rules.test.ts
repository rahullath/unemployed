import { test } from "node:test";
import assert from "node:assert/strict";
import { exclusion, score, salaryRange, type Job } from "./rules.ts";
import { parseProfile } from "./profile.ts";

const { profile } = parseProfile({
  name: "Test",
  email: "t@example.com",
  home_postcode: "B16 8AA",
  max_distance_miles: 15,
  target_roles: [{ name: "Data analyst", keywords: ["data analyst", "reporting analyst", "data quality officer"] }],
  skills: ["SQL", "Power BI", "Excel"],
  min_salary: 25000,
});
const today = new Date("2026-12-13T08:00:00Z");
const job = (j: Partial<Job>): Job => ({
  id: "x", source: "linkedin", title: "Data Analyst", company: "Acme Ltd", location: "Birmingham", url: "https://x",
  salary_text: "", posted: "2026-12-12", closes: null, description: "", remote: false, distance_miles: 3, ...j,
});

test("a plain matching job is kept and scores well", () => {
  const j = job({ description: "SQL and Power BI daily", salary_text: "£32,000 - £36,000" });
  assert.equal(exclusion(j, profile, today), null);
  assert.ok(score(j, profile, today).score >= 70);
});

test("training providers and pay-to-train wording are blocked", () => {
  assert.match(exclusion(job({ company: "ITOL Recruit" }), profile, today)!, /training provider/);
  assert.match(exclusion(job({ description: "Fully funded training then a guaranteed job" }), profile, today)!, /scam wording/);
  assert.match(exclusion(job({ title: "Trainee Data Analyst", company: "Tech Careers Academy" }), profile, today)!, /training/);
});

test("senior, closed, old, far and low-paid jobs are dropped", () => {
  assert.equal(exclusion(job({ title: "Senior Data Analyst" }), profile, today), "too senior");
  assert.equal(exclusion(job({ closes: "2026-12-01" }), profile, today), "closed");
  assert.equal(exclusion(job({ posted: "2026-10-01" }), profile, today), "posted over 3 weeks ago");
  assert.match(exclusion(job({ distance_miles: 40 }), profile, today)!, /40 miles away/);
  assert.match(exclusion(job({ salary_text: "£11.50 per hour" }), profile, today)!, /pays under/);
});

test("remote jobs ignore distance when remote is fine", () => {
  assert.equal(exclusion(job({ remote: true, distance_miles: 120 }), profile, today), null);
});

test("off-target titles are dropped, near matches kept", () => {
  assert.match(exclusion(job({ title: "Barista" }), profile, today)!, /target roles/);
  assert.equal(exclusion(job({ title: "Data Quality Officer" }), profile, today), null);
});

test("Reed and agencies rank below the same job from the employer", () => {
  const direct = score(job({ source: "nhs" }), profile, today).score;
  const reed = score(job({ source: "reed", company: "Hays Recruitment" }), profile, today).score;
  assert.ok(direct - reed >= 15);
});

test("salary parsing handles yearly, hourly and k", () => {
  assert.deepEqual(salaryRange("£28,392.00 to £31,157.00"), [28392, 31157]);
  assert.deepEqual(salaryRange("£15 per hour"), [29250, 29250]);
  assert.deepEqual(salaryRange("£30k - £35k"), [30000, 35000]);
  assert.deepEqual(salaryRange("Competitive"), [null, null]);
});

test("profile parsing accepts a fenced chatbot answer with loose types", () => {
  const { profile: p, warnings } = parseProfile('Here you go:\n```json\n{"name":"A","target_roles":"Data analyst, Analyst","skills":"SQL, Excel","min_salary":"£24,000"}\n```');
  assert.equal(p.target_roles.length, 2);
  assert.deepEqual(p.skills, ["SQL", "Excel"]);
  assert.equal(p.min_salary, 24000);
  assert.ok(warnings.some((w) => /email/.test(w)));
});

test("apprenticeships are dropped unless the person targets them", () => {
  assert.match(exclusion(job({ title: "Data Analyst Apprentice" }), profile, today)!, /apprenticeship/);
  const { profile: p2 } = parseProfile({ target_roles: [{ name: "Data apprenticeship", keywords: ["data analyst apprentice"] }] });
  assert.equal(exclusion(job({ title: "Data Analyst Apprentice" }), p2, today), null);
});

test("generic words alone don't match a target role", () => {
  const { profile: p } = parseProfile({ home_postcode: "B15 2TT", target_roles: [{ name: "Data officer", keywords: ["data officer", "information officer"] }] });
  assert.match(exclusion(job({ title: "Security Officer" }), p, today)!, /target roles/);
  assert.match(exclusion(job({ title: "Fire Safety Officer" }), p, today)!, /target roles/);
  assert.equal(exclusion(job({ title: "Data Quality Officer" }), p, today), null);
});

test("NHS Band 2-5 'manager' titles are entry level", () => {
  assert.equal(exclusion(job({ title: "Band 4 HCC Data Manager and Administrator" }), profile, today), null);
  assert.equal(exclusion(job({ title: "Band 7 Data Manager" }), profile, today), "too senior");
});
