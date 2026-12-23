# Agent notes — scene

Read `docs/game-client.md` and decisions 007, 008, 009 and 012 before editing
here or in `anim/`.

- Coordinates, transforms, easings, delays and durations are hand-calibrated.
  Never change one as a side effect; flag it if a refactor would.
- The scene renders the committed `Game`; it never validates rules.
