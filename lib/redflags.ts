// "Is this job real?" Reads one pasted advert and lists what a careful friend would point at, quoting the advert.
// Plain rules, no AI, no network. Used on the job page and, compiled by scripts/build-checker.mjs, on the public
// checker (docs/check/). Never name companies here: it judges wording, not firms.
// Changed a rule? Add a test, then run `npm run checker`.

export type Level = "stop" | "check";
export type Flag = { id: string; level: Level; title: string; why: string; quote: string };
export type Verdict = "stop" | "check" | "clear" | "short";
export type Result = { verdict: Verdict; headline: string; summary: string; flags: Flag[] };

type Rule = { id: string; level: Level; title: string; why: string; find: RegExp[]; unless?: RegExp };

// Honest employers warn people about scams in their adverts ("we will never ask you for a fee"). Those sentences are
// a good sign, so a money or details rule skips any sentence that is refusing or warning.
const REFUSES =
  /\b(never|beware|will not|won'?t|do(es)? not|don'?t|cannot|can'?t|should not|shouldn'?t|without (any )?(charge|cost|fee)|free of charge|no (upfront |hidden |joining |registration |training |admin )?(fees?|costs?|charges?|payments?))\b/i;

const RULES: Rule[] = [
  {
    id: "pays", level: "stop", title: "It asks you to pay",
    why: "A job pays you. In the UK an agency can't charge you for finding you work.",
    find: [
      /\b(training|course|registration|enrolment|enrollment|admin(istration)?|starter|joining|onboarding|processing|placement|certification) (fee|cost|deposit|payment)s?\b/i,
      /\b(upfront|up-front|refundable|one[- ]off) (cost|fee|payment|deposit)s?\b/i,
      /\bpay (for|towards?) (your |the |a )?(own )?(training|course|kit|equipment|dbs|background check|certification)\b/i,
      /\b(investment|deposit) (is )?required\b/i,
      /\b(finance|payment plan|instal?lments?) (options? )?(is |are )?available\b/i,
      /\bbuy (your |a )?(own )?(starter )?(kit|pack|stock)\b/i,
    ],
    unless: REFUSES,
  },
  {
    id: "course", level: "stop", title: "It reads like a course, not a job",
    why: "Promising a job after training is how course sellers advertise. Ask who the employer is, and who pays your wages from day one.",
    find: [
      /\b(job|interview|employment|placement) guaranteed?\b/i,
      /\bguaranteed (a )?(job|employment|placement|position|role|interview)\b/i,
      /\b(once|after|when) (you('ve| have)? )?(complet(e|ed|ing)|pass(ed|ing)?|finish(ed|ing)?) (the |your |our )?(training|course|programme|program|bootcamp|certification)/i,
      /\b(career (change|changer)s?|recruit(ment)?[- ]and[- ]train(ing)?|traineeship) (programme|program|course|package)\b/i,
      /\b(fully |government[- ]|free )?funded (training|course|programme|program|bootcamp)\b/i,
    ],
    unless: /\bguaranteed? interview scheme\b|\bdisability confident\b/i, // a real UK scheme for disabled applicants
  },
  {
    id: "money-through-you", level: "stop", title: "It wants money or parcels to pass through you",
    why: "Moving money or reposting parcels for someone else can be money laundering, and the person whose name is on the account is the one who gets in trouble.",
    find: [
      /\b(receive|process|transfer|forward) (the )?(payments?|funds|money)\b[^.\n]{0,40}\b(your|personal|own) (bank )?account\b/i,
      /\b(use|using|through|into) your (own |personal )?bank account\b/i,
      /\b(receive|repackage|reship|re-ship|forward) (the )?(parcels|packages)\b[^.\n]{0,30}\b(home|your address)\b/i,
      /\b(paid|payment|salary|wages?) in (crypto|bitcoin|usdt|gift ?cards)\b/i,
    ],
    unless: REFUSES,
  },
  {
    id: "details", level: "stop", title: "It wants private details too early",
    why: "Bank details, your passport and your National Insurance number come after a written offer, not with an application.",
    find: [
      /\b(send|provide|submit|share|include|email|attach|reply with)\b[^.\n]{0,60}\b(bank (account )?details|sort code|passport|national insurance number|ni number|driving licen[cs]e|proof of address)\b/i,
    ],
    unless: new RegExp(REFUSES.source + "|\\b(successful|interview|offer|if (you are|you're) (appointed|successful)|on your first day|right to work)\\b", "i"),
  },
  {
    id: "chat", level: "check", title: "You apply through a private chat",
    why: "Real employers can message you, but the job should also exist on the company's own website. Look it up there before you reply.",
    find: [
      /\b(whats ?app|telegram|signal)\b/i,
      /\b(dm|inbox|pm|direct message|message) me\b/i,
      /\btext (me|us|the word)\b/i,
    ],
    unless: /\b(whats ?app|telegram|signal) (marketing|campaigns?|channels?|business|api|integration)\b/i,
  },
  {
    id: "bait", level: "check", title: "It wants a comment, not an application",
    why: "Commenting spreads the post. It doesn't apply for anything. A real vacancy has a link and a closing date.",
    find: [
      /\bcomment\s+(below|["“”'‘’]?\s*(interested|yes|job|cv|me|info|hiring|link)\b)/i,
      /\b(like|share|repost|follow)( me| us| this post)?( and|,|\s*&|\s*\+)\s*(comment|share|repost|follow)\b/i,
      /\bcfbr\b|\bcomment(ing)? for better reach\b/i,
      /\btag (a friend|someone|people) (who|that)\b/i,
    ],
  },
  {
    id: "too-easy", level: "check", title: "The pay doesn't match the work",
    why: "Big money for easy work with no interview is the oldest hook there is. Check what the same job pays elsewhere.",
    find: [
      /\b(unlimited|uncapped) (earnings?|income|earning potential)\b/i,
      /\bearn (up to )?£\s?\d[\d,]*\+? ?(a|per|\/|every) ?(day|week)\b/i,
      /\bbe your own boss\b|\bfinancial freedom\b|\bpassive income\b/i,
      /\bno interview( (needed|required|necessary))?\b/i,
    ],
  },
  {
    id: "commission", level: "check", title: "You may only be paid if you sell",
    why: "Commission-only or self-employed can mean no wage, no sick pay and no holiday pay. Ask what you earn in a week with no sales.",
    find: [
      /\bcommission[- ](only|based)\b/i,
      /\b100% commission\b/i,
      /\b(self[- ]employed|freelance) (basis|opportunity|role|position|contract)\b/i,
      /\bnetwork marketing\b|\bmlm\b|\bbuild your own team\b/i,
    ],
    unless: /\bnot commission/i,
  },
  {
    id: "no-experience", level: "check", title: "A skilled job that needs no experience",
    why: "Junior roles are real, but “no experience needed” for tech or data work is often the front of a paid course. Ask if there is anything to pay.",
    find: [
      /\bno (previous |prior )?experience (is )?(needed|required|necessary)\b[^.\n]{0,120}\b(analyst|developer|data|cyber|software|coding|it|tech)\b/i,
      /\b(analyst|developer|cyber|software|coding)\b[^.\n]{0,120}\bno (previous |prior )?experience (is )?(needed|required|necessary)\b/i,
    ],
  },
  {
    id: "email", level: "check", title: "The contact is a personal email address",
    why: "Companies usually write from their own domain. Find the company's website yourself and ask them if the job is theirs.",
    find: [/\b[\w.+-]+@(gmail|googlemail|outlook|hotmail|yahoo|ymail|live|icloud|aol|proton|protonmail)\.(com|co\.uk|me)\b/i],
  },
  {
    id: "pool", level: "check", title: "There may be no vacancy right now",
    why: "“Talent pool” and “register your interest” mean they're collecting names. Fine to join, but don't spend an hour on it.",
    find: [/\btalent (pool|community|pipeline|network)\b/i, /\bregister your interest\b/i, /\b(always|continuously) (hiring|recruiting|looking for)\b/i],
  },
];

const tidy = (s: string) => s.replace(/\s+/g, " ").trim();
const clip = (s: string, at: number, n = 150) => {
  const t = tidy(s);
  if (t.length <= n) return t;
  const from = Math.max(0, Math.min(at - 50, t.length - n));
  return (from ? "…" : "") + t.slice(from, from + n).trim() + (from + n < t.length ? "…" : "");
};

/** Sentences and lines, kept short enough that one warning sentence can't excuse a whole advert. */
const sentences = (text: string) => text.split(/(?<=[.!?])\s+|\n+/).map(tidy).filter(Boolean);

const AGENCY_CLIENT = /\b(our|my) client\b|\bon behalf of (our|a) client\b|\bconfidential (client|employer)\b/i;
const ENOUGH = 120;

export function checkAdvert(input: string): Result {
  const text = (input || "").slice(0, 20_000);
  const parts = sentences(text);
  const flags: Flag[] = [];
  for (const r of RULES) {
    hunt: for (const s of parts) {
      if (r.unless?.test(s)) continue;
      for (const f of r.find) {
        const m = f.exec(s);
        if (m) {
          flags.push({ id: r.id, level: r.level, title: r.title, why: r.why, quote: clip(s, m.index) });
          break hunt;
        }
      }
    }
  }
  const client = parts.find((s) => AGENCY_CLIENT.test(s));
  if (client)
    flags.push({
      id: "client", level: "check", title: "It doesn't say who the employer is",
      why: "Agencies often do this, and it can be real. Ask for the company's name before you send your CV, so you don't apply twice.",
      quote: clip(client, 0),
    });

  const long = tidy(text).length >= ENOUGH;
  if (long && !/£|\bsalary\b|\bband ?\d\b|\bper (hour|annum|year)\b|\bp\/?a\b|\bcompetitive\b|\bwage\b/i.test(text))
    flags.push({ id: "no-pay", level: "check", title: "It doesn't mention pay", why: "Plenty of real adverts leave it out. Ask for the range before you put the work in.", quote: "" });

  flags.sort((a, b) => Number(b.level === "stop") - Number(a.level === "stop"));
  const stops = flags.filter((f) => f.level === "stop").length;
  const checks = flags.length - stops;
  if (stops)
    return { verdict: "stop", flags, headline: "Don't pay or send anything yet.",
      summary: "This has signs that real jobs don't have. Check with the company yourself, using contact details you found on your own." };
  if (!long)
    return { verdict: checks ? "check" : "short", flags,
      headline: checks ? "Something to check first." : "That's too short to judge.",
      summary: checks ? "There isn't much text here, so this only covers what you pasted." : "Paste the whole advert or message, including how it asks you to apply." };
  if (checks)
    return { verdict: "check", flags, headline: checks === 1 ? "One thing to check." : `${checks} things to check.`,
      summary: "None of these prove it's fake. Get an answer to each before you spend an hour applying." };
  return { verdict: "clear", flags, headline: "No warning signs in the wording.",
    summary: "That's not proof it's real or still open. Find the same job on the company's own website, then apply there." };
}
