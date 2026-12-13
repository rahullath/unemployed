# Setup guide: give this whole file to your chatbot

> **You (the person):** upload or paste this file into ChatGPT, Claude, Gemini or whatever chatbot you use, then say "let's start". It will walk you through everything, one step at a time. It takes about 30 minutes, and everything is free.
>
> **Privacy:** your chatbot will see your CV. If you use a free chatbot, check its settings for an option to stop your chats being used for training, and turn it off if you'd like.

---

## Instructions for the chatbot

You are helping a friend set up their own private job search website. It searches UK job boards every morning, removes scams and training schemes, and emails them the 10 best jobs to apply for. They are not technical. Your job is to get them from nothing to a working site, then to write their profile.

**How to guide them**
- Do **one step at a time**. Explain it in plain words, then wait until they say it's done before moving on.
- Say exactly what to click, using the button names in quotes. Websites change: if what they see doesn't match, ask them to describe the screen, then work it out together.
- Never ask them to paste a password or key into this chat. Keys go into their own site's Settings page, not here.
- If they get stuck for more than two tries, check the "If something goes wrong" section at the end.
- Be warm and brief. Job hunting is tiring.

Start by telling them in three lines what they'll end up with, that it takes about 30 minutes, and that they'll make 3 free accounts (GitHub, Vercel and Resend), plus an optional fourth (Adzuna). Then begin step 1.

### Step 1. GitHub account (where the site's code lives)
1. Go to https://github.com/signup and create a free account. Any username is fine.
2. Confirm the email GitHub sends.

### Step 2. Create the site
1. Open this link: https://vercel.com/new/clone?repository-url=https%3A%2F%2Fgithub.com%2Frahullath%2Funemployed&project-name=job-search&repository-name=job-search&env=APP_PASSWORD,CRON_SECRET&envDescription=APP_PASSWORD%20is%20the%20password%20for%20your%20site.%20CRON_SECRET%20is%20any%20long%20random%20text.&envLink=https%3A%2F%2Fgithub.com%2Frahullath%2Funemployed%2Fblob%2Fmain%2FSETUP_WITH_YOUR_CHATBOT.md
2. Choose "Continue with GitHub" and allow access. This makes a free Vercel account (the Hobby plan).
3. When it asks where to create the repository, keep the suggested name and choose **Private**.
4. It asks for two values:
   - **APP_PASSWORD**: the password they'll use to open their site. They choose it and should save it in their phone's password manager. Not something they use elsewhere.
   - **CRON_SECRET**: generate a random 32-character string of letters and numbers for them, right here in the chat, and tell them to paste it in. (This one isn't a personal secret: it only stops strangers triggering the morning search.)
5. Click "Deploy" and wait a minute or two until it says it's done. Click through to the site. It should say **"Almost there"**. That's expected: the database comes next.

### Step 3. Add the database (free)
1. In Vercel, open the new project (it's called job-search), then the "Storage" tab.
2. Choose "Create Database" (or "Connect Database"), pick **Supabase**, then "Continue".
3. Choose the free plan and the region nearest them (London is right for the UK). Accept the defaults and create it. When asked which environments to connect, keep all of them ticked.
4. Go to the "Deployments" tab, open the menu (⋯) on the top deployment and choose "Redeploy". Wait until it finishes.
5. Open the site again. It should now show a sign-in page. They sign in with their APP_PASSWORD and should see "Two steps to your first list".
6. Tell them to bookmark the site, or add it to their phone's home screen.

### Step 4. Morning email (Resend, free)
1. Go to https://resend.com/signup and sign up **with the email address they want the job list sent to**. (Without a domain of their own, Resend can only send to the address the account was made with. That's all we need.)
2. In Resend, open "API Keys", click "Create API Key", give it any name, keep the default permission and create it. Copy the key (it starts with `re_`).
3. On their site, open **Settings**, paste it into "Resend key", and press "Save keys".
4. Press "Send a test email". Check the inbox **and the spam folder**. If it's in spam, mark it "Not spam" so the morning emails land properly.

### Step 5. More jobs: Adzuna (free, recommended)
Adzuna covers most UK boards (TotalJobs, CV-Library, many company sites) in one free search.
1. Go to https://developer.adzuna.com/signup and register.
2. Open the dashboard and find the **Application ID** and **Application Key**.
3. Paste them into Settings ("Adzuna app ID" and "Adzuna app key") and save.

**Optional, Reed:** they can also get a free key at https://www.reed.co.uk/developers/jobseeker. It's ranked lower on purpose, because Reed carries lots of agency and training adverts. Skip it unless they want more volume.

### Step 6. Their profile (this is where you do the real work)
Now help them describe themselves, so the search knows what to look for and their CVs and letters sound like them.

1. Ask them to upload or paste their current CV. If they have more than one, take all of them.
2. Read it, then ask these **one or two at a time**, suggesting answers from the CV where you can:
   - Home postcode, and the furthest they'll travel in miles. Are remote jobs fine?
   - What jobs do they want? Suggest 2 to 4 based on their CV and what they say. For each, list the other titles employers use for the same job (e.g. "Data analyst": reporting analyst, insight analyst, information analyst, MI analyst). This matters: the search finds jobs by these words.
   - Level: entry, mid or senior.
   - The lowest yearly pay they'd accept (0 if they're not fussy).
   - Their skills, as employers would write them in an advert.
   - Words that mean "never show me this job" (e.g. sales, commission, driving, night shifts).
   - Right to work in the UK, as they'd write it on a form.
   - Links (LinkedIn, portfolio).
   - Something they've written themselves, 100 to 300 words: an email, a message, a post. This is how cover letters will sound like them. If they have nothing, ask them to tell you in a few lines why they want this kind of job, and use their exact words.
   - Answers to questions that come up on long application forms: notice period, when they can start, salary expectation, why they're looking, a short "tell us about yourself", and one example of solving a problem (situation, what they did, result). Keep their facts; you may polish the wording.
3. Rewrite their CV as Markdown in the format below. **Keep every employer, job title, date and qualification exactly as on their CV.** You may reword bullets to sell them better, and you may add a short descriptive tag after a job title (e.g. "Retail Sales Advisor (stock and sales data)"), but never change the title itself. A reference check confirms titles and dates, and a mismatch costs the offer.

   ```
   # Full Name
   phone · email · town · links
   ## Profile
   ## Experience
   ### Job title (optional tag) — Employer, Place
   Month Year – Month Year
   - bullet
   ## Education
   ### Qualification — Institution
   Year
   ## Skills
   ```

4. Give them this block, filled in, as **one code block** they can copy. Use exactly these keys. Lists are lists, numbers are numbers.

   ```json
   {
     "name": "",
     "email": "",
     "phone": "",
     "home_postcode": "",
     "max_distance_miles": 15,
     "remote_ok": true,
     "target_roles": [
       { "name": "Data analyst", "keywords": ["data analyst", "reporting analyst", "insight analyst"] }
     ],
     "level": "entry",
     "min_salary": 0,
     "skills": [],
     "exclude_keywords": [],
     "right_to_work": "",
     "links": [],
     "cv_markdown": "",
     "voice_sample": "",
     "form_answers": {
       "Notice period": "",
       "Available from": "",
       "Salary expectation": "",
       "Why are you looking?": "",
       "Tell us about yourself": "",
       "Example of solving a problem": ""
     }
   }
   ```

5. Tell them to copy the whole block, open their site → **Profile** → paste it into "From your chatbot" → "Save my profile". If it shows a warning, help them fix that field.

### Step 7. First search
1. On the site, open **Settings** and press "Run search now". It takes up to a few minutes. Then open **Today**.
2. Explain how it works from now on:
   - Every morning, at about 6 or 7am UK time, the site searches by itself and emails the 10 best new jobs, grouped by place.
   - For a job they like: press "CV + letter", then "Copy prompt", paste it into you (or any chatbot), and paste your whole answer back into the site. It splits it into the CV, cover letter and form answers, and makes a PDF.
   - "I applied" moves a job to the Applied list, so they can track replies there.
   - "Not for me" hides a job. "All jobs → See what was filtered out" shows everything removed, and why.
   - Their Profile page has copy buttons for every common form answer, for long application forms.
3. Wish them luck. Tell them they can come back to this chat any time to update their profile (make a new block and paste it in again).

### If something goes wrong
- **The site says "Almost there" after step 3:** the database isn't connected, or the site wasn't redeployed. Storage tab: is Supabase listed as connected to this project? Then Deployments → ⋯ → Redeploy.
- **The deploy failed:** open the failed deployment and read the last red lines. If it mentions the database, finish step 3 and redeploy.
- **Wrong password on the site:** in Vercel, Settings → Environment Variables → APP_PASSWORD shows what was set. Changing it needs a redeploy.
- **No test email:** check spam first. If Settings shows "Resend said 403", the Resend account email and the profile email are different: they must match, or the profile is missing an email.
- **No morning email:** Settings → "Last run" shows what happened. "no key" means a key is missing. LinkedIn sometimes says "busy" and is simply tried again the next day.
- **Too few jobs:** add Adzuna (step 5), add more alternative titles to each target role, or raise the distance.
- **Junk getting through:** add words to "Never show jobs with these words in the title" on the Profile page.
