# Game client

How the client turns player intent into engine commands and presents the
results. For the rules themselves, see [game engine](game-engine.md).

## Flow

```text
player clicks in the scene
→ play action (features/game/play-actions.ts)
→ engine command, submitted by the run (run-actions.ts)
→ accepted Game committed immediately to run state
→ director receives that exact result and its ordered events
→ anim recipes and audio play
```

- The new `Game` is committed before any animation starts. An interrupted
  animation never delays the game, the save or a reload.
- The director is called explicitly with the result of one command. It never
  watches `Game` changes and never stores a copy of `Game`.
- Several cards may move at the same time; events of one command keep their
  order.

## Folders of `features/game/`

| Path                                      | Owns                                                                                                                                                                                                                               |
| ----------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `engine/`                                 | Deterministic rules ([game engine](game-engine.md)).                                                                                                                                                                               |
| `run-state.svelte.ts`, `run-actions.ts`   | The open run: active `Game`, ruleset, launch options; the only place that calls `applyGameCommand`.                                                                                                                                |
| `save-storage.ts`                         | Local persistence of the single run in progress.                                                                                                                                                                                   |
| `play-actions.ts`                         | Scene intents (select a debt, choose a destination, toggle the fridge, end the turn) turned into commands and presentation.                                                                                                        |
| `ui/`                                     | Game interface fixed to the viewport, outside the scene canvas: `Hud.svelte` (logo, score and turn modules, end of turn) as a top row below a 16:10 ratio, or else as a left column from that ratio, near the scene's target zone. |
| `scene/`                                  | Game-world components, calibrated geometry, slot layout and visual slot assignments, local decorative CSS loops.                                                                                                                   |
| `anim/`                                   | Named, cancellable animation recipes.                                                                                                                                                                                              |
| `director.ts`, `director-state.svelte.ts` | Which recipes play for which events, and the temporary state they need.                                                                                                                                                            |
| `audio/`                                  | Game sounds (`game-sounds.ts`): one table from each moment of play to its file, volume and delay.                                                                                                                                  |
| `tutorial/`                               | The guided start (two dialogs); never changes engine rules.                                                                                                                                                                        |

## Scene

- Renders the committed `Game`; positions come from `scene/slot-layout.ts`.
- Slots enter once per scene with a CSS animation from near the end of the
  shell-to-play transition, one after another with the same gap, zone after
  zone (fridge, ceiling, fire, cellar, desk).
- A decorative fire burns in the fireplace (`scene/Fireplace.svelte`), the
  only layers between the background and the slots: rising "gooey" particles
  eroded by rising cutouts. One loop of it is drawn at loading
  (`scene/fireplace-film.ts`) and replayed at 60 frames per second, as
  redrawing it live took half a processor core (decision 019). Its position is
  set by `--fireplace-x` and `--fireplace-floor-y`. The grate and hearth
  (`fire-overlay.svg`) are drawn over it, still under the slots.
- The `reduceEffects` setting ("Réduire les animations") is the only switch for slow
  devices: each costly effect reads it and takes its lighter form at once. It
  stops the fire on a still flame. What is prepared at loading never depends
  on it, so it can change at any time. Measure an effect before adding it
  there: the cards' and slots' shadows, for example, cost next to nothing.
- From the click on a debt, legal zones are highlighted and other slots dimmed;
  legal free slots become clickable once the card is held at the focus
  position.
- Progress gauges render committed `Game` values: each fire debt's burn gauge
  (`FireGauge.svelte`, on its slot's appendages) and the freezing gauge over
  the fridge door (`FridgeGauge.svelte`, in the fridge plane, hidden while the
  door is open or moving). A closing fridge door first waits for the cards
  still flying into the fridge, so none passes through it. A fire gauge stays tucked behind its card until the
  director slides it out after the card lands; when the debt has burnt, the
  gauge shrinks into the card's centre 50 ms before the card departs.
- A click anywhere else than a legal free slot or the fridge control, or the
  Escape key, cancels the selection: the held card flies back to its slot.
  Inactive slots are `aria-disabled` rather than `disabled`, so their clicks
  still reach the scene.
- `Scene.svelte` is the root of the game world. It receives the committed
  `Game` and its ruleset as props, reads director state, and calls play
  actions and the director itself. Zone, slot and card components below it
  receive props only.
- Svelte 5: DOM handles are collected with attachments (`{@attach}`), not
  effects; derived values use `$derived`.
- A component gets a companion `.ts` file only for a contract shared with
  other modules (e.g. the DOM handles used by animations) or a pure scene
  helper.
- Visual slot assignments keep each debt in its rendered slot when neighbours
  leave, and honour the exact slot the player clicked. `Scene.svelte` derives
  them from the `Game` with pure helpers (`scene/slot-assignments.ts`),
  remembering the previous layout for the lifetime of the scene. They contain
  only debt IDs and slot references; the engine, commands and saves ignore
  them. A reload may rearrange cards.

## Animation

- `anim/` recipes are imperative, named and cancellable; each returns a
  `Motion` (`anim/motion.ts`): `cancel()` and a `finished` promise that resolves
  to `'completed'` or `'cancelled'` and never rejects. They may import scene contract
  types but never own markup, layout or the decision to play.
- Animate `transform` and `opacity` only, so the browser can run effects off
  the main thread on low-end devices. Anything else (layout, size) needs a
  measured reason.
- A recipe uses native Web Animations (WAAPI) by default, or anime.js when it
  simplifies the recipe (frame stepping, springs, curved paths). Only `anim/`
  imports anime.js.
- The director decides when and why a recipe runs, from accepted events only.
- Calibrated timings, easings and transforms are part of the visual design:
  change them only on purpose.

### Presenting events

The director presents the events of each accepted command in engine order,
for example the turn update: fridge, fire, cellar, then dealing. It writes
sequences with promises over `Motion`, plus small helpers (`wait`,
`stagger`, a cancellable group), so a sequence reads like its design:

```ts
await placing
await wait(500)
await stagger(event.debts, 80, (debt) => debtGoing(ghostOf(debt)))
```

Player moves are presented at once, so several cards can fly together. A
turn update is presented as one ordered sequence, after the cards still flying
have landed. All timings live in `features/game/presentation-timing.ts`.

- **Zones and slots**: zones resolve one after another, each after a 500 ms
  light change (also before dealing, where the light just goes out), slot by
  slot in the slots' visual order with 240 ms gaps; a player's move keeps
  quick 80 ms gaps. In the fire, a burning debt shows its +1 and a burnt one
  departs; the fridge gauge shows its +1, or fills up before the frozen debts
  depart; cellar cards beat as they gain value, with a rising "+1". A gauge's
  newly filled block (fire or fridge) lands from five times its size.
- **Score**: a departing debt launches particles that fly in an arc to the
  right edge of the HUD score line. They are outside the sequence: they hold
  neither the zone light, the next effects nor input. The displayed score
  rises as they land, and shows `Game` again once the last one has landed.
- **Zone light**: a zone where something happens that the player did not
  directly cause (freezing, burning, a completed ceiling series, cellar debts
  growing) is lit (`resolvingZone`; never the desk). `scene/ZoneSpotlight.svelte`
  dims the room around the zone's outline from
  `assets/images/play-silhouettes.svg`, widened and feathered; only the zones
  drawn there are lit. Each light is drawn once at loading
  (`scene/zone-light-images.ts`), as its filter is too slow to run live on a
  phone (decision 018); only its opacity changes in play. The light fades in before the first zone,
  cross-fades linearly to the next zone in 500 ms (`betweenTurnZones`), stays
  on during the zone and fades out when the presentation ends. A completed
  ceiling series lights the ceiling during the 200 ms pause after its last
  card lands (`afterCeilingSeries`).
- **Layers**: the scene paints back to front in fixed layers (`--layer-*` on
  the room): background, slots, ceiling ropes and clamps (over the ceiling cards), fridge door, fridge
  control, cards in flight, then the zone light on top.
- **Entrance**: slots enter during the end of the shell-to-play transition,
  1 s before it ends; the HUD (and logo) then slides in from the top, or from
  the left as a column, as the slots finish. The HUD's
  size never follows the scene's scale, only the app's breakpoints.
- **Slots**: empty slot frames keep their passive look; only a selected card's
  targets change it. A started ceiling series shows a hint card (value and
  unit in pure white, no background) in its empty slots, inside the frame so it
  follows the frame's look. An empty slot shows one thing at most, fading in
  and out: a forbidding trait's crossed symbol first, else the hint card. A clickable slot shows a pointer; hovering scales
  its card up from the centre or brightens a free legal target.

Until its slot's turn, a value keeps its pre-turn state (`shownBurnProgress`,
`shownFreezeProgress`, `shownDebtValues`), read once from the game before the
command. Player input is blocked during a turn update and while departing
debts are presented (e.g. a completed ceiling series).

Because `Game` is already committed, presentation state deliberately lags
behind it:

- **ghosts**: cards of debts that just left `Game`, rebuilt from event data,
  kept until their departure effect ends;
- **pending cards**: dealt debts already in `Game` but hidden until their
  dealing effect lands. At the end of a turn, after a 1 s pause, each dealt card appears edge-on at the focus position,
  turns face-on around its vertical axis, then flies to the slot the scene assigned to it (the scene
  lends the director a slot locator); the next card follows. The opening hand
  is dealt the same way, 500 ms after the last slot has entered;
- **displayed score**: updated when the score effect reaches the HUD.

Each departing card sends particles to the HUD score (`anim/score-particles.ts`,
in a fixed layer in viewport coordinates); the displayed score rises by the
debt's value as they land, with a heartbeat. Cellar cards beat, one after
another, when they gain value.

Cancelling the group (quitting, skipping) simply clears this state; the scene
then shows the committed `Game`.

### Moving debt cards

A selected card is replaced by a visual twin that travels:

```text
picking   (slot → focus position)
held      (waits at the focus position, floating)
placing   (focus position → destination slot, or back to its slot on cancel)
dealing   (dealt card revealed at the focus position, then sent to its slot)
```

The committed card stays hidden while its twin exists.

## Canvas and screens

- Shell and play scenes share a virtual `1120 × 720` canvas
  (`app/canvas-layout.ts`). Its `720 × 640` target zone (centred, bottom-aligned)
  is always visible; a `720 × 512` safe zone bounds the vertical crop on wide
  screens. Scenes, SVGs and animations use canvas units only.
- The app is laid out down to a `640 × 280` viewport (a small phone held
  landscape, browser bars and tabs included: `--app-min-width` and `--app-min-height`
  in `app/global.css`); below it, the app scrolls. `#app` is pinned to the
  visible area, so the page itself never scrolls. The app frame
  (`.app-frame`, in `App.svelte`) follows the viewport between the scene's
  tallest ratio, 1:1, and its widest, 1120/512 ≈ 2.19:1 (phones are ~2.17:1); beyond, it stays centred and black
  bands fill the rest. Every fixed layer (toolbar, HUD, dialogs) stays inside
  the frame.
- The page behaves as a game, not a document: no rubber-band bounce,
  no zoom of the whole page, and no scrolling from the minimum size up. With
  `viewport-fit=cover` (`index.html`), the installed app fills the screen,
  notch included; the shell content, and the top of the toolbar and bottom of
  the hint bar, keep clear of it with `--safe-*`, the screen's insets. The HUD
  and the toolbar's side ignore it on purpose: iOS reports the same inset on
  both sides, so it would leave a gap on the side without a notch.
- On a touch screen, a pinch zooms the play scene alone, up to twice its size,
  and a drag moves it (`app/scene-zoom.ts`): the HUD, buttons and dialogs stay
  put. It is a CSS transform around the canvas, so scene code ignores it. A
  gesture never counts as a tap; a new visit to the play screen starts unzoomed.
- A touch screen held upright shows a "rotate your phone" screen instead
  (`app/ui/RotateDeviceScreen.svelte`), from CSS alone (orientation and coarse
  pointer media features); the game keeps running behind it. A page cannot
  force the orientation (iOS ignores it, Android only allows it in
  fullscreen), so only the fullscreen button and the installed PWA lock
  it.
- `app/global.css` holds every interface size, at four levels (phones, then
  from 615, 950 and 1300px of height, if wide enough): three text sizes (`--font-size-title`,
  `-subtitle`, `-text`) and three button sizes. Components never define their
  own; those drawn in the scene use canvas units.
- The app opens on a loading screen (`app/ui/LoadingScreen.svelte`) while the
  boot tasks run (`app/boot.ts`), then shows the shell. A boot task is work
  strictly needed before the interface: it handles its own failure, so the
  app always starts.
- The production build works offline after one visit. The service worker
  (`platform/pwa/service-worker.ts`, registered once the shell shows) copies
  every file of the build to the device; `vite.config.ts` gives it the list, so
  a new file needs no declaration. Opening the page loads the latest version
  from the network, or the copy when the network fails or takes over 3 seconds;
  other files come from the copy. A new version is copied in the background and
  replaces the old copy once no page of the game is open, so a run in progress
  keeps its files. The dev server has no service worker.
- The production build sends anonymous statistics
  (`features/stats/stats-api.ts`): the game opened, a run started, a run ended or
  abandoned with its commands, and the first uncaught error. No identifier goes
  with them, and a setting turns them off. The Worker (`server/worker.ts`)
  replays each run to compute its score, then stores one row per event in a D1
  database (`server/stats.sql`); `server/stats-queries.sql` holds the questions to
  ask it. A failed sending is lost, offline ones included.
- The shell-to-play transition zooms the palace facade as a stack of bitmaps,
  drawn by the app from the facade SVG at loading (`app/zoom-bitmaps.ts`):
  the whole facade, then tighter and tighter crops around the window, one
  every `ZOOM_LEVEL_STEP` of zoom (`app/zoom-levels.ts`, 2 by default). Each
  is drawn for the largest canvas the screen can show, so a window later
  made fullscreen stays sharp. The GPU only scales ready bitmaps: the SVG
  itself blurs when scaled and janks when resized at every frame (decision
  017). Edit the SVG only: the bitmaps follow.
- The toolbar has a fullscreen button
  (`platform/pwa/fullscreen.svelte.ts`), which also locks the landscape on
  Android, and on Chromium keeps Escape for the game (held down, it leaves
  fullscreen; elsewhere, a press does). Browsers on iPhone have no fullscreen for a page: there, the button
  explains how to add the game to the home screen instead. It is hidden in the
  installed app.
- The toolbar (`app/ui/AppToolbar.svelte`) holds the sound and settings
  buttons on both screens; a click outside the audio menu closes it
  (`shared/ui/outside-click.ts`, an opt-in attachment, used nowhere else). The shell (`app/ui/ShellScreen.svelte`) shows the
  logo and baseline, the quote, the mode's description, the mode buttons
  (`classic`, `express`; the daily challenge is listed but cannot start), then
  "Play". Its sizes adapt to the screen with a few breakpoints; on
  small screens the quote is hidden and the buttons go down one size. While a run is
  saved, the mode buttons are locked on its mode, and its start date with a
  link to delete it after a confirmation (`app/ui/SaveDeletionDialog.svelte`)
  replaces the description; "Play" resumes it. The shell's footer opens the
  about modal; the rankings, progression and account buttons are hidden until
  V1. On the play screen, the
  settings button opens the pause menu (`app/ui/PauseMenu.svelte`): resume,
  settings (a modal stacked above the menu), save and quit, or abandon
  (after a confirmation, `app/ui/AbandonConfirmDialog.svelte`).
- An error nothing caught (`App.svelte`, window `error` and
  `unhandledrejection`) opens a dialog over everything
  (`app/ui/ErrorDialog.svelte`) whose only way out is a reload: each move is
  already saved, so the run resumes. Error events without an error object (a
  ResizeObserver notice, another origin's script) are ignored.
- When a run ends, once the director has presented its last events, the game-over
  menu (`app/ui/GameOverMenu.svelte`) shows the ending (by `Game.endReason`),
  score and duration. "Replay" starts a new run in the same mode on the play
  screen, without the shell transition: the scene and HUD are keyed by the
  save ID, so they remount, slots enter again and the hand is dealt.
- Settings are saved on this device (`features/settings/`): read at startup,
  rewritten on every change. Volumes stay live in `platform/audio`'s
  `audioState`; the settings feature only loads and persists them, and a
  corrupt stored field falls back to its default alone.
- Opening a freezing fridge (closed, progress above 0) first asks for
  confirmation (`features/game/ui/FridgeConfirmDialog.svelte`, opened from
  `requestFridgeDoorToggle` through `play-state`), unless the
  `confirmFridgeOpening` setting is off; "don't ask again" turns it off.
- Each trait's pictogram comes in three versions (`scene/debt-trait-icons.ts`):
  the colour shield worn over a trait card's top-right corner (with a red inner
  border), the plain symbol beside its description, and the crossed-out symbol
  in the free slots of the zone it forbids while its card is selected, so the
  player sees why they stay off.
- While a trait card is held, or focused by a keyboard player who could pick
  it, the hint bar describes its trait
  ("Charge lourde – Cette dette ne peut pas aller au plafond"), unless the
  `showTraitHints` setting is off.

## Keyboard

- The arrows move the focus, and so do Z Q S D, by physical position
  (`KeyboardEvent.code`, `scene/scene-keyboard.ts`): W A S D on QWERTY. Only
  the arrows are shown. Space and Enter press the focused target like a click.
- Where an arrow leads follows one rule (`scene/scene-navigation.ts`): the
  closest slot on screen on that side, among those that can take the focus.
  There is no map of the room, so the moves follow the layout by themselves,
  and an arrow does nothing only when nothing lies that way.
- The focus targets are the slot buttons only. Without a held card, the desk
  and cellar cards; with one, the free legal slots. Inactive slots are out of
  the Tab order (`tabindex="-1"`), and each slot has an accessible name
  ("Bureau, dette de 3 milliards, ignifugée").
- F opens or closes the fridge, whatever has the focus; its door button never
  takes part in the keyboard navigation.
- In a dialog, the arrows move the focus like Tab (`app/dialog-keyboard.ts`); a
  slider keeps left and right for its value.
- The last input decides the player's kind (`playState.isUsingKeyboard`): a
  key press makes a keyboard player, a pointer press a mouse player. A
  keyboard player starts each turn on the desk's first card, once the deal has
  landed; a mouse player starts with no focus. Otherwise, the first arrow,
  Space or Enter focuses the desk's first card (the cellar's when the desk is
  empty); with nothing focused and the turn allowed to end, Space and Enter end
  it instead. A slot that has become inactive counts as nothing focused.
  A keyboard pick moves the focus to the first legal slot (fridge, ceiling,
  fire, then cellar); a keyboard placement moves it to the desk's next card,
  or nowhere. No automatic focus ever lands on a button outside a dialog.
  Mouse actions move no focus.
- A focused control outside the slots (a "?" button, toolbar, HUD) keeps its
  own Space and Enter.
- A held cellar card can also go to another free cellar slot: the director
  flies it there and the scene reassigns its slot, with no engine command
  (the engine keeps no slots).
- Escape is handled by the app (`handleEscape`), from the most local layer out:
  put the selected card back, close the topmost dialog (a tutorial dialog
  moves on, as its button does), let go of the slot focused from the keyboard
  (Enter can then end the turn), or open the pause menu.
- Under a dialog, the rest of the page is `inert` (`App.svelte`): Tab, clicks
  and keys never reach the scene or the toolbar behind it.
- For a keyboard player only, a hint bar
  (`features/game/ui/KeyboardHints.svelte`) shows the actions a key does
  right now (moving with the arrows goes without saying), unless the
  `showKeyboardHints` setting is off.
  They share one line, one block each, with the handled card's trait.
- Every focusable element shows the same focus ring (`--color-focus`, global
  `:focus-visible`); a focused slot draws it on its lifted card or frame.

## In-game help

- While help is on, each zone shows its name (`scene/ZoneHeader.svelte`), then a "?" button
  that opens its explanation (`zone-help.ts`, numbers
  read from the ruleset; `ui/ZoneHelpDialog.svelte`). Flat zones anchor their header with `flatZoneHeaderLayouts`; the
  fridge and cellar headers sit inside their zone to follow its perspective.
  The toolbar's "?" toggle shows or hides these headers for the session
  (`playState.isZoneHelpShown`, not a setting): hidden by default.
- Keys are drawn with `shared/ui/Kbd.svelte` in the hint bar.
- The tutorial (`tutorial/`) guides a run of any mode while `showTutorial` is
  on: two dialogs in a row once the opening hand is dealt (the concepts, then
  where to find help, which also shows the zones' "?" buttons); the last one
  turns the setting off.
- The HUD's advisor (`advisor.ts`, `ui/AdvisorModule.svelte`) shows one short
  hint when a rule applies: ordered, pure rules on the game and the player's
  idle time. Once shown, a hint stays while its rule applies, however active
  the player is, and goes once acted on (the fridge opened, the turn ended, a
  card selected). Its white card slides out from behind the HUD's panel, in both
  shapes, and never resizes it. Its close button silences every hint until
  the next turn; the `showAdvice` setting turns them off.
- A disabled button (`shared/ui/Button.svelte`) looks faded, but stays opaque,
  so a busy background never shows through it.
- Small dialogs share `shared/ui/Dialog.svelte`: title, content, actions, and
  the focus on the first action.

## Audio

- `platform/audio/audio.ts` plays short effects through the Web Audio API on
  the effects channel, reading `audioState` volume and mute at play time. The
  context is created and every sound decoded by a boot task, behind the
  loading screen; the first click or key press only starts it (browsers
  require a gesture). Failures are silent. Each sound can be heard after a
  delay, timed from the request: it starts sooner by the output latency the
  browser reports (about 30 ms on speakers, 170 ms on Bluetooth earbuds), as
  far as the delay allows. A sound due at once cannot make up that latency. A
  negative delay skips the file's first milliseconds instead. `playTone`
  synthesises a short mallet note.
- `features/game/audio/game-sounds.ts` maps each moment of play (`GameSound`)
  to a file, a volume, a delay and an optional pitch variation; the director
  plays them inside the sequence that presents each event, so a skipped
  presentation skips its sounds too. A card placed in a zone, returned to its
  slot, or dealt to the desk after its flip, is timed from its landing
  (`debtCardMove.landingTime`), so a negative delay plays the impact slightly
  early. Moments that share one spec share its tuning. The ending's sounds
  (`victory` or `defeat`, and `ending-band` as the band slides in) fade out
  when the player leaves the game-over menu.
- The score is a synthesised xylophone, turned off for now (volume 0): each
  time the HUD figure changes (as a particle lands) it plays the next note of
  a pentatonic scale. The climb carries across every zone of one command and
  starts over with the next command that scores, so a ceiling series plays the
  first four notes.
- `app/app-sounds.ts` holds the interface sounds: a click for any button press
  (but scene slots, the fridge door and the HUD, which have game sounds), and
  a dialog opening, played only when no click opened it (that click already
  sounded).
- These tables are the only places to edit when a sound changes.
- In development only, `app/dev/SoundPanel.svelte` adds a discreet ♪ button in
  the bottom-left corner. Its panel lists every sound (moments that share a
  spec on a single row) with a play button and text fields for volume and
  delay, which edit the tables in memory for live tuning. Nothing is saved:
  "Copier" copies the values to carry over into the tables. Production builds
  leave the panel out (`import.meta.env.DEV`).
