import { isDayTrip, type Plan } from "@/features/trips/utils/trip.ts";

export type SetupStep = {
  id: "visit" | "people" | "stay" | "bookings";
  path: string;
  title: string;
  intro: string;
};

export const setupSteps: SetupStep[] = [
  {
    id: "visit",
    path: "/welcome",
    title: "When are you going?",
    intro: "A few quick questions to fill in your plan. You can change the answers any time.",
  },
  {
    id: "people",
    path: "/welcome/people",
    title: "Who's going?",
    intro: "So we only suggest rides you can all go on together.",
  },
  {
    id: "stay",
    path: "/welcome/stay",
    title: "Hotel and tickets",
    intro: "These decide how early you can get in, and which parks you can visit.",
  },
  {
    id: "bookings",
    path: "/welcome/bookings",
    title: "Anything booked?",
    intro: "We'll keep these safe and plan around them. You can add more later.",
  },
];

const parkStep = {
  title: "Which parks?",
  intro: "So we only suggest what you can get to.",
};

export const stepsFor = (plan: Pick<Plan, "dates">): SetupStep[] =>
  isDayTrip(plan)
    ? setupSteps.map((step) => (step.id === "stay" ? { ...step, ...parkStep } : step))
    : setupSteps;
