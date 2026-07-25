import type { AccommodationType, BudgetTier } from "../schema";

export type AccommodationMeta = {
  key: AccommodationType;
  label: string;
  blurb: string;
  icon: string;
  /** Budget tiers at which this type is realistic (spec §5 step 6). */
  tiers: BudgetTier[];
};

// The tier column is the "affordable-at-tier" half of the step 6 filter:
//   shown = budget.tier ∈ type.tiers  AND  type ∈ destination.accommodationAvailable
export const ACCOMMODATION_TYPES: AccommodationMeta[] = [
  {
    key: "hostel",
    label: "Hostels",
    blurb: "Dorms and privates, social, cheapest bed",
    icon: "◱",
    tiers: ["lean"],
  },
  {
    key: "guesthouse",
    label: "Guesthouses & B&Bs",
    blurb: "Small, family-run, breakfast included",
    icon: "◲",
    tiers: ["lean", "comfort"],
  },
  {
    key: "apartment",
    label: "Apartments",
    blurb: "Your own space, kitchen, good for longer stays",
    icon: "▢",
    tiers: ["lean", "comfort", "elevated"],
  },
  {
    key: "hotel",
    label: "Hotels (3–4 star)",
    blurb: "Reliable, central, full service",
    icon: "▤",
    tiers: ["comfort", "elevated"],
  },
  {
    key: "boutique",
    label: "Boutique stays",
    blurb: "Design-led, characterful, small rooms count",
    icon: "◈",
    tiers: ["comfort", "elevated", "luxury"],
  },
  {
    key: "lodge",
    label: "Lodges",
    blurb: "Nature-forward, remote, often all-inclusive",
    icon: "⌂",
    tiers: ["elevated", "luxury"],
  },
  {
    key: "resort",
    label: "Resorts",
    blurb: "Grounds, pools, dining on site",
    icon: "▦",
    tiers: ["elevated", "luxury"],
  },
  {
    key: "villa",
    label: "Private villas",
    blurb: "Whole houses, staff, space to spread out",
    icon: "▧",
    tiers: ["luxury"],
  },
];

export const ACCOMMODATION_META: Record<AccommodationType, AccommodationMeta> =
  Object.fromEntries(
    ACCOMMODATION_TYPES.map((a) => [a.key, a]),
  ) as Record<AccommodationType, AccommodationMeta>;

export function accommodationLabel(key: AccommodationType): string {
  return ACCOMMODATION_META[key]?.label ?? key;
}

/** Does this type make sense at this budget tier? */
export function affordableAtTier(
  key: AccommodationType,
  tier: BudgetTier,
): boolean {
  return ACCOMMODATION_META[key]?.tiers.includes(tier) ?? false;
}
