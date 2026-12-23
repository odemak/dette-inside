# 010 — Shell-to-play zoom by layout animation

Status: superseded by 017 · Since: 2026-11-22 · Origin: ADR 0008, ADR 0009

## Decision

Shell and play use independent animations inside the clipped canvas. The
palace facade is an SVG `<img>` whose `top/left/width/height` animate from
`0, 0, 1120, 720` to `-53856, -55440, 112000, 72000` (scale 1 → 100 around
`(560, 544)`). Shutters keep their calibrated CSS transform. Constants live in
`ShellToPlayTransition.svelte` and `app/global.css`.

## Why

A CSS `scale` rasterizes the SVG and blurs during the zoom.

## Rejected alternatives

- CSS transform scale of the facade: visibly blurry.
- Runtime calibration UI or timing state.

## Implications

Costs more paint than a transform. Profile on low-end devices; supersede if
it janks.
