# 017 — Shell-to-play zoom by bitmap levels

Status: active · Since: 2026-12-07 · Replaces: 010

## Decision

The shell-to-play facade zooms as a stack of bitmaps, all scaled together
by one CSS `scale` (×100 around `(560, 544)`). At loading, the app draws
the facade SVG into canvases (`app/zoom-bitmaps.ts`): the whole facade, then
ever tighter crops around the window, one per `ZOOM_LEVEL_STEP` of zoom
(`app/zoom-levels.ts`). Each is drawn at the largest canvas the screen can
show, whatever the window's size. A level shows from the zoom where the
screen needs all its pixels; its opacity step shares the zoom's timing.
Without the bitmaps, the SVG itself zooms with the same `scale`.

## Why

The zoom must be sharp and smooth, low-end devices included. Bitmaps are
ready textures: the GPU only moves them. Drawn by the browser from the SVG,
they match it, and the SVG stays the single source. Compared with the SVG
redrawn at each zoom, they stay close to it in Chromium, WebKit and Firefox.

## Rejected alternatives

- Layout zoom of the SVG (010): sharp, but redraws 931 paths at every frame.
  It janked on an iPhone and fell to about 4 frames per second in Firefox.
- `scale` on the SVG: as smooth, and free in memory, but visibly blurred or
  pixelated on large screens, most of all in Safari. Kept as the fallback.
- Bitmaps exported from a design tool: a second source, rendered by another
  engine.
- An animation library: it computes values, the browser's raster cost stays.

The second-long freeze once blamed on the facade came from the zone lights
(018).

## Implications

- The levels hold memory for the whole session: 6 bitmaps with a step of 2,
  from some 50 MB on a small phone to several hundred on a large, dense
  screen. Raise the step to trade sharpness for memory.
- Safari draws a composited layer at its layout size, then stretches it,
  whatever the transforms around it. Lay such an element out at its pixel
  size and scale it down (levels, shutters), and keep 3D and animations off
  the still shell, or the facade blurs.
- The build rewrites CSS values (`2800ms` becomes `2.8s`): never parse a CSS
  duration in code; read it from the running animation. An end-to-end test
  plays the transition in the production build.
- Any new boot task goes in `app/boot.ts`, behind the loading screen.
