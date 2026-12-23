/**
 * Timings of the director's sequences, in milliseconds.
 *
 * A player's move gets quick feedback; a turn update is a calmer moment, so its
 * zones resolve one after another with slower gaps and a breath between them.
 */
export const presentationTiming = {
  /** Gap between departures answering a player's move (completed ceiling series). */
  moveDepartureGap: 80,
  /** Same start-to-start gap for every slot of every zone in a turn update. */
  turnSlotGap: 240,
  /**
   * Light change before each zone of a turn update (always before dealing): the
   * first light fades in, then each change cross-fades two zone lights.
   */
  betweenTurnZones: 500,
  /** Duration of a cellar card's heartbeat. */
  cellarBeat: 700,
  /** Wait between the card completing a ceiling series and its departures. */
  afterCeilingSeries: 200,
  /** Wait between the last slot entering and the opening deal. */
  afterSceneEntrance: 500,
  /** A burnt debt's gauge starts shrinking this long before its card departs. */
  gaugeLead: 50,
} as const
