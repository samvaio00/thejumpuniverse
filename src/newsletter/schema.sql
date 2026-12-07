CREATE TABLE IF NOT EXISTS newsletter_members (
  id TEXT PRIMARY KEY,
  email TEXT NOT NULL UNIQUE COLLATE NOCASE,
  created_at INTEGER NOT NULL,
  confirmed_at INTEGER,
  unsubscribed_at INTEGER,
  confirm_nonce TEXT NOT NULL,
  confirm_expires INTEGER NOT NULL,
  requested_at INTEGER NOT NULL,
  unsubscribe_nonce TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS newsletter_outbox (
  id TEXT PRIMARY KEY,
  member_id TEXT NOT NULL REFERENCES newsletter_members(id) ON DELETE CASCADE,
  dedupe_key TEXT NOT NULL UNIQUE,
  kind TEXT NOT NULL,
  article_slug TEXT,
  payload TEXT,
  state TEXT NOT NULL DEFAULT 'queued',
  created_at INTEGER NOT NULL,
  attempted_at INTEGER,
  uncertain_since INTEGER,
  provider_id TEXT,
  error_code TEXT
);
CREATE INDEX IF NOT EXISTS newsletter_queue ON newsletter_outbox(state, attempted_at);
CREATE TABLE IF NOT EXISTS newsletter_campaigns (
  slug TEXT PRIMARY KEY,
  source_sha TEXT NOT NULL,
  created_at INTEGER NOT NULL
);
CREATE TABLE IF NOT EXISTS newsletter_rate_limits (
  key TEXT PRIMARY KEY,
  window_start INTEGER NOT NULL,
  hits INTEGER NOT NULL
);
CREATE TABLE IF NOT EXISTS newsletter_send_budget (
  day INTEGER NOT NULL,
  delivery_id TEXT NOT NULL,
  PRIMARY KEY(day, delivery_id)
);
