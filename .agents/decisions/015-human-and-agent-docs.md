# 015 — Human and agent documentation

Status: active · Since: 2026-11-27

## Decision

`README.md` and `docs/` are complete for a human contributor. Agent-only
material lives in `AGENTS.md` files, the `CLAUDE.md` adapters and `.agents/`
(decisions, backlog, maintainer preferences, future skills in
`.agents/skills/`). Nothing is written twice:
agent files link to human docs. Agents keep human docs up to date.

## Why

Deleting every agent file must leave a workable project; duplication drifts.

## Rejected alternatives

- ADRs in `docs/` as the reference for current rules: superseded records got
  read as current.
- One long architecture document mixing rules, roadmap and decisions.

## Implications

A rule contributors need goes in `docs/`; history, rejected options and agent
behaviour go in agent files.
