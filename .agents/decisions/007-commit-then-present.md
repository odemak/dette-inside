# 007 — Commit the game, then present its events

Status: active · Since: 2026-11-26 · Origin: ADR 0010, ADR 0012

## Decision

An accepted command updates the run's `Game` immediately. The director then
receives that exact result and plays anim recipes and audio in event order.
Scene owns DOM and geometry; `anim/` owns named cancellable recipes; the
director owns the policy (which recipe, when). Presentation state holds only
UI data (selection, active motions, locks), never a `Game` or a copy of
zones, score or debts.

## Why

Recovery and saves never wait for animations; one owner per datum.

## Rejected alternatives

- Delaying the commit until animations end: reloads mid-animation lose state.
- A reactive presentation snapshot of `Game`: two sources of truth.
- All animation inside components: impossible to sequence turn cascades.
- A generic `presenter` / `game-actions` naming: replaced by run, play
  actions and director.

## Implications

Visual state may lag behind `Game` on purpose (a landing card stays hidden).
The director's per-card phase is stored once (in its reactive state); its
private map only holds DOM handles and running motions.
