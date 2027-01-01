-- Contact messages. Target: Postgres (Supabase).
-- Turso/SQLite variant: replace gen_random_uuid() with (lower(hex(randomblob(16)))),
-- timestamptz with TEXT (ISO-8601) and bigint is fine.

create table if not exists contact_messages (
  id           text primary key,
  name         text        not null check (char_length(name) between 1 and 100),
  email        text        not null check (email ~ '^[^[:space:]@]+@[^[:space:]@]+\.[[:alpha:]]{2,63}$'),
  message      text        not null check (char_length(message) between 10 and 5000),
  source       text        not null default 'contact-form'
                           check (source in ('contact-form', 'footer', 'cta-bottom')),
  email_key    text        not null,              -- HMAC-SHA256(email)
  msg_hash     text        not null,              -- HMAC-SHA256(normalized message)
  dedupe_slot  bigint      not null,              -- floor(epoch_ms / 10 min)
  ip_hash      text,                             -- HMAC-SHA256(ip), never the raw IP
  user_agent   text,
  created_at   timestamptz not null default now()
);

-- closes the check-then-insert race: a second identical message in the same
-- 10-minute slot fails with 409 instead of inserting a duplicate
create unique index if not exists contact_messages_dedupe_uniq
  on contact_messages (email_key, msg_hash, dedupe_slot);

create index if not exists contact_messages_dedupe_idx
  on contact_messages (email_key, msg_hash, created_at desc);

-- rate-limit / abuse review
create index if not exists contact_messages_ip_idx
  on contact_messages (ip_hash, created_at desc);

-- row level security: only the service role writes, nobody reads via anon key
alter table contact_messages enable row level security;

-- no policies on purpose: anon and authenticated keys get zero access.
-- the backend uses the service role key, which bypasses RLS.
