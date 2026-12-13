# unemployed

**Your own daily job search.** Every morning it searches UK job boards, throws out the scams, training schemes and jobs that are too senior or too far away, and emails you the 10 best to apply for. For each one, it gives you a ready-made prompt for whatever chatbot you already use, so you get a CV and cover letter written for that job, in your own voice.

- **Yours alone.** Each person runs their own copy on free plans (Vercel and Supabase). Your CV, applications and keys live in your own database. Nobody else, including whoever wrote this, can see them.
- **No coding.** Setup is a conversation: give [`SETUP_WITH_YOUR_CHATBOT.md`](SETUP_WITH_YOUR_CHATBOT.md) to ChatGPT, Claude or Gemini and it walks you through, step by step.
- **No AI bill.** The search and the ranking are plain rules, no AI. Writing (CVs, letters, form answers) happens in your own chatbot, with whatever plan you already have.
- **Free.** GitHub, Vercel (Hobby), Supabase, Resend and Adzuna all have free plans that cover one person.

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
4. **Emails** you the top 10 not sent before, grouped by place.

## What you do with a job

Open it on your site, press **Copy prompt**, paste into your chatbot. The prompt carries your CV, your writing voice, the job and firm rules: sell hard, reword everything in the advert's language, but never change employer names, job titles, dates or qualifications, because reference checks confirm exactly those. Paste the chatbot's whole answer back and the site splits it into the CV, cover letter and form answers, ready to save as PDFs. Your Profile page also has one-tap copy buttons for the answers long application forms always ask for.

## For developers

Next.js 16 (App Router) on Vercel, Postgres via Supabase, a daily Vercel cron. No other services.

```
npm install
cp .env.example .env.local      # point POSTGRES_URL at any Postgres
node scripts/migrate.mjs
npm run dev                     # http://localhost:3000
npm test                        # rules, parsing and email tests
npm run daily                   # run the morning search from your laptop
```

| Where | What |
| --- | --- |
| `lib/rules.ts` | The filters and the score. **Spotted a scam that got through? Add it to `SCAM_COMPANIES` or `SCAM_PHRASES` with a test and open a pull request.** This is the most useful contribution. |
| `lib/sources.ts` | One function per job board. Add a board by returning the same shape. |
| `lib/daily.ts` | The morning run. |
| `lib/prompts.ts` | The prompt packs for CVs and letters. |
| `lib/profile.ts` | The profile shape the setup guide's chatbot produces. |
| `db/schema.sql` | The whole database. It's applied on every deploy, so it must stay safe to re-run. |
| `SETUP_WITH_YOUR_CHATBOT.md` | The setup guide. If a sign-up screen changes, update it here. |

Ideas for what's next: Civil Service Jobs and council boards, a browser extension that fills long application forms from the profile, reading the Gmail replies (opt-in) to update the Applied list, an optional AI key for one-click CVs.

## Why this exists

> A job board promises to tell you what is open and whether you fit. Over five weeks it handed one search 1,908 listings. It showed a closing date for 35 of them, an advert we could actually read for 185, and led to 1 interview.

That search, counted: [rahullath.github.io/unemployed](https://rahullath.github.io/unemployed/) (source in `story/` and `docs/`). This tool is what came out of it: [rahullath/jobby](https://github.com/rahullath/jobby) and a version made for a friend, turned into something anyone can run.

## Licence

MIT for the code. The figures and text in `docs/` are CC BY 4.0.
