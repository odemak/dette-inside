-- Ready-made questions, to paste one at a time in the console of the D1 database
-- (Cloudflare dashboard). Hours are in UTC.

-- Per day: openings, runs started, finished and abandoned.
SELECT substr(hour, 1, 10) AS day,
  sum(type = 'open') AS openings,
  sum(type = 'start') AS started,
  sum(type = 'end' AND data ->> 'reason' <> 'abandoned') AS finished,
  sum(type = 'end' AND data ->> 'reason' = 'abandoned') AS abandoned,
  sum(type = 'error') AS errors
FROM events GROUP BY day ORDER BY day DESC;

-- Devices, and share of openings from the installed app.
SELECT data ->> 'device' AS device, count(*) AS openings,
  round(100.0 * sum(data ->> 'isInstalled') / count(*), 1) AS installed_percent
FROM events WHERE type = 'open' GROUP BY device;

-- Per mode and ending: runs, average score, turns and minutes, best score.
SELECT data ->> 'mode' AS mode, data ->> 'reason' AS reason, count(*) AS runs,
  round(avg(data ->> 'score')) AS average_score, max(data ->> 'score') AS best_score,
  round(avg(data ->> 'turns'), 1) AS average_turns,
  round(avg(data ->> 'minutes'), 1) AS average_minutes
FROM events WHERE type = 'end' GROUP BY mode, reason ORDER BY mode, runs DESC;

-- The turn runs are lost on.
SELECT data ->> 'mode' AS mode, data ->> 'turns' AS turn, count(*) AS runs
FROM events WHERE type = 'end' AND data ->> 'reason' = 'blocked'
GROUP BY mode, turn ORDER BY mode, turn;

-- Errors, most frequent first.
SELECT data ->> 'message' AS message, count(*) AS times, max(hour) AS last_seen
FROM events WHERE type = 'error' GROUP BY message ORDER BY times DESC LIMIT 20;
