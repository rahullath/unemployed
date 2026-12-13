// Prompt packs: everything the person's own chatbot (ChatGPT, Claude, Gemini...) needs to write a tailored CV,
// cover letter and form answers. The person pastes the pack in, then pastes the results back into the site.
import type { Profile } from "./profile.ts";

export type PackJob = { title: string; company: string; location: string; salary_text: string; url: string; description: string };

const RULES = `HOW TO SELL THEM (follow exactly)
- Mostly entry-level jobs: use everything (part-time work, uni projects, volunteering, family business, hobbies).
- Sell hard. Rewrite every bullet in the advert's own words. Lead with the experience that matches; cut what doesn't.
- Claim skills at the level the person states in their profile. Transferable experience counts: say what it shows.
- You MAY add a short descriptive tag after a job title to show the relevant part of it, e.g.
  "Retail Sales Advisor (stock and sales data)". You may NOT change the title itself.
- Never change employer names, job titles, dates, qualifications or grades. A reference check confirms exactly these,
  and a mismatch loses the offer. If something important is missing, ask the person one short question, then continue.
- British English. Plain words. No "passionate", "dynamic", "synergy", "leverage" or "I am writing to apply".`;

const CV_FORMAT = `CV FORMAT (Markdown, so the site can lay it out)
# Full Name
phone · email · town · links
## Profile
2-3 lines aimed at this job.
## Experience
### Job title (optional descriptive tag) — Employer, Place
Month Year – Month Year
- bullet
## Education
### Qualification — Institution
Year
## Skills
- grouped, one line per group
Two pages at most.`;

function who(p: Profile) {
  return `THE PERSON
Name: ${p.name}
Contact: ${[p.phone, p.email, ...p.links].filter(Boolean).join(" · ")}
Home: ${p.home_postcode}${p.right_to_work ? `\nRight to work: ${p.right_to_work}` : ""}
Skills (confident): ${p.skills.join(", ") || "(see CV)"}
Familiar with (list under "Also familiar with", never as expert): ${p.familiar_with.join(", ") || "(none)"}
Roles they want: ${p.target_roles.map((r) => r.name).join(", ")}

THEIR STORIES (everything they've done; use the ones that fit this job)
${p.stories.map((s) => `- ${s.title}${s.when ? ` (${s.when})` : ""}: ${s.what}${s.result ? ` Result: ${s.result}` : ""}`).join("\n") || "(none yet)"}

THEIR CURRENT CV
${p.cv_markdown || "(not added yet: ask them to paste it)"}`;
}

function voice(p: Profile) {
  return p.voice_sample
    ? `THEIR VOICE (write the letter so it sounds like this person: sentence length, warmth, directness)\n"""\n${p.voice_sample}\n"""`
    : "THEIR VOICE: not given. Write plainly and warmly, short sentences, first person.";
}

export function jobPack(p: Profile, j: PackJob) {
  return `You are helping ${p.name || "this person"} apply for one job. Write three things, each under its own heading, in this order:
1. "CV": a tailored CV for this job.
2. "COVER LETTER": 250-320 words, addressed "Dear Hiring Manager" unless the advert names a person. Say why this job, the
   two or three strongest matches with evidence, and one line on what they'd do first. End with their name.
3. "FORM ANSWERS": answer any questions an application form for this role is likely to ask that the advert hints at
   (e.g. "Why do you want this role?", "Describe a time you..."), 100-200 words each, STAR style where it fits.

${RULES}

${CV_FORMAT}

THE JOB
${j.title} at ${j.company}, ${j.location}${j.salary_text ? `, ${j.salary_text}` : ""}
Link: ${j.url}
${j.description ? `Advert:\n"""\n${j.description}\n"""` : "The advert text isn't included: open the link above and read it first. If you can't open links, ask the person to paste the advert."}

${who(p)}

${voice(p)}
`;
}

export function categoryPack(p: Profile, roleName: string) {
  return `Write ${p.name || "this person"}'s base CV for "${roleName}" jobs. It will be sent as-is to many similar jobs, so aim it at
what most "${roleName}" adverts ask for, not one employer.

${RULES}

${CV_FORMAT}

${who(p)}
`;
}
