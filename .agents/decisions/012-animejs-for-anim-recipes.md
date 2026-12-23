# 012 — Animation engines in recipes

Status: active · Since: 2026-11-27 (revised the same day)

## Decision

Recipes in `features/game/anim/` use native Web Animations (WAAPI) by default
and anime.js v4 when it simplifies a recipe: stepped values such as the fridge
door frames, springs (converted to CSS `linear()` easings), curved paths.
Only `anim/` imports anime.js. Effects animate `transform` and `opacity` only,
unless a measurement justifies otherwise. Every recipe returns a `Motion`.

## Why

Interpolation is not the hard part: WAAPI and CSS already do it, off the main
thread for `transform` and `opacity`. anime.js removes hand-written loops and
offers easing helpers, at about 12 KB gzip.

## Rejected alternatives

- Migrating the calibrated card moves to anime.js: no simplification; its JS
  engine runs on the main thread, and its WAAPI wrapper commits styles on
  cancel (the float offset would stick to a flying card).
- anime.js timelines for orchestration: recipes would have to expose their
  internal animations; see decision 016.
- Dropping anime.js: possible (CSS `steps()` for the door), kept for springs and
  paths. The `Motion` contract keeps the choice reversible per recipe.
- anime.js as a fix for the blurry shell zoom: the blur comes from browser
  rasterization of scaled layers, not from the animation library.

## Implications

`anim/motion.ts` adapts both engines to `Motion` (`groupAnimations`,
`animeMotion`).
