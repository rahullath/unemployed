import { test } from "node:test";
import assert from "node:assert/strict";
import { parseEnvelope, matchJob } from "./envelope.ts";
import { buildBrief, stats } from "./brief.ts";
import { parseProfile, mergeAdditions } from "./profile.ts";

const answer = `Done. Interviews first: none yet.

**=== UPDATES ===**
\`\`\`json
{
  "applications": [
    {"id": "nhs:A1", "company": "UHB", "title": "Admin", "status": "Rejected", "date": "2026-12-12"},
    {"company": "Acme Ltd", "title": "Junior Data Analyst", "status": "interview", "note": "Thu 10am, Teams"},
    {"company": "X", "title": "Y", "status": "maybe"}
  ],
  "profile_changes": {"max_distance_miles": 20, "email": "hacker@example.com"},
  "add_stories": [{"title": "Food bank rota", "what": "Ran the Saturday rota for 12 volunteers", "skills": ["Excel"]}],
  "add_familiar_with": ["Tableau", "Jira"],
  "gmail_checked_until": "2026-12-13",
  "review_done": true,
}
\`\`\`
=== JOB nhs:B2 ===
## CV
# Jane Doe
- did things
## COVER LETTER
Dear Hiring Manager,
## FORM ANSWERS
Why? Because.
=== JOB [linkedin:9] ===
## CV
# Jane Doe 2

Copy everything from === UPDATES === down...`;

test("parses a messy chatbot answer: fences, bold markers, trailing commas, odd case", () => {
  const e = parseEnvelope(answer);
  assert.equal(e.applications.length, 2, "the invalid status is dropped");
  assert.equal(e.applications[0].status, "rejected");
  assert.deepEqual(e.profile_changes, { max_distance_miles: 20 });
  assert.ok(e.problems.some((p) => /email/.test(p)), "changes outside the allowed list are refused");
  assert.equal(e.add_stories[0].title, "Food bank rota");
  assert.deepEqual(e.add_familiar_with, ["Tableau", "Jira"]);
  assert.equal(e.gmail_checked_until, "2026-12-13");
  assert.equal(e.review_done, true);
  assert.deepEqual(e.jobs.map((j) => j.id), ["nhs:B2", "linkedin:9"]);
  assert.match(e.jobs[0].cv, /^# Jane Doe/);
  assert.match(e.jobs[0].letter, /^Dear Hiring Manager/);
  assert.match(e.jobs[0].answers, /Because/);
  assert.doesNotMatch(e.jobs[1].cv, /Copy everything/, "the closing instruction isn't part of the CV");
});

test("plain text with no markers explains what went wrong", () => {
  assert.match(parseEnvelope("hello").problems[0], /OUTPUT FORMAT/);
});

test("matches replies to tracked jobs by company and title when no id is given", () => {
  const jobs = [
    { id: "a", company: "University Hospitals Birmingham NHS Foundation Trust", title: "Band 4 Data Manager" },
    { id: "b", company: "Acme Limited", title: "Junior Data Analyst" },
  ];
  assert.equal(matchJob({ company: "Acme", title: "Junior Data Analyst role", status: "interview" }, jobs)?.id, "b");
  assert.equal(matchJob({ company: "University Hospitals Birmingham", title: "Data Manager", status: "rejected" }, jobs)?.id, "a");
  assert.equal(matchJob({ company: "Nobody", title: "Data Manager", status: "rejected" }, jobs), null);
});

test("stories and tools merge without duplicates", () => {
  const { profile } = parseProfile({ skills: ["Excel"], stories: [{ title: "A", what: "x" }] });
  const p = mergeAdditions(profile, [{ title: "A", when: "", what: "dup", result: "", skills: [] }, { title: "B", when: "", what: "y", result: "", skills: [] }], ["excel", "Tableau"]);
  assert.deepEqual(p.stories.map((s) => s.title), ["A", "B"]);
  assert.deepEqual(p.familiar_with, ["Tableau"]);
});

test("the brief carries the playbook, ids, state and stats", () => {
  const { profile } = parseProfile({ name: "Jane", target_roles: ["Data analyst"] });
  const job = { id: "nhs:B2", title: "Data Analyst", company: "Trust", location: "Birmingham, B1 1AA", url: "https://x",
    salary_text: "£28392.00 to £31157.00", source: "nhs", closes: new Date("2026-12-20"), reasons: ["matches Data analyst"],
    score: 80, description: "Do data.", status: "new" };
  const tracker = [{ ...job, id: "nhs:A1", status: "interview", applied_on: new Date("2026-12-01"), role: "Data analyst" },
                   { ...job, id: "nhs:A2", status: "applied", applied_on: new Date("2026-11-01"), role: "Data analyst" }];
  const b = buildBrief({ profile, today: [job], more: [], tracker, now: new Date("2026-12-13"),
    state: { gmailCheckedUntil: null, lastReview: null, appliedSinceReview: 11, lastRunNote: "ok" } });
  assert.match(b, /No chit-chat/);
  assert.match(b, /1\. \[nhs:B2\] Data Analyst/);
  assert.match(b, /£28,392 – £31,157/);
  assert.match(b, /Applications since last review: 11/);
  assert.match(b, /Gmail checked until: never/);
  assert.match(stats(tracker, new Date("2026-12-13")), /2 sent, 1 interview\/offer, 0 rejected, 1 silent/);
});
