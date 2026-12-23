# 016 — Promise-based event presentation

Status: active · Since: 2026-11-27

## Decision

The director presents the events of an accepted command sequentially, in
engine order, with async functions awaiting `Motion` values and small helpers
(`wait`, `stagger`, a cancellable group). Presentation state may lag behind
`Game` through ghosts (departed debts, from event data), pending cards (hidden
until they arrive) and a displayed score.

## Why

The effects themselves are simple; ordering, waits, stagger and timing the
score update are the difficulty. Promises keep sequences readable, need no
extra concept, and leave recipes independent of any library.

## Rejected alternatives

- anime.js timelines in the director: more power (labels, speed control) but
  recipes must expose their animations and the director would depend on the
  library.
- Starting every effect at once (previous behaviour): cannot express waits
  or the turn-update order.
- Copying `Game` into presentation state: two sources of truth (decision 007).

## Implications

Skipping or quitting cancels the group and clears presentation state; the
scene then renders the committed `Game`. Player input during a turn-update
presentation is blocked, as the product spec requires.

Score particles are the one effect outside sequences: launched when a card
departs, they hold neither the sequence, the zone light nor input, and the
displayed score catches up with `Game` once the last one lands. Awaiting them
(previous behaviour) stretched every departure and zone light for no reason.

The zone glow was a CSS `filter` on the zone placement, then a `box-shadow`;
both were dropped for the silhouette spotlight alone. Do not filter a
3D-transformed placement: it re-rasterises the plane and blurs card text.
