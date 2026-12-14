import { describe, expect, it } from "vitest";
import { products, SWATCH_HEX, TAILORING_TIERS } from "../data/products.js";
import { colorThemes, colorsIn, getQuestionFlow } from "../data/quizConfig.js";
import { rentals } from "../data/rentals.js";
import {
  buildResultSummary,
  describeSize,
  getFitSignals,
  getRecommendations,
  getRentalRecommendations,
  quizCatalogIds,
  rentalDates,
  rentalPieces,
  rentalTotal,
  getSizeEstimate,
  inferLength,
  inferLikelySize,
  isLowConfidence,
  parseHeight,
  parseJacket,
  recommendTailoring,
  shirtRange,
  sizeList,
  waistRange,
} from "./recommendation.js";

const baseAnswers = {
  occasion: "wedding",
  feel: "balanced",
  measurementKnowledge: "yes",
  measurements: { jacket: "40", waist: "34", heightFeet: "5", heightInches: "10" },
  wearIntent: "rewear",
  tailoring: "bundle",
  budget: "250-400",
};

describe("fit issue screens", () => {
  it("counts pants answers alongside jacket answers", () => {
    const signals = getFitSignals({ fitIssues: ["runsLong"], pantsFit: ["seatThighs", "none"] });
    expect(signals.has("runsLong")).toBe(true);
    expect(signals.has("seatThighs")).toBe(true);
    expect(signals.has("none")).toBe(false);
  });
});

describe("quiz routing", () => {
  it("asks only Occasion, Fit, Colors, Material, and Budget, whatever was answered", () => {
    const short = ["occasion", "feel", "colors", "material", "budget"];
    expect(getQuestionFlow({})).toEqual(short);
    expect(getQuestionFlow({ measurementKnowledge: "yes" })).toEqual(short);
    expect(getQuestionFlow({ mode: "rent", measurementKnowledge: "no" })).toEqual(short);
  });
});


describe("rentals", () => {
  const rentAnswers = {
    mode: "rent",
    occasion: "formal",
    feel: "balanced",
    measurementKnowledge: "yes",
    measurements: { jacket: "40", waist: "34" },
    pieces: 6,
    rentalBudget: "150-200",
  };

  it("prices each look with the pieces in the rental package", () => {
    const look = { price: 139.99 };
    const pieces = rentalPieces(rentAnswers);
    expect(pieces.map((piece) => piece.id)).toEqual(["shirt", "neckwear", "vest", "shoes"]);
    expect(rentalTotal(look, pieces)).toBe(229.99);
    expect(rentalPieces({ pieces: 2 })).toEqual([]);
    expect(rentalPieces({ pieces: 9 }).map((piece) => piece.id)).toEqual([
      "shirt", "neckwear", "vest", "shoes", "pocketsilk", "cufflinks", "suspenders",
    ]);
  });

  it("keeps in-budget looks first once pieces are added", () => {
    const results = getRentalRecommendations(rentAnswers);
    const firstMiss = results.findIndex((look) => !look.inBudget);
    expect(results[0].inBudget).toBe(true);
    expect(results[0].total).toBeLessThanOrEqual(200);
    if (firstMiss >= 0) expect(results.slice(firstMiss).every((look) => !look.inBudget)).toBe(true);
  });

  it("favors a tuxedo over a suit for black tie", () => {
    const [best] = getRentalRecommendations({ ...rentAnswers, rentalBudget: "flexible" });
    expect(best.type).not.toBe("suit");
  });

  it("does not explain a rental match with a budget the shopper picked", () => {
    const results = getRentalRecommendations(rentAnswers);
    expect(results.budgetMiss).toBeNull();
    for (const look of results) {
      expect(look.evidence.join(" ")).not.toMatch(/budget/i);
      expect(look.tradeoffs.join(" ")).not.toMatch(/budget/i);
    }
  });

  it("works out ready and return dates, and flags events that are too soon", () => {
    const today = new Date(2026, 9, 26);
    const dates = rentalDates("2026-11-14", today);
    expect(dates.ready).toEqual(new Date(2026, 10, 11));
    expect(dates.returnBy).toEqual(new Date(2026, 10, 15));
    expect(dates.tooSoon).toBe(false);
    expect(rentalDates("2026-10-28", today).tooSoon).toBe(true);
    expect(rentalDates("2026-10-20", today).past).toBe(true);
  });
});

describe("usual sizes with more than one pick", () => {
  it("reads single values and lists the same way", () => {
    expect(sizeList("L")).toEqual(["L"]);
    expect(sizeList(["M", "L"])).toEqual(["M", "L"]);
    expect(sizeList(undefined)).toEqual([]);
    expect(sizeList([])).toEqual([]);
  });

  it("shows the range the shopper picked", () => {
    expect(shirtRange(["L", "M"])).toBe("M–L");
    expect(shirtRange("L")).toBe("L");
    expect(waistRange(["34", "32"])).toBe("32–34");
    expect(shirtRange([])).toBeNull();
  });

  it("estimates from the largest shirt and waist picked", () => {
    const estimate = getSizeEstimate({
      measurementKnowledge: "no",
      height: "regular",
      everydaySizes: { shirt: ["M", "L"], waist: ["32", "34"] },
    });
    expect(estimate.jacket).toBe("42R");
    expect(estimate.pants).toBe("34W");
  });
});

describe("tailoring suggestion on results", () => {
  it("drops the suggestion when the shopper picks No, just the suit", () => {
    expect(buildResultSummary({ ...baseAnswers, tailoring: "skip" }).tailoring).toBeNull();
  });

  it("keeps a suggestion when the shopper wants tailoring suggested", () => {
    expect(buildResultSummary({ ...baseAnswers, tailoring: "consider" }).tailoring).toMatchObject({ id: expect.any(String) });
  });
});

describe("tailoring tiers", () => {
  it("adds up the real alteration prices", () => {
    expect(TAILORING_TIERS.map((tier) => tier.price)).toEqual([55, 115, 199]);
  });
});

describe("fit confidence", () => {
  it("flags multiple fit issues for measurement help", () => {
    expect(isLowConfidence({
      measurementKnowledge: "no",
      fitIssues: ["broadShoulders", "seatThighs"],
      height: "regular",
    })).toBe(true);
  });

  it("does not overstate risk when standard sizes usually work", () => {
    expect(isLowConfidence({
      measurementKnowledge: "no",
      fitIssues: ["none"],
      height: "regular",
    })).toBe(false);
  });

  it("turns a known jacket size into a length-aware starting point", () => {
    expect(inferLikelySize(baseAnswers)).toBe("40R jacket, 34 waist pants");
  });

  it("shifts the length when sleeves and jackets usually run long or short", () => {
    const estimate = { measurementKnowledge: "no", height: "regular" };
    expect(inferLength({ ...estimate, fitIssues: ["runsLong"] })).toBe("S");
    expect(inferLength({ ...estimate, fitIssues: ["runsShort"] })).toBe("L");
    expect(inferLikelySize({ ...estimate, fitIssues: ["runsShort"] })).toContain("Long (L) length");
  });
});

describe("fit signals", () => {
  const estimate = {
    occasion: "work",
    feel: "balanced",
    measurementKnowledge: "no",
    height: "regular",
    wearIntent: "rewear",
    tailoring: "consider",
    budget: "flexible",
  };

  it("reads an athletic or fuller build from entered measurements", () => {
    expect(getFitSignals({ measurements: { jacket: "42", waist: "32" } }).has("athleticBuild")).toBe(true);
    expect(getFitSignals({ measurements: { jacket: "42", waist: "39" } }).has("fullerMidsection")).toBe(true);
    expect(getFitSignals({ measurements: { jacket: "42", waist: "36" } }).size).toBe(0);
  });

  it("keeps classic cuts out of the top match for an athletic build", () => {
    const [best] = getRecommendations({ ...estimate, fitIssues: ["athleticBuild"] });
    expect(best.fit).not.toBe("roomy");
    expect(best.evidence.join(" ")).toMatch(/waist/);
    expect(recommendTailoring({ fitIssues: ["athleticBuild"] }).id).toBe("signature");
  });

  it("moves classic cuts up for a fuller midsection", () => {
    // Suits that meet more answers still lead; the signal lifts roomier cuts among the rest.
    const fuller = getRecommendations({ ...estimate, fitIssues: ["fullerMidsection"] });
    const passed = (item) => item.badge.checks.filter((check) => check.pass).length;
    const roomy = fuller.filter((item) => item.fit === "roomy");
    const sameChecks = fuller.filter((item) => item.badge.tier === roomy[0].badge.tier && passed(item) === passed(roomy[0]));
    expect(sameChecks[0].fit).toBe("roomy");
  });

  it("favors room or stretch when pants are tight through the hips and thighs", () => {
    const [best] = getRecommendations({ ...estimate, pantsFit: ["seatThighs"] });
    expect(best.fit === "roomy" || best.stretch).toBe(true);
    expect(best.evidence.join(" ")).toMatch(/hips and thighs/);
  });

  it("keeps the jacket-button signal on fit and sends pants pinch to a waist let-out", () => {
    expect(recommendTailoring({ pantsFit: ["waistPinch"] }).id).toBe("signature");
    expect(recommendTailoring({ pantsFit: ["waistPinch"] }).because).toMatch(/waistband feels tight/);
    expect(recommendTailoring({ fitIssues: ["fullerMidsection"] }).because).toMatch(/jackets pull at the button/);
    const [best] = getRecommendations({ ...estimate, pantsFit: ["waistPinch"] });
    expect(best.fit).not.toBe("roomy");
  });

  it("hems pants for pants that run long or short without changing the jacket length", () => {
    expect(recommendTailoring({ pantsFit: ["pantsLong"] }).id).toBe("essentials");
    expect(recommendTailoring({ pantsFit: ["pantsShort"] }).because).toMatch(/longer inseam/);
    expect(inferLength({ ...estimate, pantsFit: ["pantsLong"] })).toBe(inferLength(estimate));
    expect(inferLength({ ...estimate, pantsFit: ["pantsShort"] })).toBe(inferLength(estimate));
  });

  it("changes the recommendation order compared with standard sizes", () => {
    const standard = getRecommendations({ ...estimate, fitIssues: ["none"] }).map((item) => item.id);
    const fuller = getRecommendations({ ...estimate, fitIssues: ["fullerMidsection"] }).map((item) => item.id);
    expect(fuller).not.toEqual(standard);
  });
});

describe("recommendations", () => {
  it("prioritizes a relevant match and explains the choice", () => {
    const [best] = getRecommendations(baseAnswers);
    expect(best.formality).toContain("wedding");
    expect(best.fit).toBe("balanced");
    expect(best.evidence.length).toBeGreaterThanOrEqual(3);
    expect(best.evidence).toContain(best.occasionNotes.wedding);
    expect(best.evidence.some((reason) => reason.includes("$250–$400 budget"))).toBe(true);
    expect(best.bundlePrice).toBe(best.price + 85);
  });

  it("splits the size into jacket and pants for the product card", () => {
    expect(getSizeEstimate(baseAnswers)).toEqual({ jacket: "40R", pants: "34W", length: "Regular", lengthCode: "R" });
  });

  it("estimates from the largest jacket and pant size when more than one is picked", () => {
    expect(getSizeEstimate({
      height: 70,
      measurements: { chest: ["40", "42"], waist: ["34", "36"], jacket: "42" },
    })).toMatchObject({ jacket: "42R", pants: "36W", lengthCode: "R" });
  });

  it("leads with a pink suit when the shopper picks light and soft", () => {
    const ranked = getRecommendations({ ...baseAnswers, colors: { prefer: ["lightSoft"] } });
    expect(ranked[0].colorKey).toBe("pink");
    // Light and soft is pink or white. A suit counts if any of its colors is one of them,
    // since the results card opens on that color.
    const soft = (product) => [product.colorKey, ...(product.variants ?? []).map((item) => item.colorKey)]
      .some((key) => key === "pink" || key === "white");
    for (const tier of ["best", "good", "partial"]) {
      const group = ranked.filter((product) => product.badge.tier === tier);
      const firstOther = group.findIndex((product) => !soft(product));
      if (firstOther >= 0) expect(group.slice(firstOther).some(soft)).toBe(false);
    }
    expect(ranked.colorMiss).toBeNull();
    const ids = quizCatalogIds({ ...baseAnswers, colors: { prefer: ["lightSoft"] } });
    expect(ids).toContain("tommy-hilfiger-modern-fit-linen-suit-tmw-3bm9");
    expect(ids).not.toContain("modern-fit-suit-16");
  });

  it("leads a rental with white when the shopper picks light and soft", () => {
    const ranked = getRentalRecommendations({ mode: "rent", occasion: "wedding", colors: { prefer: ["lightSoft"] } });
    expect(ranked[0].colorKey).toBe("white");
  });

  it("keeps jacket and pant length when height is entered in inches", () => {
    expect(inferLength({ height: 66, measurements: { jacket: "40", waist: "34" } })).toBe("S");
    expect(getSizeEstimate({
      measurementKnowledge: "some",
      height: 70,
      measurements: { chest: "40", jacket: "40" },
      everydaySizes: { waist: "32" },
    })).toMatchObject({ jacket: "40R", pants: "32W", length: "Regular", lengthCode: "R" });
    expect(getSizeEstimate({
      measurementKnowledge: "some",
      height: 74,
      everydaySizes: { shirt: "L" },
    })).toMatchObject({ jacket: "42L", pants: "36W", length: "Long", lengthCode: "L" });
  });

  it("always gives a jacket and a pants size from everyday sizes", () => {
    expect(getSizeEstimate({
      measurementKnowledge: "no",
      height: "short",
      everydaySizes: { shirt: "L", waist: "36" },
    })).toEqual({ jacket: "42S", pants: "36W", length: "Short", lengthCode: "S" });
  });

  it("fills in the missing size when only one measurement is known", () => {
    expect(getSizeEstimate({ measurements: { waist: "34" } })).toMatchObject({ jacket: "40R", pants: "34W" });
    expect(getSizeEstimate({ measurements: { jacket: "42" } })).toMatchObject({ jacket: "42R", pants: "36W" });
  });

  it("breaks exact ties by original assortment order", () => {
    const same = {
      fit: "balanced",
      price: 300,
      formality: ["wedding"],
      versatility: 4,
      comfort: 4,
      tailoringEase: 4,
      description: "Test",
    };
    const ranked = getRecommendations(baseAnswers, [
      { ...same, id: "first", name: "First" },
      { ...same, id: "second", name: "Second" },
    ]);
    expect(ranked[0].id).toBe("first");
  });

  it("matches every occasion option to at least two suits", () => {
    for (const occasion of ["wedding", "work", "versatile", "formal", "milestone", "funeral"]) {
      const relevant = getRecommendations({ ...baseAnswers, occasion })
        .filter((product) => product.formality.includes(occasion));
      expect(relevant.length).toBeGreaterThanOrEqual(2);
    }
  });

  it("reflects the shopper inputs in the result summary", () => {
    expect(buildResultSummary(baseAnswers)).toMatchObject({
      occasion: "a wedding",
      fit: "balanced",
      size: "40R jacket, 34 waist pants",
      needsMeasurementHelp: false,
    });
  });

  it("reads a jacket length and a height written the way people say it", () => {
    expect(parseJacket("44L")).toEqual({ chest: 44, length: "L" });
    expect(parseJacket("44 long")).toEqual({ chest: 44, length: "L" });
    expect(parseHeight("6'5\"")).toEqual({ feet: 6, inches: 5, total: 77 });
    expect(parseHeight("6 5")).toEqual({ feet: 6, inches: 5, total: 77 });
    expect(parseHeight("6ft 5")).toEqual({ feet: 6, inches: 5, total: 77 });
    expect(parseHeight("77")).toEqual({ feet: 6, inches: 5, total: 77 });
    expect(getSizeEstimate({ measurements: { jacket: "44L", height: "6'5\"" } })).toMatchObject({
      jacket: "44L",
      lengthCode: "L",
      length: "Long",
    });
    expect(describeSize(getSizeEstimate(baseAnswers))).toBe(
      "40 regular jacket, 34-inch waist",
    );
  });

  it("ranks suits in a picked palette first", () => {
    const navy = {
      id: "navy",
      fit: "balanced",
      fitName: "Modern fit",
      color: "Navy",
      colorKey: "navy",
      price: 300,
      formality: ["wedding"],
      versatility: 4,
      comfort: 4,
      tailoringEase: 4,
    };
    const tan = { ...navy, id: "tan", color: "Tan", colorKey: "tan" };
    const brownTan = getRecommendations({ ...baseAnswers, colors: { prefer: ["brownTan"] } }, [navy, tan]);
    expect(brownTan.map((product) => product.id)).toEqual(["tan", "navy"]);
    expect(brownTan[0].evidence.join(" ")).toMatch(/tan, a color you picked/);
    expect(brownTan[1].tradeoffs.join(" ")).toMatch(/wasn't a color you picked/);

    const navyPick = getRecommendations({ ...baseAnswers, colors: { prefer: ["navy"] } }, [tan, navy]);
    expect(navyPick[0].id).toBe("navy");

    const warm = getRecommendations({ ...baseAnswers, colors: { prefer: ["warm"] } }, [navy, tan]);
    expect(warm[0].id).toBe("tan");
    const darks = getRecommendations({ ...baseAnswers, colors: { prefer: ["darks"] } }, [tan, navy]);
    expect(darks[0].id).toBe("navy");
  });

  it("ranks a color to avoid below one that was not ruled out", () => {
    const black = {
      id: "black",
      fit: "balanced",
      fitName: "Modern fit",
      color: "Black",
      colorKey: "black",
      price: 300,
      formality: ["wedding"],
    };
    const navy = { ...black, id: "navy", color: "Navy", colorKey: "navy" };
    const ranked = getRecommendations({ ...baseAnswers, colors: { prefer: [], avoid: ["black"] } }, [black, navy]);
    expect(ranked.map((product) => product.id)).toEqual(["navy", "black"]);
    expect(ranked[1].tradeoffs.join(" ")).toMatch(/color you wanted to avoid/);
    expect(ranked[1].matchPercent).toBeLessThan(ranked[0].matchPercent);
    expect(getRentalRecommendations({ mode: "rent", colors: { avoid: ["darks"] } }).length).toBe(rentals.length);
  });

  it("builds every color theme from the live site's color filter values", () => {
    const live = new Set(["black", "blue", "brown", "burgundy", "gray", "green", "multi", "orange", "pink", "red", "tan", "white"]);
    const themes = colorThemes("buy");
    expect(themes.map((theme) => theme.value)).toEqual(["classics", "earthTones", "richBold", "lightSoft"]);
    for (const theme of themes) {
      for (const key of theme.colors) expect(live.has(key)).toBe(true);
      for (const swatch of theme.swatches) expect(swatch.hex).toBe(SWATCH_HEX[swatch.key]);
    }
    const listed = themes.flatMap((theme) => theme.colors);
    expect(new Set(listed).size).toBe(listed.length);
  });

  it("puts in-budget suits first and says when the budget misses", () => {
    const suit = {
      fit: "balanced",
      fitName: "Modern fit",
      color: "Navy",
      colorKey: "navy",
      formality: ["wedding"],
      versatility: 4,
      comfort: 4,
      tailoringEase: 4,
    };
    const ranked = getRecommendations(
      { ...baseAnswers, budget: "under-250" },
      [
        { ...suit, id: "over", price: 400 },
        { ...suit, id: "under", price: 180 },
      ],
    );
    expect(ranked.map((product) => product.id)).toEqual(["under", "over"]);
    expect(ranked.budgetMiss.label).toBe("Only 1 suit under $250 matched. Closest options:");
    expect(ranked[1].tradeoffs.join(" ")).toMatch(/Over your budget/);

    const none = getRecommendations(
      { ...baseAnswers, budget: "under-250" },
      [{ ...suit, id: "over", price: 400 }],
    );
    expect(none.budgetMiss.label).toBe("Nothing under $250 matched. Closest options:");
  });

  it("lets a weak match fall below 72 and explains why", () => {
    const strong = {
      id: "strong",
      fit: "balanced",
      fitName: "Modern fit",
      color: "Navy",
      colorKey: "navy",
      price: 300,
      formality: ["wedding"],
      versatility: 5,
      comfort: 4,
      tailoringEase: 5,
    };
    const weak = {
      id: "weak",
      fit: "roomy",
      fitName: "Classic fit",
      color: "Tan",
      colorKey: "tan",
      price: 900,
      formality: ["formal"],
      versatility: 1,
      comfort: 1,
      tailoringEase: 1,
    };
    const ranked = getRecommendations(baseAnswers, [strong, weak]);
    expect(ranked[0].id).toBe("strong");
    expect(ranked[1].matchPercent).toBeLessThan(72);
    expect(ranked[1].tradeoffs.length).toBeGreaterThan(0);
  });
});

describe("match badges", () => {
  const base = {
    mode: "buy",
    occasion: "funeral",
    feel: "classic",
    colors: { prefer: ["black"], avoid: [] },
    height: 70,
    weight: 180,
    measurementKnowledge: "yes",
    measurements: { jacket: "40", length: "R", waist: "34" },
    fitIssues: ["none"],
    budget: "400-600",
  };

  it("sorts best, then good, then partial", async () => {
    const { getRecommendations } = await import("./recommendation.js");
    const rank = { best: 0, good: 1, partial: 2 };
    const tiers = getRecommendations(base).map((product) => rank[product.badge.tier]);
    expect(tiers).toEqual([...tiers].sort((a, b) => a - b));
  });

  it("names the fit miss on a partial match", async () => {
    const { getRecommendations } = await import("./recommendation.js");
    const partial = getRecommendations(base).find((product) => product.badge.tier === "partial");
    if (partial) expect(partial.badge.miss).toMatch(/Slimmer than|Roomier than|Slim cut|missing/);
  });

  it("treats under budget as a price miss", async () => {
    const { matchBadge } = await import("./recommendation.js");
    const product = { id: "x", price: 199, colorKey: "black", fit: "roomy", occasions: ["funeral"] };
    const price = matchBadge(product, base).checks.find((check) => check.id === "price");
    expect(price?.pass).toBe(false);
  });
});

describe("live filter mapping", () => {
  it("carries fit, colors, material, and budget into the live listing filters", async () => {
    const { quizListingFilters } = await import("./recommendation.js");
    const filters = quizListingFilters({
      feel: ["close", "relaxed"],
      colors: { prefer: ["classics"] },
      material: "linen",
      budget: "under-100",
    });
    expect(filters.selections).toEqual({
      color: ["black", "blue", "gray"],
      fit: ["slim", "skinny", "relaxed"],
      material: ["linen", "linen-blend"],
      price: ["under-50", "50-100"],
    });
    expect(quizListingFilters({ budget: "flexible" }).selections.price).toBeUndefined();
    expect(quizListingFilters({ feel: "balanced" }).selections.fit).toEqual(["modern"]);
  });

  it("carries every picked fabric into the live Material filter", async () => {
    const { quizListingFilters, materialsOf, matchBadge } = await import("./recommendation.js");
    expect(quizListingFilters({ material: ["linen", "wool-blend"] }).selections.material)
      .toEqual(["wool-blend", "linen", "linen-blend"]);
    expect(quizListingFilters({ material: ["none"] }).selections.material).toBeUndefined();
    expect(materialsOf({ material: "linen" })).toEqual(["linen"]);
    const wool = { id: "w", price: 199, colorKey: "navy", fit: "balanced", fabric: "Wool blend" };
    const check = (answers) => matchBadge(wool, answers).checks.find((item) => item.id === "material");
    expect(check({ material: ["linen", "wool-blend"] }).pass).toBe(true);
    expect(check({ material: ["linen", "cotton-blend"] }).line).toBe("Not linen or cotton blend");
  });

  it("ranks suits in any of the picked fits as fit matches", async () => {
    const { getRecommendations } = await import("./recommendation.js");
    const recs = getRecommendations({ mode: "buy", occasion: "business", feel: ["close", "roomy"] });
    expect(recs.length).toBeGreaterThan(0);
    expect(recs.slice(0, 3).every((item) => ["close", "roomy"].includes(item.fit))).toBe(true);
  });
});

describe("ranking within a match group", () => {
  it("puts the suits that meet the most answers first in each group", async () => {
    const { getRecommendations } = await import("./recommendation.js");
    const recs = getRecommendations({
      mode: "buy",
      occasion: "mixed",
      feel: ["balanced"],
      colors: { prefer: ["richBold"] },
      material: "linen",
      budget: "under-100",
    });
    const passed = (item) => item.badge.checks.filter((check) => check.pass).length;
    for (const tier of ["best", "good", "partial"]) {
      const counts = recs.filter((item) => item.badge.tier === tier).map(passed);
      expect(counts).toEqual([...counts].sort((a, b) => b - a));
    }
  });
});

describe("four-card fit step", () => {
  it("maps the merged fit cards onto both live Fit filter values", async () => {
    const { quizListingFilters } = await import("./recommendation.js");
    expect(quizListingFilters({ feel: ["close"] }).selections.fit).toEqual(["slim", "skinny"]);
    expect(quizListingFilters({ feel: ["roomy"] }).selections.fit).toEqual(["classic", "relaxed"]);
    expect(quizListingFilters({ feel: ["executive"] }).selections.fit).toEqual(["executive"]);
  });

  it("names the suit's own fit when a merged card matches", async () => {
    const { matchBadge } = await import("./recommendation.js");
    const fit = (product) => matchBadge(product, { feel: ["close"] }).checks.find((check) => check.id === "fit");
    expect(fit({ fit: "close", fitName: "Skinny fit" }).line).toBe("Skinny Fit");
    expect(fit({ fit: "close", fitName: "Slim Fit" }).line).toBe("Slim Fit");
  });
});

describe("skipped questions", () => {
  it("treats a skipped fit as no fit, so suits aren't marked down for it", async () => {
    const { feelsOf, getRecommendations } = await import("./recommendation.js");
    expect(feelsOf({ feel: ["none"] })).toEqual([]);
    const recs = getRecommendations({ mode: "buy", occasion: "wedding", feel: ["none"], budget: "flexible" });
    expect(recs.every((item) => !item.badge.checks.some((check) => check.id === "fit"))).toBe(true);
    expect(recs.some((item) => item.badge.tier === "partial")).toBe(false);
  });

  it("knows when nothing that shapes a match was answered", async () => {
    const { answeredNothing } = await import("./recommendation.js");
    expect(answeredNothing({ feel: ["none"], budget: "flexible" })).toBe(true);
    expect(answeredNothing({ feel: ["none"], budget: "under-100" })).toBe(true);
    expect(answeredNothing({ occasion: "wedding" })).toBe(false);
    expect(answeredNothing({ colors: { prefer: ["classics"] } })).toBe(false);
  });
});
