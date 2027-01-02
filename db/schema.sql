-- Safe to run many times. Applied on every deploy by scripts/migrate.mjs.
create table if not exists settings (
  key text primary key,
  value jsonb not null,
  updated_at timestamptz not null default now()
);

create table if not exists jobs (
  id text primary key,              -- source + source's own id
  source text not null,             -- linkedin | nhs | adzuna | reed
  title text not null,
  company text not null default '',
  location text not null default '',
  url text not null,
  salary_text text not null default '',
  salary_min integer,               -- yearly £, rough
  posted date,
  closes date,
  description text not null default '',
  distance_miles real,
  score integer not null default 0,
  reasons jsonb not null default '[]',
  excluded text,                    -- why it was filtered out, null if kept
  status text not null default 'new', -- new | saved | applied | interview | offer | rejected | hidden | closed
  found_on date not null default current_date,
  emailed_on date,
  applied_on date,
  notes text not null default '',
  cv_md text not null default '',
  letter_md text not null default '',
  updated_at timestamptz not null default now()
);
create index if not exists jobs_pick on jobs (excluded, status, score desc);
create unique index if not exists jobs_dedupe on jobs (lower(title), lower(company), lower(location));

create table if not exists places (
  q text primary key,               -- lower-cased place text or postcode
  lat real,
  lon real,
  looked_up timestamptz not null default now()
);

create table if not exists runs (
  id bigserial primary key,
  at timestamptz not null default now(),
  report jsonb not null
);

-- The app talks to the database only from the server with the owner's connection string.
-- Row level security with no policies keeps Supabase's public API from reading these tables.
alter table settings enable row level security;
alter table jobs enable row level security;
alter table places enable row level security;
alter table runs enable row level security;

-- v2: which of the person's target roles a job matched, so results can be judged per role.
alter table jobs add column if not exists role text;

-- v3: when the person chased an application that got no reply.
alter table jobs add column if not exists followed_up_on date;
-- Older rows used a label that called training firms scams. They aren't necessarily.
update jobs set excluded = 'training provider or scheme' where excluded = 'training provider or scam company';
