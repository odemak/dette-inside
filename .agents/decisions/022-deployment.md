# 022 — Deployment from the `prod` branch

Status: active · Since: 2026-12-23

## Decision

Cloudflare builds and publishes the game when `prod` changes, through its own
GitHub connection. `prod` only receives pull requests merged from `main`. The
build runs `npm run verify` first. The beta is open to anyone with the link, and
search engines are asked to leave it out.

## Why

Publishing stays a deliberate act, and one service does it all: no other CI tool,
no deployment secret to store.

## Rejected alternatives

- Publishing every push to `main`: unfinished work would go online.
- An access lock on the beta: testers would need an email code, for a game with
  no account and no personal data.

## Implications

Never push to `prod` directly. Browser tests stay a manual step before merging.
When the beta ends, remove `noindex` from `public/_headers`.
