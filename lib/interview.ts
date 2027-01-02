// Interview practice. Picks likely questions from the advert and matches each to one of the person's own stories.
// Plain rules, no AI from the server; the prompt pack hands the deeper practice to the person's own AI.
import type { Profile, Story } from "./profile.ts";

export type PrepJob = { title: string; company: string; location: string; description: string; cv_md?: string };
export type Question = { q: string; tip: string; story: Story | null };

type Theme = { ask: RegExp; told: RegExp; q: string; tip: string };
const THEMES: Theme[] = [
  { ask: /\b(customer|client|patient|public|service user|visitor|guest)s?\b/i, told: /\b(customer|client|patient|public|till|caf[eé]|shop|visitor|guest)s?\b/i,
    q: "Tell us about a time you helped someone who was upset or hard to please.", tip: "Say what they needed, what you did, and how it ended." },
  { ask: /\b(accura\w*|attention to detail|data entry|records?|quality)\b/i, told: /\b(accura\w*|check\w*|records?|count|clean\w*|data|error)\b/i,
    q: "How do you make sure your work is accurate?", tip: "Describe one real check you do, and a mistake it caught." },
  { ask: /\b(deadlines?|priorit\w+|busy|fast[- ]paced|under pressure|workload)\b/i, told: /\b(deadlines?|busy|weekly|daily|supervis\w*|dissertation|juggl\w*)\b/i,
    q: "Tell us about a time you had too much to do. How did you decide what came first?", tip: "Name the things, the order you chose, and why." },
  { ask: /\b(team|colleagues|collaborat\w*)\b/i, told: /\b(team|trained|staff|group|volunteer\w*|society|colleagues)\b/i,
    q: "Tell us about a time you worked in a team. What was your part?", tip: "Say “I” for what you did, not “we”." },
  { ask: /\b(analys\w*|report\w*|insight|excel|sql|dashboards?|spreadsheets?)\b/i, told: /\b(analys\w*|report\w*|data|spreadsheet|records|survey)\b/i,
    q: "Walk us through some information you worked with, and what it changed.", tip: "Where it came from, what you did to it, what someone did next." },
  { ask: /\b(communicat\w*|present\w*|written|stakeholders?)\b/i, told: /\b(present\w*|explain\w*|wrote|taught|trained|talk)\b/i,
    q: "Tell us about a time you explained something complicated to someone.", tip: "Who they were, how you put it, how you knew it landed." },
  { ask: /\b(equality|diversity|inclusi\w+|our values|nhs|council)\b/i, told: /\b(volunteer\w*|community|care|support\w*|charity)\b/i,
    q: "How would you show our values in this job?", tip: "Look up their values first. Pick one and give a real example." },
  { ask: /$^/, told: /\b(fix\w*|solv\w*|improv\w*|cut|saved|built|set up)\b/i,
    q: "Tell us about a problem you solved.", tip: "What was wrong, what you tried, what was better after." },
  { ask: /$^/, told: /\b(mistake|learn\w*|wrong|feedback)\b/i,
    q: "Tell us about something that went wrong, and what you learned.", tip: "Pick a real one. Spend most of the answer on what you changed." },
];

const textOf = (s: Story) => `${s.title} ${s.what} ${s.result} ${s.skills.join(" ")}`;
const esc = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
const mentions = (text: string, word: string) => new RegExp(`(^|[^a-z0-9])${esc(word)}($|[^a-z0-9])`, "i").test(text);

export function likelyQuestions(p: Profile, j: PrepJob): Question[] {
  const used = new Map<Story, number>();
  // The best match wins, but a story already used counts for less, so practice covers more than one.
  const pick = (score: (s: Story) => number): Story | null => {
    let best: Story | null = null, top = 0;
    for (const s of p.stories) {
      const n = score(s) - (used.get(s) || 0) * 0.5;
      if (n > top) [best, top] = [s, n];
    }
    if (best) used.set(best, (used.get(best) || 0) + 1);
    return best;
  };
  const advert = `${j.title} ${j.description}`;
  const out: Question[] = [
    { q: "Tell us about yourself.", tip: "Three sentences: what you do now, one thing that fits this job, why you're here.", story: null },
    { q: `Why do you want this job${j.company ? ` at ${j.company}` : ""}?`, tip: "One true thing about them, one thing in the advert you'd enjoy doing.", story: null },
  ];
  for (const skill of [...p.skills, ...p.familiar_with].filter((s) => s.length > 1 && mentions(advert, s)).slice(0, 2))
    out.push({ q: `The job uses ${skill}. Tell us about a time you used it.`, tip: "What it was for, what you did in it, what came out.",
      story: pick((s) => (s.skills.some((k) => k.toLowerCase() === skill.toLowerCase()) ? 2 : mentions(textOf(s), skill) ? 1 : 0)) });
  const asked = THEMES.filter((t) => t.ask.test(advert));
  for (const t of [...asked, ...THEMES.filter((t) => !asked.includes(t) && t.ask.source === "$^")].slice(0, 5))
    out.push({ q: t.q, tip: t.tip, story: pick((s) => (textOf(s).match(new RegExp(t.told.source, "gi")) || []).length) });
  out.push({ q: "Do you have any questions for us?", tip: "Ask what the first month looks like, and when you'll hear back.", story: null });
  return out;
}

export function interviewPack(p: Profile, j: PrepJob): string {
  const stories = p.stories.map((s, i) => `${i + 1}. ${s.title}${s.when ? ` (${s.when})` : ""}: ${s.what}${s.result ? ` Result: ${s.result}` : ""}`).join("\n");
  return `You are helping ${p.name || "this person"} practise for one interview. Be a fair interviewer and a kind, honest coach.

HOW TO RUN IT
- Ask first: "Is it with a person, a recorded video, or an AI? How long do you get per answer?" Then match that format.
- Ask ONE question at a time and wait. Eight questions at most, the likeliest first.
- After each answer: one thing that worked, one thing to change, and which of their stories fits better if another does.
  Two or three sentences. Then the next question.
- For recorded or AI interviews, keep answers inside the time they get. Suggest: situation in one sentence, what they did in
  three, the result in one. Use the advert's words where they're true.
- Never invent experience, and never write an answer for them to read out. Help them say their own.
- Don't claim to know how any company's AI scores people. Nobody outside can check that.
- Finish with the two answers worth practising again, and three questions they could ask the employer.

LIKELY QUESTIONS (from the advert; change them if you have better)
${likelyQuestions(p, j).map((x) => `- ${x.q}${x.story ? ` [could use: ${x.story.title}]` : ""}`).join("\n")}

THE JOB
${j.title} at ${j.company}, ${j.location}
${j.description ? `Advert:\n"""\n${j.description}\n"""` : "The advert text isn't saved: ask them to paste it."}

THEIR STORIES
${stories || "(none saved: ask for two or three things they've done, one at a time)"}

THE CV THEY SENT
${j.cv_md || p.cv_markdown || "(not saved: ask them to paste it)"}
`;
}
