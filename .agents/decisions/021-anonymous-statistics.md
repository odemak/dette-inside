# 021 — Anonymous statistics

Status: active · Since: 2026-12-23

## Decision

The game sends four events (opened, run started, run ended, error) to a
Cloudflare Worker, which stores them in a D1 database hosted in the EU. A run's
end carries its seed and commands; the Worker replays it and keeps the engine's
score. No cookie, no identifier (not even the save's), no stored IP address, and
only the hour is kept. A setting, on by default, turns the sending off.

## Why

The beta needs to know whether people play, and balancing needs real games:
simulated players do not play like humans.

## Rejected alternatives

- Third-party analytics (Google Analytics and the like): intrusive.
- Workers Analytics Engine: data kept three months, no room for the commands.
- An anonymous player identifier: it would count people, but it tracks them.

## Implications

Openings are counted, not people. Once the beta is out, every rule change needs a
new ruleset version, or the stored games no longer replay.
