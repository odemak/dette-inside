# 009 — Virtual scene canvas

Status: active · Since: 2026-11-21 · Origin: ADR 0007

## Decision

Shell and play share a `1120 × 720` virtual canvas, a `720 × 640` target zone
(centred, bottom-aligned) and a `720 × 560` safe zone. The target is fitted
first; scaling grows to cover the width but never crops the safe zone.

## Why

Shared coordinates make the shell-to-play transition seamless and keep
calibrated SVG positions stable.

## Rejected alternatives

- Ratio breakpoint tables with a side info banner (former vault study,
  800 × 640 zone): replaced by this continuous fit.

## Implications

Children never adapt their own coordinates to the viewport; only the canvas
frame is mapped.
