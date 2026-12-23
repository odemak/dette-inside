# 006 — Offline-first PWA and save synchronization

Status: active · Since: 2026-11-19 · Origin: ADR 0002

## Decision

The app is a static build (no SSR) that runs fully offline once installed.
The active save is persisted locally and restored after reload. From V1,
finished saves stay local until the server confirms receipt, with retries when
connectivity returns.

## Why

The game must be playable anywhere, and no result may be lost.

## Rejected alternatives

- SSR or online-only play.
- A service worker library: one short file does the job, without a dependency.
- Activating a new version at once: an open page would lose its files.
- Deleting a finished save after a send attempt instead of a confirmation.

## Implications

A service worker, local save storage and, in V1, a durable sync queue.
