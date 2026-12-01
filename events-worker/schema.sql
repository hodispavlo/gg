CREATE TABLE IF NOT EXISTS visits (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  visitor TEXT NOT NULL,
  ts INTEGER NOT NULL,
  lang TEXT,
  load_ms INTEGER,
  clicked INTEGER NOT NULL DEFAULT 0,
  click_ms INTEGER,
  is_revisit INTEGER NOT NULL DEFAULT 0
);

CREATE INDEX IF NOT EXISTS idx_visits_ts ON visits (ts);
CREATE INDEX IF NOT EXISTS idx_visits_visitor ON visits (visitor);
