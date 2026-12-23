# Agent instructions — Dette Inside

`README.md` and `docs/` describe how the project works and the rules every
contributor follows; they are the source of truth. This file and `.agents/`
only add what an agent needs on top. Never duplicate a human-doc rule here.

## Read

1. `README.md`, then the `docs/` files relevant to the task (the README table
   says which).
2. `.agents/decisions/index.md`, then the decisions listed for the area you
   touch. They hold rejected approaches: never reintroduce one without saying
   so explicitly.
3. Game rules: `../obsi-dette-inside/gameplay/rules.md` (French). Read it
   before interpreting or changing rules. If it is not accessible, say so;
   engine tests are the executable specification. Report any mismatch
   between the two instead of choosing silently.
4. `.agents/refactor-backlog.md`: known places where code does not yet match
   `docs/`. Do not copy those patterns.
5. `.agents/preferences-agent-svelte.md`: the maintainer's working and style
   preferences (French). Project rules win on conflict.
6. Before editing `src/features/game/engine/` or `src/features/game/scene/`
   (or `anim/`), read the `AGENTS.md` in that folder. Some tools load it
   automatically, others do not.

## Never — stop and ask

- Commit, push, change Git history or refs, publish, deploy, release.
- Install, upgrade or remove a dependency without approval of the exact
  command.
- Touch external data, accounts, databases or cloud resources; send any
  external communication.
- Rename, move, delete or reformat files outside the requested scope
  (placeholders included, see decision 014).
- Weaken a lint rule, a type or a test to make a change pass.
- Edit `src/generated/`.

When an action is not clearly allowed, treat it as forbidden and ask.

## Must

- **Plan first when structure changes.** If a slice creates, moves or renames
  files, or changes an exported API, list the files with their names and roles
  and wait for approval before editing.
- One slice at a time; never start the next one unasked.
- Start each slice from a clean working tree. If it is not clean, tell the
  maintainer and suggest committing or stashing first; proceed anyway only if
  they say so, and keep the new changes easy to separate.
- Follow `docs/contributing.md`; run `npm run verify` and fix what it reports.
- Keep human docs true: update `README.md` / `docs/` in the same slice when
  behaviour, structure, scripts or conventions change. A rule a human
  contributor needs goes in `docs/`, never only in agent files.
- When the maintainer accepts a durable technical decision, add it to
  `.agents/decisions/` (template in the index). When one supersedes another,
  move the old file to `archive/` and update the index in the same slice.
- Update `.agents/refactor-backlog.md` when a gap is closed or found.
- If the request conflicts with `docs/`, a decision or this file, stop, quote
  both and ask. Do not silently bend either.
- Report: what changed, the files, the verification result, assumptions and
  trade-offs, and a suggested Conventional Commit message.

## Prefer

- Imitate an existing file of the same role and name it in your plan.
- Ask about a name rather than guess.
- Turn a recurring correction into a lint rule or test; propose it.
- Propose amendments to these instructions in chat; edit them only after
  approval. Keep this file short.
