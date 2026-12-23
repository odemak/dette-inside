# 020 — Interface sizes by breakpoint

Status: active · Since: 2026-12-16

## Decision

`app/global.css` holds three text sizes and three button sizes, at four
levels. The HUD uses them and has two shapes: a left column from a 16:10 ratio,
a centred top row below.

## Why

Zoomed with the scene, the HUD had odd sizes next to the fixed-size interface.

## Rejected alternatives

- A zoom following the scene, or a script switch for small screens.
- More sizes, or exceptions per screen size: impossible to follow.
- Insetting the HUD for the notch: iOS reports it on both sides.

## Implications

- The HUD may overlap the scene, logo or toolbar on some windows: ask the
  maintainer before treating one.
- One accepted exception: under 360px of height, the HUD and the game-over menu
  tighten their spacing, or they would be cut.
