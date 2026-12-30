/** Bump when a rule changes, so a stored recommendation can be traced to the rules behind it. */
export const RULE_VERSION = "2026-12-30.2";

/**
 * The planner's opinions. Scores are in "minute equivalents": a favourite worth 30 is
 * worth queueing 30 extra minutes for. These numbers are meant to be argued with.
 */
export const defaultConfig = {
  weights: {
    favourite: 30,
    disliked: -30,
    /** Per minute of queueing. */
    waitMinute: -1,
    /** Per minute people usually queue for it, so a popular ride is worth a longer wait. */
    usualWaitMinute: 0.5,
    /** Per minute walking to the activity. */
    walkMinute: -1,
    /** Multiplies the walking cost when the party is tired. */
    tiredWalkMultiplier: 2,
    /** Outdoors while rain is due. */
    rainExposure: -25,
    /** Already done today. */
    repeat: -40,
  },
  /** Outdoor activities finishing this close to forecast rain count as exposed: forecasts drift. */
  rainMarginMinutes: 15,
  waitsStaleAfterMinutes: 5,
  weatherStaleAfterMinutes: 30,
  /** With nothing suitable, head to the booking if spare time is at or below this; else rest. */
  headToCommitmentWithinMinutes: 30,
  /** A booking stays "next" this long after its start, so running late does not hide it. */
  lateGraceMinutes: 15,
  breakMinutes: 15,
};
export type PlannerConfig = typeof defaultConfig;
