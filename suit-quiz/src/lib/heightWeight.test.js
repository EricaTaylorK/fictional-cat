import { describe, expect, it } from "vitest";
import { getQuestionFlow, questions } from "../data/quizConfig.js";
import { fitProfileRows, heroCopy, heroProfileGroups } from "../components/Results.jsx";
import { answerFromDisplay, displayValues, weightLabel } from "./heightWeight.js";
import { inferLength } from "./recommendation.js";

describe("height and weight answers", () => {
  it("saves imperial entries as total inches and pounds", () => {
    expect(answerFromDisplay({ feet: "5", inches: "10", lb: "180" }, "imperial")).toEqual({ height: 70, weight: 180 });
  });

  it("converts metric entries to inches and pounds before saving", () => {
    expect(answerFromDisplay({ cm: "178", kg: "82" }, "metric")).toEqual({ height: 70, weight: 181 });
    expect(answerFromDisplay({ cm: "193", kg: "100" }, "metric")).toEqual({ height: 76, weight: 220 });
  });

  it("saves nothing for empty, partial, or out-of-range entries", () => {
    expect(answerFromDisplay({ feet: "", inches: "", lb: "" }, "imperial")).toEqual({ height: "", weight: "" });
    expect(answerFromDisplay({ feet: "5", inches: "", lb: "20" }, "imperial")).toEqual({ height: "", weight: "" });
    expect(answerFromDisplay({ feet: "9", inches: "2", lb: "900" }, "imperial")).toEqual({ height: "", weight: "" });
    expect(answerFromDisplay({ feet: "5", inches: "12", lb: "" }, "imperial")).toEqual({ height: "", weight: "" });
    expect(answerFromDisplay({ cm: "40", kg: "5" }, "metric")).toEqual({ height: "", weight: "" });
  });

  it("shows saved inches and pounds in either unit", () => {
    expect(displayValues(70, 180, "imperial")).toMatchObject({ feet: "5", inches: "10", lb: "180" });
    expect(displayValues(70, 180, "metric")).toMatchObject({ cm: "178", kg: "82" });
  });

  it("ignores older saved heights that are not a number of inches", () => {
    expect(displayValues("regular", undefined, "imperial")).toMatchObject({ feet: "", inches: "", lb: "" });
  });

  it("labels weight in pounds for the fit profile", () => {
    expect(weightLabel(180)).toBe("180 lb");
    expect(weightLabel("")).toBeNull();
    expect(weightLabel(undefined)).toBeNull();
  });
});

describe("height and weight in the quiz", () => {
  it("is no longer part of the v3 quiz flow", () => {
    expect(getQuestionFlow({ measurementKnowledge: "no" })).not.toContain("height");
  });

  it("keeps the length estimate working from saved inches", () => {
    expect(inferLength({ height: 66, weight: 150, measurements: { jacket: "40", waist: "34" } })).toBe("S");
    expect(inferLength({ height: 74, weight: 210, measurements: { waist: "34" } })).toBe("L");
  });

  it("lists weight next to height in the suit profile", () => {
    const rows = fitProfileRows({ answers: { height: 70, weight: 180 }, renting: false, size: null, fitName: null });
    expect(rows[0]).toEqual({ label: "Personal info", value: `5'10" · 180 lb` });
    const heightOnly = fitProfileRows({ answers: { height: 70 }, renting: false, size: null, fitName: null });
    expect(heightOnly[0].value).toBe(`5'10"`);
  });

  it("builds the hero profile from saved answers and leaves out age and unsaved categories", () => {
    const groups = heroProfileGroups({
      answers: {
        height: 50,
        weight: 180,
        feel: "roomy",
        occasion: "funeral",
        budget: "250-500",
        tailoring: "consider",
        colors: { prefer: ["earthTones"] },
        measurements: { jacket: "40R", waist: "50" },
      },
      renting: false,
      size: { jacket: "40R", pants: "50W", length: "Regular", lengthCode: "R" },
      fitName: "classic fit",
    });
    const personal = groups.find((group) => group.id === "personal");
    expect(personal.lines[0].value).toBe(`4'2" · 180 lb · Waist 50"`);
    expect(personal.lines[0].value).not.toMatch(/Age/);
    const measured = groups.find((group) => group.id === "size-fit");
    expect(measured.lines).toEqual([{ label: "Jacket", value: "40 Regular" }]);
    expect(groups.find((group) => group.id === "fit-preference")).toEqual({
      id: "fit-preference",
      label: "Fit Preference",
      lines: [{ value: "Classic or Relaxed Fit" }],
    });
    expect(groups.some((group) => group.id === "categories")).toBe(false);
    expect(groups.find((group) => group.label === "Occasion")?.lines[0].value).toBe("Funeral");
    expect(groups.find((group) => group.label === "Colors")?.lines[0].value).toBe("Earth tones");
    expect(groups.find((group) => group.label === "Budget")?.lines[0].value).toBe("$250–$500");
    expect(groups.find((group) => group.label === "Tailoring")?.lines[0].value).toBe("Yes, suggest tailoring");
    expect(groups.some((group) => /shirt|outerwear|casual/i.test(`${group.label} ${group.lines.map((line) => line.value).join(" ")}`))).toBe(false);
  });

  it("writes a headline and subhead for each results case", () => {
    const fit = "Classic Fit";
    const size = "40 Regular";
    const card = (tier, extra = {}) => ({
      badge: {
        tier,
        miss: extra.miss ?? null,
        checks: extra.checks ?? [{ id: "price", pass: extra.price !== false }],
      },
    });

    expect(heroCopy({
      products: [card("best"), card("good"), card("good")],
      fit,
      size,
      occasion: "work",
      occasionKey: "business",
    })).toEqual({
      headline: "The right fit for the right day.",
      subhead: "Your best match is a Classic Fit in 40 Regular, right for work, and inside your budget. 2 more good options are below.",
    });

    expect(heroCopy({
      products: [card("best", { price: false })],
      fit,
      size,
      occasion: "a wedding",
      occasionKey: "wedding",
    })).toEqual({
      headline: "Your best match is here.",
      subhead: "Your best match is a Classic Fit in 40 Regular, right for a wedding.",
    });

    expect(heroCopy({
      products: [card("best", { price: false })],
      fit,
      size,
      occasion: "a funeral or memorial",
      occasionKey: "funeral",
    }).headline).toBe("The right fit for the right day.");

    expect(heroCopy({
      products: [card("best"), card("best")],
      fit,
      size,
      occasion: "work",
      occasionKey: "business",
    })).toEqual({
      headline: "2 suits made for your fit.",
      subhead: "Both are Classic Fit in 40 Regular and right for work. Compare them below.",
    });

    expect(heroCopy({
      products: [card("best"), card("best"), card("best")],
      renting: true,
      fit,
      size,
      occasion: "work",
    }).headline).toBe("3 looks made for your fit.");

    expect(heroCopy({
      products: [card("good")],
      fit,
      size,
      occasion: "work",
    })).toEqual({
      headline: "These come closest to your fit.",
      subhead: "No suit matches every answer, so we show how each lines up with what you picked.",
    });

    expect(heroCopy({
      products: [card("partial", { checks: [], miss: "Slimmer than your Classic Fit" })],
      fit,
      size,
      occasion: "work",
    })).toEqual({
      headline: "Let's get you closer.",
      subhead: "We didn't find a full match for slimmer than your classic fit. Edit your answers to see more options.",
    });
  });
});

describe("results for skipped questions", () => {
  it("keeps skipped questions in the fit profile as Not answered", () => {
    const groups = heroProfileGroups({ answers: { occasion: "wedding", feel: ["none"], budget: "flexible" }, renting: false });
    const labels = groups.map((group) => group.label);
    expect(labels).toEqual(["Fit Preference", "Occasion", "Colors", "Material", "Budget"]);
    const fit = groups.find((group) => group.label === "Fit Preference");
    expect(fit.missing).toBe(true);
    expect(fit.lines[0].value).toBe("Not answered");
    expect(groups.find((group) => group.label === "Occasion").missing).toBeUndefined();
  });

  it("uses an honest headline when nothing was answered", () => {
    expect(heroCopy({ products: [], nothingAnswered: true, budgetSet: true })).toEqual({
      headline: "Not sure yet? Start here.",
      subhead: "You skipped the questions, so these are our most popular suits in your budget. Add an answer or two and we'll sort them into matches.",
    });
  });

  it("doesn't promise a fit the shopper skipped", () => {
    const best = { badge: { tier: "best", checks: [] } };
    expect(heroCopy({ products: [best, best, best], fitAnswered: false, occasion: "a wedding", occasionKey: "wedding" }).headline)
      .toBe("3 suits that match your answers.");
  });
});
