/** Bump when a rule changes, so a stored recommendation can be traced to the rules behind it. */
export const RULE_VERSION = "2027-01-02.3";

/**
 * The planner's opinions. Scores are in "minute equivalents": a favourite worth 30 is
 * worth queueing 30 extra minutes for. These numbers are meant to be argued with.
 */
export const defaultConfig = {
  weights: {
    favourite: 30,
    /** On the wish list for this trip. Used instead of the favourite points, never on top. */
    wished: 45,
    /** On the wish list for today, or left over from an earlier day. */
    wishedToday: 55,
    /** Takes points off a wish per minute its queue is longer than usual, so a better time can come. */
    wishedMinuteOverUsual: -1,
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
    /** In the land they were last in. */
    sameArea: 8,
    /** In the other park from the one they were last in. */
    otherPark: -20,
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
  /** Used only to keep clear of a booking when the real figures are unknown. Never shown. */
  allowance: { walkMinutes: 15, rideMinutes: 10, performanceMinutes: 30, mealMinutes: 40 },
  /** How long before it starts each kind can be suggested, and what it is worth against a ride. */
  performances: {
    show: { fromMinutes: 30, untilMinutes: 10, score: -10 },
    parade: { fromMinutes: 30, untilMinutes: 5, score: 40 },
    fireworks: { fromMinutes: 60, untilMinutes: 5, score: 50 },
  },
  lastShowOfTheDay: 20,
  /** Paris times when a meal can be suggested. */
  meals: {
    lunch: { from: "11:45", until: "14:00" },
    dinner: { from: "18:00", until: "20:30" },
  },
  mealScore: 30,
  /** A meal eaten or booked this close to the usual times counts as that meal. */
  mealMarginMinutes: 60,
};
export type PlannerConfig = typeof defaultConfig;
