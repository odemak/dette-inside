# Decisions

Active technical decisions, with the approaches they rejected. Current rules
are described in `docs/`; these files explain **why** and what not to
reintroduce. Superseded decisions move to `archive/` in the same change that
supersedes them, so every file listed here is in force.

| #                                             | Decision                          | Read before touching             |
| --------------------------------------------- | --------------------------------- | -------------------------------- |
| [001](001-portable-engine-boundary.md)        | Portable engine boundary          | `engine/`, imports of the engine |
| [002](002-engine-command-protocol.md)         | Command protocol and events       | commands, events, saves          |
| [003](003-deterministic-initialization.md)    | Deterministic initialization      | random, game creation            |
| [004](004-bundled-ruleset-catalogue.md)       | Bundled ruleset catalogue         | rulesets, PWA updates            |
| [005](005-ruleset-and-save-validation.md)     | Validation layers                 | rulesets, saves, server          |
| [006](006-offline-first-pwa-and-save-sync.md) | Offline-first PWA and sync        | PWA, saves, sync                 |
| [007](007-commit-then-present.md)             | Commit then present               | run, director, anim              |
| [008](008-scene-slot-assignments.md)          | Scene slot assignments            | scene slots                      |
| [009](009-virtual-scene-canvas.md)            | Virtual scene canvas              | layout, responsive               |
| [011](011-vocabulary-shell-play-game.md)      | Vocabulary shell / play / game    | any naming                       |
| [012](012-animejs-for-anim-recipes.md)        | Animation engines in recipes      | `anim/`                          |
| [013](013-lint-enforced-conventions.md)       | Tooling enforces conventions      | lint, Prettier                   |
| [014](014-pre-created-scaffold.md)            | Pre-created scaffold              | placeholders                     |
| [015](015-human-and-agent-docs.md)            | Human vs agent docs               | any documentation                |
| [016](016-promise-based-presentation.md)      | Promise-based event presentation  | director, animations             |
| [017](017-shell-to-play-bitmap-levels.md)     | Shell-to-play bitmap levels       | shell transition, boot           |
| [018](018-zone-lights-drawn-at-loading.md)    | Zone lights drawn at loading      | zone light, filters, boot        |
| [019](019-fireplace-film.md)                  | Fireplace film drawn at loading   | fireplace, boot                  |
| [020](020-interface-sizes-by-breakpoint.md)   | Interface sizes by breakpoint     | text, buttons, HUD, responsive   |
| [021](021-anonymous-statistics.md)            | Anonymous statistics              | statistics, Worker, privacy      |
| [022](022-deployment.md)                      | Deployment from the `prod` branch | deployment, Cloudflare, branches |

## Template

```md
# NNN — Title

Status: active · Since: YYYY-MM-DD · Replaces: NNN (if any)

## Decision

## Why

## Rejected alternatives

## Implications
```

Add a decision only for durable choices that are costly to reverse or that an
agent might otherwise undo. Implementation details belong in code comments or
`docs/`.
