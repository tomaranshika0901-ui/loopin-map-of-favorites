export type JourneyRole = "borrower" | "owner";
export type JourneyPanel = "pickup" | "return" | "refund" | "rating" | "problem";
export const PROBLEM_OPTIONS = [
  "Item damaged",
  "Not returned",
  "Not as described",
  "Owner didn't show up",
] as const;
export const RATING_TAGS = ["On time", "As described", "Friendly", "Clean"] as const;
export type ConditionEvidence = { confirmed: boolean; photos: string[] };
export type JourneyRating = { stars: number; tags: string[]; comment: string };
export type BookingJourney = {
  pickupPhotos: string[];
  returns: Record<JourneyRole, ConditionEvidence>;
  refundedAt: string | null;
  ratings: Partial<Record<JourneyRole, JourneyRating>>;
  problem: {
    reason: (typeof PROBLEM_OPTIONS)[number];
    description: string;
    photos: string[];
    resolved: boolean;
  } | null;
};
export const emptyJourney = (): BookingJourney => ({
  pickupPhotos: [],
  returns: { borrower: { confirmed: false, photos: [] }, owner: { confirmed: false, photos: [] } },
  refundedAt: null,
  ratings: {},
  problem: null,
});
export type JourneyEvent =
  | { type: "pickup"; photos: string[] }
  | { type: "return"; role: JourneyRole; photos: string[] }
  | { type: "refund"; date: string }
  | { type: "rate"; role: JourneyRole; rating: JourneyRating }
  | {
      type: "report";
      reason: (typeof PROBLEM_OPTIONS)[number];
      description: string;
      photos: string[];
    }
  | { type: "resolve" };
export function bothReturned(journey: BookingJourney) {
  return journey.returns.borrower.confirmed && journey.returns.owner.confirmed;
}
export function depositOnHold(journey: BookingJourney) {
  return journey.problem !== null && !journey.problem.resolved;
}
export function transitionJourney(
  journey: BookingJourney,
  event: JourneyEvent,
): { journey: BookingJourney; error?: string } {
  switch (event.type) {
    case "pickup":
      return { journey: { ...journey, pickupPhotos: event.photos } };
    case "return":
      if (!event.photos.length) return { journey, error: "Add at least 1 condition photo." };
      return {
        journey: {
          ...journey,
          returns: { ...journey.returns, [event.role]: { confirmed: true, photos: event.photos } },
        },
      };
    case "refund":
      if (depositOnHold(journey))
        return { journey, error: "Deposit is on hold until this is resolved." };
      if (!bothReturned(journey))
        return { journey, error: "Both sides must confirm the return first." };
      return { journey: { ...journey, refundedAt: event.date } };
    case "rate":
      if (!bothReturned(journey)) return { journey, error: "Confirm the return before rating." };
      if (!Number.isInteger(event.rating.stars) || event.rating.stars < 1 || event.rating.stars > 5)
        return { journey, error: "Choose 1–5 stars." };
      return {
        journey: { ...journey, ratings: { ...journey.ratings, [event.role]: event.rating } },
      };
    case "report":
      if (!event.description.trim()) return { journey, error: "Describe what happened." };
      return {
        journey: {
          ...journey,
          problem: {
            reason: event.reason,
            description: event.description.trim(),
            photos: event.photos,
            resolved: false,
          },
          refundedAt: null,
        },
      };
    case "resolve":
      return {
        journey: {
          ...journey,
          problem: journey.problem ? { ...journey.problem, resolved: true } : null,
        },
      };
  }
}
