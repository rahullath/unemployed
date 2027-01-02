# unemployed: a free, open-source job search for when AI screens your CV first

Software reads your application before any person does, every advert gets hundreds of applicants within days, and
tailoring one CV properly takes an hour. **unemployed** is a job search you run yourself, for free: each morning it
finds fresh jobs, drops stale, closed and fake adverts, and ranks the rest by your chances. Then the AI you already use
(free, paid or open source) writes a CV and cover letter for each job in the advert's words. Twenty to thirty minutes a
day, then you're done.

[![MIT licence](https://img.shields.io/badge/licence-MIT-e4572e)](LICENSE)
[![Deploy with Vercel](https://vercel.com/button)](https://vercel.com/new/clone?repository-url=https%3A%2F%2Fgithub.com%2Frahullath%2Funemployed&project-name=job-search&repository-name=job-search&env=APP_PASSWORD,CRON_SECRET&envDescription=APP_PASSWORD%20is%20the%20password%20for%20your%20site.%20CRON_SECRET%20is%20any%20long%20random%20text.&envLink=https%3A%2F%2Fgithub.com%2Frahullath%2Funemployed%2Fblob%2Fmain%2FSETUP_WITH_YOUR_CHATBOT.md)

**See how it works, with pictures: [unemployed.weltschmerz.app](https://unemployed.weltschmerz.app/)**

<p align="center"><img src="docs/img/today.jpg" alt="The Today page: a session card, one application ready to send, and today's best jobs grouped by place with fit scores" width="640"></p>

## A few careful applications instead of a hundred careless ones

Auto-apply tools fire the same CV at every opening, and the filters bin them. This does the opposite:

- **Tailored to every single advert.** One CV and one cover letter per job, rewritten in that advert's language, from
  everything you've ever done: part-time work, uni projects, volunteering. Never a generic CV.
- **Ranked by your chances.** Every job gets a 0-100 score with its reasons: title match, which of your skills it asks
  for, distance, freshness, pay, and whether the employer posted it directly (agencies rank lower).
- **Fresh jobs only.** An advert three weeks old already has hundreds of applicants, so anything over 21 days is
  dropped, along with closed jobs and anything past its closing date. Jobs posted in the last two days rank highest.
- **Asks instead of assuming.** When an advert wants a skill your profile doesn't mention, your AI asks whether you've
  used it ("even a little?") instead of leaving it out. What you say is saved, so you're never asked twice.
- **Every morning, a short list.** The search runs at 6am. You open your phone to today's best ten, grouped by place,
  with the ones ready to send at the top.
- **No time wasted.** The AI follows strict session rules: no chit-chat, one next action per message, applications out
  the door. After every 10 applications it reviews what's getting replies and adjusts your targets.
- **Is this job real?** Paste any advert into the [free checker](https://unemployed.weltschmerz.app/check/) and see the warning
  signs, quoted. No setup, and it runs in your browser.
- **After you apply.** Three weeks of silence shows as "no reply", with a short follow-up ready to send. Interviews get likely
  questions matched to your own stories, and timed practice for recorded and AI interviews.
- **Say how it's going.** A picture of your numbers to share if you want to. No employer names on it, ever.
- **Scams and training schemes filtered out.** Training providers, pay-to-start "guaranteed job" courses, gig "AI training" platforms,
  talent pools and too-senior roles are removed, and every removal is listed with its reason.
- **Your data stays yours.** Everyone runs their own copy on free plans. Your CV, applications and keys live in your own
  database. Nobody else, including whoever wrote this, can see them.

## Easy setup: about 40 minutes, once, all free

No coding. Download [`SETUP_WITH_YOUR_CHATBOT.md`](https://raw.githubusercontent.com/rahullath/unemployed/main/SETUP_WITH_YOUR_CHATBOT.md),
give it to your AI and say "let's start". It walks you through each click:

1. A GitHub account, then the Deploy button above (Vercel, free).
2. A free Supabase database, one click from Vercel's Storage tab.
3. Your profile: your AI digs out everything you've done and writes it up.
4. Connect your AI and Gmail, set up a few job alerts, and add the site to your phone's home screen.

The site has a **Setup check** page that tests every part and says what to click if something's off.

## Works with free, paid and open-source AI

Any AI that can read text can run a session by copy and paste. These can also connect to your site directly:

| AI | Cost | Notes |
| --- | --- | --- |
| **Claude** | Free plan works | One custom connector on the free plan, plus Gmail. |
| **Mistral Le Chat** | Free plan works | Custom MCP connectors. |
| **ChatGPT** | Paid plans | Developer mode. Free plan: copy and paste. |
| **Gemini** | Free | Reads Gmail; copy and paste for the site. |
| **Open WebUI + Ollama**, **LM Studio** | Free, open source / local | Run models on your own computer. Smaller models write weaker letters. |
| **Goose**, **Gemini CLI** | Free, open source | Agents with MCP support. |
| **Claude Code, Codex, Cursor** | Varies | Can also fix the code; see [`AGENTS.md`](AGENTS.md). |

Your site speaks the [Model Context Protocol](https://modelcontextprotocol.io) (a small, dependency-free server in
`lib/mcp.ts`). Its tools: `get_brief`, `save_session`, `list_jobs`, `get_job`, `set_status`, `add_jobs`, `run_search`.

## When job sites block the bots

They do, often. Instead of hiding it, the Today page shows **Search health** for every board. The **Job alerts** page
lists the boards to get email alerts from, picked for your nation and the jobs you want: NHS Jobs, NHS Scotland, HSC
Northern Ireland, Civil Service Jobs, councils, universities, schools, charities, LinkedIn and Indeed. Your AI reads
those alert emails each session and adds the jobs, so you still get a full list on days every bot search fails.

## Where it searches

UK first: NHS Jobs (official feed), LinkedIn's public job search, Adzuna (Totaljobs, CV-Library and company sites; free
key) and, optionally, Reed. Distances come from your postcode via postcodes.io.

**Not in the UK?** Adding a country takes a job board, a geocoder, a list of alert boards and local scam patterns.
[CONTRIBUTING.md](CONTRIBUTING.md) explains each piece. Pull requests are very welcome.

## Stuck, or something wrong?

Press **Help** at the top of any tab in your copy, or use the [feedback page](https://unemployed.weltschmerz.app/feedback/). No account needed.

## For developers

Next.js 16 (App Router) on Vercel, Postgres (Supabase), a daily Vercel cron. Three dependencies: next, react, postgres.
No AI calls from the server.

```
npm install
cp .env.example .env.local      # point POSTGRES_URL at any Postgres
node scripts/migrate.mjs
npm run demo                    # a made-up person and made-up jobs: no real data needed
npm run dev                     # http://localhost:3000
npm test                        # rules, brief, paste-back, MCP tests
npm run daily                   # run the morning search from your laptop
```

| Where | What |
| --- | --- |
| `lib/rules.ts` | Filters and score. **Spotted a scam that got through? Add it with a test and open a pull request.** |
| `lib/redflags.ts` | The advert checker's rules. Run `npm run checker` after changing them. |
| `lib/sources.ts` | One function per job board. |
| `lib/boards.ts` | Boards suggested for email alerts. |
| `lib/playbook.ts` | The session rules the AI follows (CHECK, REVIEW, DIG, APPLY) and the answer format. |
| `lib/mcp.ts`, `app/api/mcp/[token]` | The AI connection. |
| `lib/brief.ts`, `lib/envelope.ts`, `lib/apply.ts` | The daily brief, and reading and saving the AI's answer. |
| `db/schema.sql` | The whole database, re-applied on every deploy. |
| [`AGENTS.md`](AGENTS.md) | Map of the code for AI coding agents. |

## Why this exists

> A job board promises to tell you what is open and whether you fit. Over five weeks it handed one search 1,908 listings. It showed a closing date for 35 of them, an advert we could actually read for 185, and it ended in 2 interviews and 1 job.

That search, counted: [unemployed.weltschmerz.app/story](https://unemployed.weltschmerz.app/story/) (source in
`story/`). This tool is what came out of it.

## Licence

[MIT](LICENSE) for the code. The figures and text in `docs/story/` are CC BY 4.0.

<sub>Keywords: AI job application assistant, tailored CV and cover letter generator, job search automation, UK job
search, NHS jobs, graduate and entry-level jobs, Claude / ChatGPT / Gemini job search, MCP server, self-hosted, free,
open source.</sub>
