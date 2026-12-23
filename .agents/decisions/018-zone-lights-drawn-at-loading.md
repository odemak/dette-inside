# 018 — Zone lights drawn at loading

Status: active · Since: 2026-12-15

## Decision

Each zone light is drawn once at loading, from its SVG, into a 1120 × 720
canvas (`scene/zone-light-images.ts`). In play, only the canvas's opacity
changes. All the lights stay mounted, invisible when off. Without the
canvases, the SVG is shown instead.

## Why

Drawn live, the light's mask, dilation and blur covered the whole scene and
took about 650 ms on an iPhone, twice during the shell-to-play transition:
this froze it for more than a second. Drawn at loading, the four take some
20 to 40 ms there, and the transition no longer freezes.

## Rejected alternatives

- Live SVG filters: the freeze above.
- Mounting the lights after the transition: moves the freeze into the game.
- Hiding or unmounting the lights that are off: more code for a doubtful
  gain, now that they are plain images.

## Implications

- The four canvases hold about 13 MB. One pixel per canvas unit is enough for
  a feathered edge; a light with sharp details would need more.
- Never put a full-scene SVG or CSS filter in the scene without measuring it
  on a phone.
