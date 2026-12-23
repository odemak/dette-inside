# 013 — Enforce conventions with tooling

Status: active · Since: 2026-11-27

## Decision

ESLint (with typescript-eslint and eslint-plugin-svelte) and Prettier are the
source of truth for formatting and for mechanical architecture rules: engine
imports and globals, feature → app ban, engine entry point, anime.js
confinement. `npm run verify` is the gate.

## Why

Prose rules are forgotten by people and agents; a failing check explains
itself.

## Rejected alternatives

- dependency-cruiser: more setup than ESLint patterns need here.
- A separate CI: the deployment runs `npm run verify` ([022](022-deployment.md)).

## Implications

When a convention can become a lint rule or test, prefer that over a written
rule. Never weaken a rule to make a change pass without approval.
