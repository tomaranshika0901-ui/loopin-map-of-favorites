export const DISTANCE_OPTIONS = [0.5, 1, 3, 5, 10] as const;
export const DEFAULT_MAX_KM = 10;

export type PriceFilter = "Any" | "Free" | "Paid";
export type ExploreFilterState = {
  price: PriceFilter;
  maxKm: number;
  availableToday: boolean;
};

export const DEFAULT_EXPLORE_FILTERS: ExploreFilterState = {
  price: "Any",
  maxKm: DEFAULT_MAX_KM,
  availableToday: false,
};

export const formatDistance = (distance: number) => (distance < 1 ? "500 m" : `${distance} km`);

export function describeEmptyResults({
  category,
  price,
  maxKm,
  query = "",
  availableToday = false,
}: {
  category: string;
  price: PriceFilter;
  maxKm: number;
  query?: string;
  availableToday?: boolean;
}) {
  const qualities = [
    price === "Any" ? "" : price.toLowerCase(),
    category === "All" ? "" : category,
  ].filter(Boolean);
  const itemDescription = qualities.length ? `${qualities.join(" ")} items` : "items";
  const searchDescription = query.trim() ? ` matching “${query.trim()}”` : "";
  const availabilityDescription = availableToday ? " available today" : "";
  return `No ${itemDescription}${searchDescription} within ${formatDistance(maxKm)}${availabilityDescription}`;
}
