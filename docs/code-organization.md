# Code organization

## Layout

```text
src/
  app/          application shell: screens, navigation, modals, canvas
    dev/        development-only tools (e.g. the sound panel), left out of builds
  features/     product capabilities, one folder each (game, rulesets, settings…)
  platform/     wrappers around browser capabilities (storage, audio, i18n, PWA, HTTP)
  shared/       code reused by unrelated features (e.g. `shared/ui/Button.svelte`)
  assets/       imported images and sounds
  generated/    build output, never edited by hand (git-ignored)
server/         canonical rulesets and the Cloudflare Worker that stores the statistics
scripts/        Node-only tools (generators, CLI); not part of the client bundle
saves/          example save files
```

The tree is created ahead of implementation: placeholder files mark where
planned code belongs. Keep them; fill them when the feature arrives.

## Dependency direction

```text
app  →  features  →  platform, shared
              ↘  features/game/engine (pure, imports nothing outside itself)
```

- A feature never imports `app/`. When a feature action must also change the
  screen or open a modal, the orchestration lives in an `app/` action.
- Features may import each other's public files when one genuinely depends on
  the other (e.g. `game` uses `rulesets`).
- Outside `engine/`, import the engine only through `features/game/engine`
  (its `index.ts`).
- Only `features/game/anim/` imports the animation library.

ESLint enforces these rules (`npm run lint`).

## Feature-first

A feature owns its model, state, actions, adapters and UI. Do not create
global `models`, `states`, `controllers` or `services` folders, and do not use
`shared/` as a default location.

## File roles and names

Files and folders use `kebab-case`; Svelte components use `PascalCase`.

| Role                                                                           | Name                       | Example                                     |
| ------------------------------------------------------------------------------ | -------------------------- | ------------------------------------------- |
| Main model and pure helpers of a feature                                       | `feature/<feature>.ts`     | `features/rulesets/rulesets.ts`             |
| Additional submodel, only when needed                                          | `feature/models/<name>.ts` | —                                           |
| Shared reactive state only (Svelte runes)                                      | `<name>-state.svelte.ts`   | `features/game/run-state.svelte.ts`         |
| User-facing actions that coordinate state and services (not an MVC controller) | `<name>-actions.ts`        | `features/game/play-actions.ts`             |
| HTTP boundary                                                                  | `<feature>-api.ts`         | `features/auth/auth-api.ts`                 |
| Persistence: storage keys and stored formats                                   | `<feature>-storage.ts`     | `features/game/save-storage.ts`             |
| Browser storage primitives                                                     | `platform/storage/`        | `platform/storage/storage.ts`               |
| Feature UI                                                                     | `feature/ui/<Name>.svelte` | `features/settings/ui/SettingsModal.svelte` |
| Tests, next to the tested file                                                 | `<name>.test.ts`           | `features/game/engine/engine.test.ts`       |

Game-specific folders are described in [game client](game-client.md) and
[game engine](game-engine.md).

## Where does it go?

Ask in order:

1. Must the server replay or certify it? → `features/game/engine/`.
2. Does it own the open run or its local save? → `features/game/run-*` or `save-storage.ts`.
3. Does it draw or position the game world? → `features/game/scene/`.
4. Is it a named, cancellable visual effect? → `features/game/anim/`.
5. Does it decide which effects play for engine events? → `features/game/director*`.
6. Does it map a game event to a sound? → `features/game/audio/`, using `platform/audio`.
7. Is it a screen, a modal or navigation? → `app/`.
8. Is it another product capability? → its own feature.
9. Is it a browser capability? → `platform/`.

## Components

Svelte components render and handle interaction. Logic that serves only one
component may live in its feature; game rules never live in components.
