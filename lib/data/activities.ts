import type { ActivityCategory } from "../schema";

export type ActivityCategoryMeta = {
  key: ActivityCategory;
  label: string;
  blurb: string;
  icon: string; // single glyph, kept flat per the design direction
};

// Category cards for step 7. Only categories present in at least one
// selected destination are shown (spec §5 step 7).
export const ACTIVITY_CATEGORIES: ActivityCategoryMeta[] = [
  { key: "culture", label: "Culture & cities", blurb: "Neighbourhoods, markets, local life", icon: "◑" },
  { key: "food_wine", label: "Food & wine", blurb: "Tables worth the trip, tastings, cooking", icon: "◍" },
  { key: "history", label: "History & ruins", blurb: "Old towns, sites, the long story", icon: "▲" },
  { key: "art", label: "Art & design", blurb: "Museums, galleries, architecture", icon: "◆" },
  { key: "nature", label: "Nature & hiking", blurb: "Trails, parks, time outdoors", icon: "❧" },
  { key: "wildlife", label: "Wildlife", blurb: "Safari, birding, marine life", icon: "❦" },
  { key: "beach", label: "Beaches & coast", blurb: "Sand, swimming, slow shorelines", icon: "≈" },
  { key: "adventure", label: "Adventure", blurb: "Climbing, rafting, diving, altitude", icon: "✦" },
  { key: "nightlife", label: "Nightlife", blurb: "Bars, music, late tables", icon: "◐" },
  { key: "wellness", label: "Wellness", blurb: "Thermal baths, yoga, quiet resets", icon: "○" },
  { key: "scenic", label: "Scenic & road", blurb: "Drives, viewpoints, rail journeys", icon: "◇" },
  { key: "shopping", label: "Markets & shopping", blurb: "Artisans, design shops, souvenirs", icon: "▣" },
];

export const ACTIVITY_META: Record<ActivityCategory, ActivityCategoryMeta> =
  Object.fromEntries(ACTIVITY_CATEGORIES.map((c) => [c.key, c])) as Record<
    ActivityCategory,
    ActivityCategoryMeta
  >;

export function activityLabel(key: ActivityCategory): string {
  return ACTIVITY_META[key]?.label ?? key;
}
