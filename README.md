# unemployed

**Your own daily job search, run with the chatbot you already use.** Every morning your site searches UK job boards, throws out the scams, training schemes and jobs that are too senior or too far away, and ranks the rest. Then you have one 20-30 minute session: paste today's brief into Gemini, Claude or ChatGPT. It checks your Gmail for replies, picks the best jobs with you, and writes every CV, cover letter and form answer in your voice. Paste its answer back, apply, done for the day.

- **Yours alone.** Each person runs their own copy on free plans (Vercel and Supabase). Your CV, applications and keys live in your own database. Nobody else, including whoever wrote this, can see them.
- **No coding.** Setup is a conversation: give [`SETUP_WITH_YOUR_CHATBOT.md`](SETUP_WITH_YOUR_CHATBOT.md) to ChatGPT, Claude or Gemini and it walks you through, step by step.
- **No AI bill.** The search and the ranking are plain rules, no AI. Writing and email-reading happen in your own chatbot; Gemini and Claude can read Gmail on their free plans.
- **Built to stop wasted time.** The brief carries strict session rules for the chatbot: no chit-chat, one next action per message, applications out the door. After every 10 applications it reviews what's getting replies and adjusts your targets. When your CV material runs thin, it digs through everything you've done for more.
- **Free.** GitHub, Vercel (Hobby), Supabase and Adzuna all have free plans that cover one person.

## Start

Download [`SETUP_WITH_YOUR_CHATBOT.md`](https://raw.githubusercontent.com/rahullath/unemployed/main/SETUP_WITH_YOUR_CHATBOT.md), give it to your chatbot, and say "let's start". About 30 minutes.

Prefer to do it yourself? [![Deploy with Vercel](https://vercel.com/button)](https://vercel.com/new/clone?repository-url=https%3A%2F%2Fgithub.com%2Frahullath%2Funemployed&project-name=job-search&repository-name=job-search&env=APP_PASSWORD,CRON_SECRET&envDescription=APP_PASSWORD%20is%20the%20password%20for%20your%20site.%20CRON_SECRET%20is%20any%20long%20random%20text.&envLink=https%3A%2F%2Fgithub.com%2Frahullath%2Funemployed%2Fblob%2Fmain%2FSETUP_WITH_YOUR_CHATBOT.md), then add Supabase under the project's Storage tab and redeploy. The guide has the details.

## What it does each morning

1. **Searches** NHS Jobs (official feed), LinkedIn's public job search, Adzuna (TotalJobs, CV-Library and company sites; free key) and, if you want it, Reed (free key; ranked lower because it's full of agency and training adverts). It searches for each job you want under every name employers use for it, within your distance of your postcode.
2. **Removes**:
   - training providers and pay-to-start schemes (ITOL, "career switch" courses, "guaranteed job after training", and so on);
   - gig "AI training" platforms;
   - talent pools and open days;
   - apprenticeships, unless you want them;
   - roles above your level;
   - anything closed, over 30 days old, too far, under your minimum pay, or not one of the jobs you asked for.

   Everything removed is listed on the site with the reason.
3. **Ranks** what's left from 0 to 100, based on:
   - how well the title matches what you want;
   - which of your skills the advert asks for;
   - distance (remote counts as nearest);
   - how fresh the advert is;
   - pay;
   - whether the employer posted it directly (agencies rank lower).

   Every score shows its reasons.
4. **Gets today's list ready** for your session. (It can also email it to you, optionally, with a free Resend key.)

## Your daily session

1. **Today → "Copy today's brief"**, then paste it into a new chat with your chatbot, with Gmail switched on. (Or give it the brief's private link.) The brief holds the session rules, today's jobs, your applications, what's been working, and your whole profile.
2. The chatbot:
   - checks Gmail for replies since last time;
   - runs a review if you've sent 10 more applications;
   - digs for new material if your stories are thin;
   - lists today's jobs. You reply with the numbers to apply for, and it writes every application in one go.

   It sells hard: everything you've done, in the advert's words, with tools you only know a little listed as "Also familiar with". It never changes employer names, job titles, dates or qualifications, because reference checks confirm exactly those.
3. **Paste its whole answer back.** One paste updates your applications from your email, saves each CV and letter, and applies agreed changes to your profile.
4. Under **Ready to apply**, for each job: open the advert, save the CV as a PDF, copy the letter, apply, press "I applied". Your Profile page has one-tap copies of the answers long forms always ask for.

## For developers

Next.js 16 (App Router) on Vercel, Postgres via Supabase, a daily Vercel cron. No other services.

```
npm install
cp .env.example .env.local      # point POSTGRES_URL at any Postgres
node scripts/migrate.mjs
npm run dev                     # http://localhost:3000
npm test                        # rules, brief, paste-back and email tests
npm run daily                   # run the morning search from your laptop
```

| Where | What |
| --- | --- |
| `lib/rules.ts` | The filters and the score. **Spotted a scam that got through? Add it to `SCAM_COMPANIES` or `SCAM_PHRASES` with a test and open a pull request.** This is the most useful contribution. |
| `lib/sources.ts` | One function per job board. Add a board by returning the same shape. |
| `lib/daily.ts` | The morning run. |
| `lib/playbook.ts` | The session rules the chatbot follows (CHECK, REVIEW, DIG, APPLY) and the answer format. **The heart of the daily loop.** |
| `lib/brief.ts`, `lib/envelope.ts` | Building the daily brief, and reading the chatbot's answer back. |
| `lib/prompts.ts` | Single-job prompt packs (the "CV + letter" button on a job). |
| `lib/profile.ts` | The profile shape the setup guide's chatbot produces. |
| `db/schema.sql` | The whole database. It's applied on every deploy, so it must stay safe to re-run. |
| `SETUP_WITH_YOUR_CHATBOT.md` | The setup guide. If a sign-up screen changes, update it here. |

Ideas for what's next: Civil Service Jobs and council boards, a browser extension that fills long application forms from the profile, an MCP endpoint so chatbots with custom connectors can read the brief and write updates without copy-paste.

## Why this exists

> A job board promises to tell you what is open and whether you fit. Over five weeks it handed one search 1,908 listings. It showed a closing date for 35 of them, an advert we could actually read for 185, and led to 1 interview.

That search, counted: [rahullath.github.io/unemployed](https://rahullath.github.io/unemployed/) (source in `story/` and `docs/`). This tool is what came out of it: [rahullath/jobby](https://github.com/rahullath/jobby) and a version made for a friend, turned into something anyone can run.

## Licence

MIT for the code. The figures and text in `docs/` are CC BY 4.0.
