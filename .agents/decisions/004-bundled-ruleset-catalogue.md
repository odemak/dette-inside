# 004 — Bundled ruleset catalogue

Status: active · Since: 2026-11-27 · Replaces: ADR 0001 (distribution part)

## Decision

Every published ruleset is generated from `server/rulesets/` into the client
bundle at build time. Rule updates reach installed PWAs through the normal app
update. The client has no remote ruleset download and no ruleset cache in
local storage.

## Why

A static, offline-first PWA already caches its bundle; shipping all immutable
versions (a few KB) keeps old saves replayable after an update with no extra
mechanism. Deploying a static build is fast enough for balance patches.

## Rejected alternatives

- Remote download of new rulesets + local-storage cache, with a manifest of
  "lines": more code, more failure modes, little gain for a five-month
  project.
- A public static JSON file: a second editable source.
- Embedding only the default version: an update would orphan saves started
  with an older version.

## Implications

`server/rulesets/` is the only editable source. The terms "family" and
"line" are retired: a version is just `major.minor.patch`. Bundling is not
anti-cheat; the server validates (see 005).
