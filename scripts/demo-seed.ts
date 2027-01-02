// Fills a database with a made-up person and made-up jobs, to try the site or take screenshots without anyone's real data.
//   POSTGRES_URL=postgres://... npm run demo
// Never run it against a real person's database: it replaces their profile.
import { sql, setSetting } from "../lib/db.ts";
import { parseProfile } from "../lib/profile.ts";

const today = new Date();
const d = (n: number) => new Date(today.getTime() + n * 864e5).toISOString().slice(0, 10);

const { profile } = parseProfile({
  name: "Sam Taylor", email: "sam@example.com", phone: "07700 900123", home_postcode: "L1 8JQ",
  max_distance_miles: 15, remote_ok: true, level: "entry", min_salary: 23000,
  target_roles: [
    { name: "Data analyst", keywords: ["reporting analyst", "insight analyst", "data officer"] },
    { name: "Administrator", keywords: ["admin officer", "administrative assistant", "office coordinator"] },
  ],
  skills: ["Excel", "SQL", "customer service", "data entry"],
  familiar_with: ["Power BI", "Python"],
  stories: [
    { title: "Weekend supervisor, Corner Café", when: "2022–2024", what: "Ran the till and weekly stock count, trained 4 new staff", result: "Cut stock waste by tracking it in a spreadsheet", skills: ["Excel"] },
    { title: "Dissertation on bus usage", when: "2024", what: "Cleaned and analysed 50,000 journey records", result: "First-class mark", skills: ["SQL", "Excel"] },
  ],
  cv_markdown: "# Sam Taylor\n\n## Experience\n### Weekend Supervisor — Corner Café, Liverpool\n",
  right_to_work: "British citizen", voice_sample: "I like getting things sorted properly.",
});

await sql`delete from jobs`;
await setSetting("profile", profile);
const job = (o: Record<string, unknown>) => ({
  source: "nhs", location: "Liverpool", url: "https://example.com/job", salary_text: "", posted: d(-1), closes: d(12),
  description: "Example advert.", distance_miles: 2, reasons: [], excluded: null, status: "new", cv_md: "", letter_md: "", notes: "",
  role: "Data analyst", found_on: d(0), ...o,
});
const rows = [
  job({ id: "demo:1", title: "Data Officer (Band 4)", company: "Harbour Health Trust", salary_text: "£26,530 - £29,114 a year", score: 78, reasons: ["matches Data analyst", "asks for Excel, SQL", "posted in the last 2 days", "posted by the employer"] }),
  job({ id: "demo:2", title: "Reporting Analyst", company: "Northfield Council", location: "Birkenhead", source: "alert", salary_text: "£27,000", distance_miles: 4, score: 71, closes: d(3), reasons: ["matches Data analyst", "asks for Excel, Power BI", "closes within 3 days"] }),
  job({ id: "demo:3", title: "Administrative Assistant", company: "Brightside Charity", source: "linkedin", salary_text: "£23,500", score: 58, reasons: ["matches Administrator", "asks for data entry"] }),
  job({ id: "demo:4", title: "Insight Analyst", company: "Riverside Housing", location: "Remote", source: "adzuna", distance_miles: null, salary_text: "£28,000 - £30,000", score: 66, reasons: ["matches Data analyst", "remote"] }),
  job({ id: "demo:5", title: "Admin Officer", company: "Mersey Valley College", location: "St Helens", source: "adzuna", distance_miles: 11, score: 52, reasons: ["matches Administrator", "11 miles"] }),
  job({ id: "demo:6", title: "Junior Data Analyst", company: "Copperleaf Logistics", status: "saved", score: 74,
        cv_md: "# Sam Taylor\nsam@example.com · 07700 900123 · Liverpool\n\n## Profile\nGraduate who turns messy data into clear answers...\n",
        letter_md: "Dear Hiring Manager,\n\nCopperleaf moves thousands of parcels a day...", reasons: ["matches Data analyst"] }),
  job({ id: "demo:7", title: "Data Assistant", company: "Westgate University", status: "interview", applied_on: d(-9), score: 70, description: "You will keep student records accurate, write weekly reports in Excel and answer questions from students as part of a busy team." }),
  job({ id: "demo:8", title: "Office Coordinator", company: "Kestrel Legal", status: "applied", applied_on: d(-3), score: 55, role: "Administrator" }),
  job({ id: "demo:9", title: "Data Entry Clerk", company: "Lakeside Retail", status: "rejected", applied_on: d(-12), score: 50 }),
  job({ id: "demo:11", title: "Information Assistant", company: "Tidewater Library Service", status: "applied", applied_on: d(-31), closes: d(-24), score: 57 }),
  job({ id: "demo:10", title: "Junior Analyst", company: "Fastrack Careers Academy", excluded: "training company, not an employer", score: 0 }),
];
for (const r of rows) await sql`insert into jobs ${sql({ ...r, reasons: sql.json(r.reasons as never) } as never)}`;
const report = {
  started: new Date(today.getTime() - 2 * 36e5).toISOString(), found: 212, new: 41, kept: 23, picked: 10, email: "not sent",
  excluded: { "too far": 61, "too senior": 44, "training company, not an employer": 9 },
  per_source: { nhs: { found: 96 }, linkedin: { found: 0, error: "busy (asked us to slow down); tries again tomorrow" }, adzuna: { found: 116 }, reed: { found: 0, error: "skipped: no key" } },
};
await setSetting("last_run", report);
await setSetting("source_health", { nhs: { last_ok: d(0), fails: 0, last_error: null }, linkedin: { last_ok: d(-4), fails: 3, last_error: "busy" }, adzuna: { last_ok: d(0), fails: 0, last_error: null }, reed: { last_ok: null, fails: 0, last_error: "skipped", skipped: true } });
await setSetting("alerts_done", ["findajob", "nhsjobs"]);
await setSetting("gmail_checked_until", d(-1));
console.log("Demo data loaded: Sam Taylor, 11 jobs.");
await sql.end();
