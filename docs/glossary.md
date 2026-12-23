# Glossary

| Term        | Meaning                                                                                                                                                                       |
| ----------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `Game`      | The complete deterministic state of one playable run. The word _game_ is reserved for this model and the `features/game` folder; never use `game-*` as a generic file prefix. |
| engine      | Pure code that creates, transforms and replays a `Game` (`features/game/engine/`).                                                                                            |
| command     | A compact, replayable player input accepted by the engine.                                                                                                                    |
| event       | A derived engine outcome returned with each accepted command, used for presentation; never persisted.                                                                         |
| ruleset     | An immutable, versioned game definition (values, capacities, durations…).                                                                                                     |
| save        | Seed, exact ruleset version and command log of one run; never derived state.                                                                                                  |
| mode        | The rules variant of a run (`classic`, `express`); stored in `Game` and the save. The daily challenge will be an express run on a shared seed.                                |
| run         | The client lifecycle around an open `Game`: active game, ruleset, launch options, local save.                                                                                 |
| shell       | The home screen (outside the palace).                                                                                                                                         |
| play        | The game screen (inside the room). `shell-to-play` is the transition between them.                                                                                            |
| scene       | The rendered game world: room, zones, slots, cards, props.                                                                                                                    |
| slot        | A rendered place for one card in a zone. Slots are visual; the engine only knows zones.                                                                                       |
| trait       | A placement constraint dealt with some debts (`antifreeze`, `fireproof`, `fragile`, `urgent`); each forbids one zone.                                                         |
| anim recipe | A named, cancellable imperative visual effect (`features/game/anim/`).                                                                                                        |
| director    | Client code that turns the events of one accepted command into animations and audio.                                                                                          |
| ghost       | A card shown for a debt that already left `Game`, until its departure effect ends.                                                                                            |
| hint card   | An outline-only card in an empty slot showing the value it requires (a started ceiling series).                                                                               |
| canvas      | The shared virtual `1120 × 720` coordinate space of shell and play scenes.                                                                                                    |

## Zones

| Code      | Vault (French) | Role                                                     |
| --------- | -------------- | -------------------------------------------------------- |
| `desk`    | bureau         | Receives dealt debts.                                    |
| `fire`    | feu / cheminée | Burns a debt after `value × turnsPerValue` turns.        |
| `fridge`  | frigo          | Freezes its content after N consecutive closed turns.    |
| `ceiling` | plafond        | Clears a series of equal-value debts.                    |
| `cellar`  | cave           | Stores debts that grow each turn and can be moved again. |
