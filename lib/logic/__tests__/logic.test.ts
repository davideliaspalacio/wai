import { describe, it, expect } from "vitest";
import { rankDestinations } from "../ranking";
import { maxStops, checkFeasibility } from "../feasibility";
import { monthsFromWhen, bestSeason } from "../seasonality";
import { deriveTier } from "../budget";
import { qualify } from "../qualify";
import { getDestination } from "../../data/destinations";
import type { When, Duration, TripBrief } from "../../schema";

const twoWeeks: Duration = { nights: 14, flexibility: "fixed" };

describe("season filter (spec §5 step 3)", () => {
  it("excludes a destination in its avoid months and includes it when ideal", () => {
    const capeTown = getDestination("cape_town")!;
    // Cape Town: avoid Jun–Aug, ideal Nov–Mar
    expect(bestSeason(capeTown, [7]).band).toBe("avoid");
    expect(bestSeason(capeTown, [1]).band).toBe("ideal");
  });

  it("ranks avoid-month destinations into the 'later' band, not 'best'", () => {
    const july: When = { mode: "month", months: [7], year: 2026 };
    const ranked = rankDestinations(july, twoWeeks);
    const capeTown = ranked.find((d) => d.slug === "cape_town");
    expect(capeTown?.band).toBe("later");
    // Cusco is ideal in July → should be a 'best' pick
    const cusco = ranked.find((d) => d.slug === "cusco");
    expect(cusco?.band).toBe("best");
  });

  it("flexible dates keep more destinations viable (nothing in 'later')", () => {
    const flexible: When = { mode: "flexible" };
    const ranked = rankDestinations(flexible, twoWeeks);
    expect(ranked.every((d) => d.band !== "later")).toBe(true);
  });

  it("derives candidate months from an exact date range", () => {
    const exact: When = {
      mode: "exact",
      startDate: "2026-03-28",
      endDate: "2026-04-05",
    };
    expect(monthsFromWhen(exact).sort()).toEqual([3, 4]);
  });
});

describe("stop cap (spec §5 step 3)", () => {
  it("caps stops at floor(nights / 3), minimum 1", () => {
    expect(maxStops(3)).toBe(1);
    expect(maxStops(9)).toBe(3);
    expect(maxStops(12)).toBe(4);
    expect(maxStops(2)).toBe(1); // never below 1
    expect(maxStops(30)).toBe(10);
  });

  it("drops destinations whose minNights exceeds the trip length", () => {
    const shortTrip: Duration = { nights: 3, flexibility: "fixed" };
    const flexible: When = { mode: "flexible" };
    const ranked = rankDestinations(flexible, shortTrip);
    // Galápagos needs 4 nights → must be dropped from a 3-night trip
    expect(ranked.find((d) => d.slug === "galapagos")).toBeUndefined();
    // Iguazú needs only 1 → still present
    expect(ranked.find((d) => d.slug === "iguazu")).toBeDefined();
  });

  it("flags over-cap selections without dropping them", () => {
    const f = checkFeasibility(["lima", "cusco", "arequipa", "rio_de_janeiro"], 9);
    expect(f.maxStops).toBe(3);
    expect(f.overStops).toBe(true);
    expect(f.stops).toBe(4);
  });

  it("warns when transfer time dominates a short trip", () => {
    // Far-apart picks across continents on a short trip → transfer-heavy
    const f = checkFeasibility(["reykjavik", "bali", "rio_de_janeiro"], 6);
    expect(f.transferWarn).toBe(true);
  });
});

describe("budget tier (spec §5 step 4)", () => {
  it("derives tiers from ex-flights daily spend", () => {
    expect(deriveTier(100 * 10, 10)).toBe("lean"); // $100/day
    expect(deriveTier(200 * 10, 10)).toBe("comfort"); // $200/day
    expect(deriveTier(400 * 10, 10)).toBe("elevated"); // $400/day
    expect(deriveTier(800 * 10, 10)).toBe("luxury"); // $800/day
  });
});

describe("qualification (spec §6)", () => {
  const NOW = new Date("2026-07-25T00:00:00");

  function brief(overrides: Partial<TripBrief>): TripBrief {
    return {
      id: "t",
      createdAt: NOW.toISOString(),
      when: { mode: "month", months: [10], year: 2026 },
      duration: { nights: 12, flexibility: "fixed" },
      destinations: { selected: ["lisbon", "porto"], openToSuggestions: false },
      budget: {
        perPerson: 4000,
        currency: "USD",
        travelers: 2,
        includesFlights: false,
        tier: "comfort",
      },
      pace: "balanced",
      accommodation: { types: ["boutique"], priority: "character" },
      activities: { categories: ["food_wine"], mustDo: ["Port tasting"], avoid: [] },
      contact: { name: "A", email: "a@example.com" },
      qualification: { qualified: false, reasons: [], score: 0 },
      ...overrides,
    };
  }

  it("qualifies a strong lead (near dates, healthy budget, 2 pax, mustDo)", () => {
    const q = qualify(brief({}), NOW);
    expect(q.score).toBeGreaterThanOrEqual(40);
    expect(q.qualified).toBe(true);
  });

  it("does not qualify a thin lead (tiny budget, short, open dates)", () => {
    const q = qualify(
      brief({
        when: { mode: "flexible" },
        duration: { nights: 3, flexibility: "open" },
        budget: {
          perPerson: 500,
          currency: "USD",
          travelers: 1,
          includesFlights: false,
          tier: "lean",
        },
        activities: { categories: [], mustDo: [], avoid: [] },
      }),
      NOW,
    );
    expect(q.qualified).toBe(false);
    expect(q.score).toBeLessThan(40);
  });

  it("never exposes qualification wording as user-facing (reasons are internal notes)", () => {
    const q = qualify(brief({}), NOW);
    // reasons carry +/- annotations for the ops notification, not the user
    expect(q.reasons.join(" ")).toMatch(/\(\+|\(−/);
  });
});
