# Contributing

Thanks for helping. The aim: anyone, anywhere, can run a calm, honest job search on free plans, with their own AI
doing the writing. A few focused, tailored applications a day, never mass-applying.

## The most useful contributions

1. **Your country.** The site is UK-first. Adding a country takes four small pieces:
   - **A job board** in `lib/sources.ts`: a function returning `Raw[]`, ideally from an official API or feed (government
     job boards, public health services, Adzuna covers ~20 countries). Add it to `SOURCES` with a short comment saying
     what it covers and whether it needs a key.
   - **Places**: `lib/geo.ts` uses postcodes.io, which is UK-only. Add a free geocoder for your country behind the same
     `locate()` function (cache results in the `places` table; respect the service's usage policy).
   - **Alert boards** in `lib/boards.ts`: free boards with real email alerts, with one line on how to set one up.
   - **Rules**: training-scheme scams, agency names and pay formats differ by country. Extend `NOT_DIRECT_JOBS`,
     `SCAM_PHRASES`, `AGENCY` and `salaryRange` in `lib/rules.ts`, with tests.
2. **A broken board fixed.** Boards change their pages. See AGENTS.md, "Fixing a job board".
3. **Scam patterns.** Seen a "job" that's really a paid course or a lead-generation advert? Add the company or phrase in
   `lib/rules.ts` and a test case.
4. **The playbook** (`lib/playbook.ts`): if your AI wastes time or writes weak applications, propose a better rule.

## Ground rules

- No AI calls from the server and no paid services: the whole thing must run free.
- Be a polite guest of job boards: official APIs first, a few requests per search, no evasion of blocks.
- Never weaken the honesty rules: CVs can be reframed hard, but employers, titles, dates and qualifications stay true.
- Keep it simple for non-technical people: every new setting needs a sensible default.

## Pull requests

```
npm install
cp .env.example .env.local   # any Postgres works
npm run demo                 # a made-up person and made-up jobs, so you never need real data
npm run dev
npm test && npx tsc --noEmit
```

One change per pull request, with a line on how you checked it. Screenshots for anything visible. The template asks
for the rest.
