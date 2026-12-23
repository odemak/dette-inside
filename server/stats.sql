-- Anonymous statistics. One row per event, its fields in `data` as JSON (see `worker.ts`).
-- `hour` is all the time kept: enough for trends, too coarse to single out a visit.
CREATE TABLE IF NOT EXISTS events (
  id INTEGER PRIMARY KEY,
  hour TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:00Z', 'now')),
  type TEXT NOT NULL,
  data TEXT NOT NULL
);
