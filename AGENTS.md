# AGENTS.md: for AI coding agents working on this repo

You are probably working on **one person's own copy** of this job search site (a private fork deployed on Vercel),
usually because they asked you to fix something. Keep changes small, keep the site working, and say what you changed
in plain words. Never print, log or commit secrets (APP_PASSWORD, CRON_SECRET, database URLs, API keys).

## How it fits together

| Path | What it does |
| --- | --- |
| `lib/sources.ts` | One function per job board (`nhs`, `linkedin`, `adzuna`, `reed`). Each takes `SearchArgs` and returns `Raw[]`. Listed in `SOURCES`. |
| `lib/daily.ts` | The morning run: `collect` (every board × every role keyword), `judge` (distance, filters, score), `storeJobs`, `recordHealth` (consecutive failures per board). |
| `lib/rules.ts` | Filters (`exclusion`: scams, training schemes, too senior, closed, older than 21 days, too far, low pay) and `score` (0-100 with reasons). Unit tested. |
| `lib/redflags.ts` | "Is this job real?": warning signs in one advert's wording. Shared by the job page and the public checker. After a change, run `npm run checker` (a test fails if you forget). Never name companies in it. |
| `lib/followup.ts` | "No reply" (worked out from dates, never stored), the follow-up message and the counts on the shareable card. |
| `lib/interview.ts` | Likely interview questions matched to the person's stories, and the mock-interview prompt for their AI. |
| `lib/geo.ts` | postcodes.io lookups (free, UK only), cached in the `places` table. |
| `lib/boards.ts` | Job boards suggested for email alerts on the Alerts page. |
| `lib/playbook.ts` | The rules the person's AI follows every session. Travels inside the daily brief. |
| `lib/brief.ts`, `lib/briefdata.ts` | Builds the daily brief (playbook + jobs + tracker + stats + profile). |
| `lib/envelope.ts`, `lib/apply.ts` | Parse and save what the AI hands back (`=== UPDATES ===` JSON + `=== JOB <id> ===` sections). |
| `lib/mcp.ts`, `app/api/mcp/[token]/route.ts` | A dependency-free MCP server (stateless Streamable HTTP, JSON responses) so the person's AI can call the site. |
| `app/` | Next.js 16 App Router pages. `proxy.ts` (Next 16's middleware) keeps everything behind the password except the token routes. |
| `db/schema.sql` | Idempotent schema, applied on every build by `scripts/migrate.mjs`. Add columns with `add column if not exists`. |

## Fixing a job board that keeps failing

The Today page shows "Search health"; `settings.source_health` counts failures in a row.

1. Reproduce: `POSTGRES_URL=... npm run daily` prints each board's count and error. Or call the board's function
   directly in a small script with `node --experimental-strip-types`.
2. Common causes and fixes:
   - **429 / "busy"**: rate limited. Fewer pages or keywords for that board, a longer pause (LinkedIn already sleeps
     1.5 s between calls). Don't try to evade blocking (rotating user agents, proxies, CAPTCHAs): rely on job alerts.
   - **0 results, no error**: the page or feed changed shape. Fetch one URL, look at the new markup or JSON, update the
     regexes or fields. Keep the `Raw` shape.
   - **4xx on an API**: key missing or expired; the person fixes it in Settings.
3. If a board can't be fixed politely, leave it failing: the Alerts page and the AI's Gmail check cover it.
4. Run `npm test` and `npx tsc --noEmit`, then commit. Vercel redeploys on push.

## Rules for changes

- Rule-based search and ranking only: no AI calls from the server. Writing happens in the person's own AI.
- No new paid services, and keep dependencies minimal (currently: next, react, postgres).
- Privacy: each deployment holds one person's data. Nothing leaves their database except job-board searches,
  postcodes.io lookups, and a message they type into the Help button and send themselves (`lib/support.ts`: only what they
  wrote and which screen they were on). Never add anything to that message without showing it to them first.
- Honesty rules in `lib/playbook.ts` and `lib/prompts.ts` stay: CVs may be reframed hard, but employer names, job
  titles, dates and qualifications are never changed.
- Tests: `npm test` (node's built-in runner, `lib/*.test.ts`). Add a test with each rule change.
