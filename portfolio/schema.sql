-- Paste this into the D1 database "Console" tab in the Cloudflare dashboard (run once).
CREATE TABLE IF NOT EXISTS visits (
  id        INTEGER PRIMARY KEY AUTOINCREMENT,
  ts        TEXT NOT NULL,      -- ISO time (UTC)
  page      TEXT,
  ref       TEXT,               -- the ?ref=... tag of the link you sent
  referrer  TEXT,               -- site the visitor came from (no query string)
  country   TEXT,
  region    TEXT,
  city      TEXT,
  timezone  TEXT,
  org       TEXT,               -- network / company the connection belongs to
  device    TEXT,
  browser   TEXT,
  os        TEXT,
  lang      TEXT,
  screen    TEXT,
  is_bot    INTEGER DEFAULT 0
);
CREATE INDEX IF NOT EXISTS idx_visits_ts ON visits (ts);
CREATE INDEX IF NOT EXISTS idx_visits_ref ON visits (ref);
