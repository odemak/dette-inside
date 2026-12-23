# 019 — Fireplace film drawn at loading

Status: active · Since: 2026-12-15

## Decision

The fireplace's fire is a looping film: 72 frames for its 1.2 s loop, drawn
once behind the loading screen (`scene/fireplace-film.ts`), then shown at 60
frames per second in one canvas. With the `reduceEffects` setting, it
stays on its first frame, which costs no more than no fire.

## Why

The fire is only decoration, yet redrawing its SVG live took about half a
processor core for the whole game. The film looks the same, takes about a
third less (Chromium, desktop) and leaves the GPU almost nothing to do.

## Rejected alternatives

- Removing the goo filter: the flame breaks into separate circles, with no
  processor gain. The cost is redrawing at every frame, not the filter.
- A film at 24 frames per second: three times less processor than the live
  SVG, but visibly less smooth.
- Slowing the live CSS animation with `steps()`: no gain.
- Drawing fewer images, here or for the zoom (017), with `reduceEffects`: the
  setting can change during a run, and playing the images is what is slow, not
  drawing them once.
- Drawing the film later, once the shell shows: more states to handle than a
  boot task.

## Implications

- The frames hold about 39 MB, at 2 pixels per canvas unit on every screen.
- Every particle and cutout must loop in the same time, or the film jumps.
