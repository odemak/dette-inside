# Contributing

## Workflow

- Work in small, reviewable slices: one coherent change, then review.
- Do not add speculative abstractions, dependencies or UI.
- Do not rename, move or reformat files outside the change.
- Before submitting, run `npm run verify`, and `npm run test:e2e` when the
  change affects what the player sees.
- Commit messages follow [Conventional Commits](https://www.conventionalcommits.org/)
  (`feat(engine): …`, `refactor(scene): …`).
- Dependency changes are their own slice and include the lockfile.
- Keep the documentation in `README.md` and `docs/` true in the same change
  that makes it false.

## Code conventions

Formatting is Prettier's job; architecture boundaries are ESLint's. Beyond
that:

- Strict TypeScript with explicit domain types. Prefer discriminated unions
  and string-literal unions to `enum`.
- Models and pure helpers contain no DOM, HTTP, persistence or reactive state.
- Names are specific to their owner (`run-state`, not `state`; no generic
  `game-*` prefix — see the [glossary](glossary.md)).
- A leading `_` marks an intentionally unused parameter; it does not mean
  private. Unexported module members are already private.
- Svelte 5: derive values with `$derived`; reserve `$effect` for side effects
  outside Svelte (DOM, timers), never to copy state into other state.
- Brand colours and typefaces are global CSS variables in `app/global.css`
  (`--color-blue`, `--color-red`, `--color-white`, `--font-numbers`,
  `--font-letters`); use them rather than raw values.
- Generated files in `src/generated/` are never edited.
- Comment non-trivial code with intent, invariants, lifecycle or caller
  context. Do not restate names or comment trivial code.
- Engine changes come with deterministic tests (fixed seeds and rulesets).

## Recipes

### Add an engine command

1. Add its name and a new, unused code to `cmd` in `engine/commands.ts`, and
   its tuple to `GameCommand`. Never reuse or change an existing code.
2. Handle it in `applyGameCommand`; return explicit error codes for rejected
   intent.
3. Add the events it emits to `engine/events.ts`.
4. Test acceptance, rejection and replay.
5. Expose an intent in `play-actions.ts`; present its events in the director.
6. A command that changes replay behaviour of existing saves needs a new major
   ruleset version.

### Add a ruleset version

1. Add `server/rulesets/<x>-<y>-<z>.json`; never edit a published file
   (until the beta, `0-0-0.json` is edited in place).
2. Point `manifest.json` `defaultVersion` to it if new games should use it.
3. Run `npm run verify` (the build validates the ruleset).

### Add an animation

1. Give the scene component the DOM handles the effect needs (scene contract).
2. Write a named recipe in `anim/` returning a `Motion`. Animate `transform`
   and `opacity` only; use WAAPI by default, anime.js when it simplifies.
3. Call it from the director for the relevant event, inside the sequence that
   presents that event; never from the engine and never by watching `Game`.
4. If the effect concerns a debt that left `Game` or must appear later, use a
   ghost or a pending card in director state, never a copy of `Game`.

### Add a feature

1. Create `features/<name>/` with the files it needs from the
   [file roles](code-organization.md#file-roles-and-names).
2. Wire screens or modals from `app/`.
3. Document it here or in `docs/` if contributors need to know it.
