import { useEffect, useMemo, useRef, useState } from "react";
import SiteFooter from "../../../src/components/SiteFooter.jsx";
import { MatchBadge, MatchChecks } from "./MatchBadge.jsx";
import ResultsPgp from "./ResultsPgp.jsx";
import {
  lookForColor,
  SWATCH_HEX,
  TAILORING_TIERS,
} from "../data/products.js";
import { colorsIn, occasionOptions, questions, resolvedOccasion } from "../data/quizConfig.js";
import { RENTAL_PACKAGES, RENTAL_STEPS, RENTAL_TYPE_NAMES } from "../data/rentals.js";
import { weightLabel } from "../lib/heightWeight.js";
import { lookTotals } from "../lib/lookSummary.js";
import {
  answeredNothing,
  buildResultSummary,
  feelsOf,
  materialsOf,
  formatDate,
  shirtRange,
  sizeList,
  waistRange,
  formatPrice,
  getRecommendations,
  getRentalRecommendations,
  inferLength,
  parseHeight,
  rentalDates,
} from "../lib/recommendation.js";
const NO_HEM = {
  id: "no-hem",
  name: "No tailoring",
  detail: "The suit as it is. You can add tailoring later.",
  price: 0,
};

const TAILORING_CHOICES = [NO_HEM, ...TAILORING_TIERS];

const FIT_NOTE_COPY = {
  broadShoulders: "Jackets pull across the shoulders or back",
  fullerMidsection: "Jackets pull at the button",
  runsLong: "Sleeves and jackets usually run long",
  runsShort: "Sleeves and jackets usually run short",
  athleticBuild: "Pants gap at the waist",
  seatThighs: "Pants are tight through the hips or thighs",
  waistPinch: "Pants pinch at the waist",
  pantsLong: "Pants usually run long",
  pantsShort: "Pants usually run short",
};

function selectedIssues(values) {
  const list = Array.isArray(values) ? values : values ? [values] : [];
  return list.filter((issue) => issue && issue !== "none");
}

function quizOptionLabel(question, value, answers) {
  if (value == null || value === "") return null;
  const options = question.id === "occasion" ? occasionOptions(question, answers ?? {}) : (question.options ?? []);
  return options.find((option) => option.value === value)?.label ?? null;
}

function colorAnswerLabel(values) {
  const labels = (values ?? []).map((value) => (
    questions.colors.options.find((option) => option.value === value)?.label
  )).filter(Boolean);
  return labels.length ? labels.join(" · ") : null;
}

function numberRange(value) {
  const list = sizeList(value).map(Number).filter(Number.isFinite).sort((a, b) => a - b);
  if (!list.length) return null;
  return list[0] === list.at(-1) ? String(list[0]) : `${list[0]}–${list.at(-1)}`;
}

// The fabric step is multi-select; the profile lists every fabric picked.
const MATERIAL_PROFILE = {
  "wool-blend": "Wool blend",
  linen: "Linen",
  "cotton-blend": "Cotton blend",
  polyester: "Performance blend",
};

function materialProfile(answers) {
  const names = materialsOf(answers).map((value) => MATERIAL_PROFILE[value]).filter(Boolean);
  return names.length ? names.join(", ") : null;
}

export function fitProfileRows({ answers, renting, size, fitName }) {
  const height = heightLabel(answers.height);
  const weight = weightLabel(answers.weight);
  const everyday = answers.everydaySizes ?? {};
  const jacketValue = size?.jacket ? jacketFact(size, renting) : null;
  const jacketSpan = numberRange(answers.measurements?.chest);
  const waistSpan = numberRange(answers.measurements?.waist);
  const waistNumber = size?.pants ? String(size.pants).replace(/W$/i, "") : null;
  const fit = fitName ? titleWords(fitName) : null;
  const shirtSizes = shirtRange(everyday.shirt);
  const waistSizes = waistRange(everyday.waist);
  const personal = [
    height,
    weight,
    jacketSpan?.includes("–") ? `Jacket ${jacketSpan}` : jacketValue ? `Jacket ${jacketValue}` : null,
    waistSpan ? `Waist ${waistSpan}"` : waistNumber ? `Waist ${waistNumber}"` : null,
    !jacketValue && shirtSizes ? `Shirt ${shirtSizes}` : null,
    !waistNumber && waistSizes ? `Waist ${waistSizes}` : null,
  ].filter(Boolean);
  const usual = [
    shirtSizes && !personal.some((part) => part.includes(`Shirt ${shirtSizes}`)) ? `Shirt ${shirtSizes}` : null,
    waistSizes && !personal.some((part) => part.includes(waistSizes)) ? `Waist ${waistSizes}` : null,
  ].filter(Boolean);
  const notes = [
    ...selectedIssues(answers.fitIssues).map((issue) => FIT_NOTE_COPY[issue]),
    ...selectedIssues(answers.pantsFit).map((issue) => FIT_NOTE_COPY[issue]),
  ].filter(Boolean);
  const event = formatDate(rentalDates(answers.eventDate)?.event);
  const pack = RENTAL_PACKAGES.find((item) => item.id === Number(answers.pieces));
  return [
    personal.length ? { label: "Personal info", value: personal.join(" · ") } : null,
    usual.length ? { label: "Usual sizes", value: usual.join(" · ") } : null,
    fit ? { label: "Fit preference", value: fit } : null,
    notes.length ? { label: "Fit notes", value: `${notes.join(". ")}.` } : null,
    quizOptionLabel(questions.occasion, answers.occasion, answers) ? { label: "Occasion", value: quizOptionLabel(questions.occasion, answers.occasion, answers) } : null,
    colorAnswerLabel(answers.colors?.prefer) ? { label: "Colors", value: colorAnswerLabel(answers.colors.prefer) } : null,
    colorAnswerLabel(answers.colors?.avoid) ? { label: "Colors to avoid", value: colorAnswerLabel(answers.colors.avoid) } : null,
    materialProfile(answers) ? { label: "Material", value: materialProfile(answers) } : null,
    quizOptionLabel(questions.budget, answers.budget) ? { label: "Budget", value: quizOptionLabel(questions.budget, answers.budget) } : null,
    quizOptionLabel(questions.tailoring, answers.tailoring) ? { label: "Tailoring", value: quizOptionLabel(questions.tailoring, answers.tailoring) } : null,
    event ? { label: "Event date", value: event } : null,
    renting && pack ? { label: "Package", value: pack.label } : null,
  ].filter(Boolean);
}

const GROUP_PREVIEW = 12;

const HERO_PROFILE_SKIP = new Set(["Personal info", "Usual sizes", "Fit preference"]);

const HERO_FIT_NAMES = {
  skinny: "Skinny Fit",
  close: "Slim or Skinny Fit",
  balanced: "Modern Fit",
  roomy: "Classic or Relaxed Fit",
  relaxed: "Relaxed Fit",
  executive: "Executive Fit",
  slim: "Slim Fit",
  modern: "Modern Fit",
  classic: "Classic Fit",
};

function savedAge(answers) {
  const value = answers?.age;
  if (value == null || String(value).trim() === "") return null;
  return `Age ${value}`;
}

function categoryMatchLines(answers) {
  const raw = answers?.categoryFits;
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return [];
  return Object.entries(raw)
    .filter(([, value]) => value != null && String(value).trim() !== "")
    .map(([label, value]) => ({ label, value: String(value) }));
}

export function heroProfileGroups({ answers, renting, size, fitName }) {
  const groups = [];
  const everyday = answers.everydaySizes ?? {};
  const height = heightLabel(answers.height);
  const weight = weightLabel(answers.weight);
  const age = savedAge(answers);
  const waistSpan = numberRange(answers.measurements?.waist);
  const waistNumber = size?.pants ? String(size.pants).replace(/W$/i, "") : null;
  const waistSizes = waistRange(everyday.waist);
  const waist = waistSpan
    ? `Waist ${waistSpan}"`
    : waistNumber
      ? `Waist ${waistNumber}"`
      : waistSizes
        ? `Waist ${waistSizes}"`
        : null;
  const personal = [height, weight, waist, age].filter(Boolean);
  if (personal.length) {
    groups.push({
      id: "personal",
      label: "Personal Info",
      lines: [{ value: personal.join(" · ") }],
    });
  }

  const chest = size?.jacket ? String(size.jacket).replace(/[SRL]$/i, "") : null;
  const jacketSpan = numberRange(answers.measurements?.chest);
  const everydayJacket = everyday.jacket ? String(everyday.jacket).replace(/[SRL]$/i, "") : null;
  const shirtSizes = shirtRange(everyday.shirt);
  const jacketNumber = chest || jacketSpan || everydayJacket || null;
  const lengthWord = size?.length ? titleWords(size.length) : null;
  const jacketValue = jacketNumber ? [jacketNumber, lengthWord].filter(Boolean).join(" ") : null;
  const fitValue = feelsOf(answers).map((feel) => HERO_FIT_NAMES[feel]).filter(Boolean).join(", ") || null;
  const lengthValue = inferLength(answers) && lengthWord ? lengthWord : null;
  const measureLines = [
    jacketValue ? { label: "Jacket", value: jacketValue } : null,
    shirtSizes ? { label: "Shirt", value: shirtSizes } : null,
    !jacketNumber && lengthValue ? { label: "Length", value: lengthValue } : null,
  ].filter(Boolean);
  if (measureLines.length) groups.push({ id: "size-fit", lines: measureLines });
  if (fitValue) groups.push({ id: "fit-preference", label: "Fit Preference", lines: [{ value: fitValue }] });

  const categoryLines = categoryMatchLines(answers);
  if (categoryLines.length) {
    groups.push({
      id: "categories",
      label: "Fit Type Matches by Category",
      lines: categoryLines,
    });
  }

  for (const row of fitProfileRows({ answers, renting, size, fitName })) {
    if (HERO_PROFILE_SKIP.has(row.label)) continue;
    groups.push({
      id: row.label,
      label: row.label,
      lines: [{ value: row.value, clamp: row.label === "Fit notes" }],
    });
  }
  return renting ? groups : withUnanswered(groups);
}

// v3 questions stay in the profile even when skipped, as "Not answered" with an Add
// link, so the shopper can add one answer from the results page without retaking the quiz.
const PROFILE_ORDER = ["Fit Preference", "Occasion", "Colors", "Material", "Budget"];

function withUnanswered(groups) {
  const answered = new Map(groups.filter((group) => PROFILE_ORDER.includes(group.label)).map((group) => [group.label, group]));
  const other = groups.filter((group) => !PROFILE_ORDER.includes(group.label));
  const profile = PROFILE_ORDER.map((label) => answered.get(label) ?? {
    id: `unanswered-${label}`,
    label,
    missing: true,
    lines: [{ value: "Not answered", missing: true }],
  });
  return [...other, ...profile];
}

function heightLabel(height) {
  const parsed = parseHeight(height);
  if (!parsed) return null;
  return `${parsed.feet}'${parsed.inches}"`;
}

function PencilIcon() {
  return (
    <svg width="24" height="24" viewBox="0 0 24 24" aria-hidden="true">
      <path fill="currentColor" d="M3 17.25V21h3.75L17.81 9.94l-3.75-3.75L3 17.25ZM20.71 7.04a1 1 0 0 0 0-1.41l-2.34-2.34a1 1 0 0 0-1.41 0l-1.83 1.83 3.75 3.75 1.83-1.83Z" />
    </svg>
  );
}

function CheckIcon() {
  return (
    <svg width="12" height="12" viewBox="0 0 24 24" aria-hidden="true">
      <path fill="currentColor" d="M9 16.2 4.8 12l-1.4 1.4L9 19 21 7l-1.4-1.4L9 16.2Z" />
    </svg>
  );
}

function useNarrowStage() {
  const [narrow, setNarrow] = useState(() => window.matchMedia("(max-width: 900px)").matches);
  useEffect(() => {
    const query = window.matchMedia("(max-width: 900px)");
    const update = () => setNarrow(query.matches);
    update();
    query.addEventListener("change", update);
    return () => query.removeEventListener("change", update);
  }, []);
  return narrow;
}

function isInnerControl(event) {
  return event.target !== event.currentTarget && Boolean(event.target.closest("button, a, input, label, select, textarea"));
}

function variantOptions(product) {
  if (product.variants?.length) return product.variants;
  return [{ colorKey: product.colorKey, color: product.color, image: product.image }];
}

function defaultVariantIndex(product, answers) {
  const options = variantOptions(product);
  const prefer = colorsIn(answers.colors?.prefer ?? []);
  const avoid = colorsIn(answers.colors?.avoid ?? []);
  const preferred = options.findIndex((item) => prefer.includes(item.colorKey));
  if (preferred >= 0) return preferred;
  const open = options.findIndex((item) => !avoid.includes(item.colorKey));
  return Math.max(0, open);
}

function matchChips(product, shown, answers) {
  const options = [...(questions.occasion.options ?? []), ...(questions.occasion.rentOptions ?? [])];
  const occasion = options.find((option) => option.value === answers.occasion)?.label;
  return [...new Set([shown?.color || product.color, product.fitName, occasion].filter(Boolean))].slice(0, 3);
}

function titleWords(value) {
  if (!value) return "";
  return value.replace(/\b\w/g, (letter) => letter.toUpperCase());
}

function jacketFact(size, renting) {
  if (size?.jacket) {
    const chest = String(size.jacket).replace(/[SRL]$/i, "");
    return `${chest} ${titleWords(size.length || "Regular")}`;
  }
  if (size?.length) return `${titleWords(size.length)} length`;
  return renting ? "Confirmed at your fitting" : "Measured in store";
}

const SHIRT_SIZES = ["15 32/33", "15.5 32/33", "16 32/33", "16.5 33/34", "17 33/34"];
const SHOE_SIZES = ["8", "8.5", "9", "9.5", "10", "10.5", "11", "11.5", "12"];
const SHIRT_INSEAMS = [
  { id: "32", label: "32", price: 0 },
  { id: "34", label: "34", price: 10 },
];
const SHIRT_FINISHES = [
  { id: "plain", label: "Plain", price: 0 },
  { id: "hem", label: "Hem", price: 15 },
];

function roundMoney(value) {
  return Math.round(Number(value) * 100) / 100;
}

function lookProfile(item) {
  const kind = lookKind(item);
  const image = item.image;
  const price = Number(item.price) || 0;
  if (kind.includes("shirt")) {
    return {
      badge: "Popular",
      onlineExclusive: false,
      rating: 4.5,
      promo: "Promotion",
      hems: true,
      sizes: SHIRT_SIZES,
      colors: [
        { colorKey: "white", color: "White", price, image, outOfStockSizes: ["17 33/34"] },
        {
          colorKey: "blue",
          color: "Blue",
          price: roundMoney(price + 10),
          compareAt: roundMoney(price + 25),
          onSale: true,
          image,
          outOfStockSizes: [],
        },
        {
          colorKey: "navy",
          color: "Navy",
          price: roundMoney(Math.max(price - 8, 19.99)),
          compareAt: roundMoney(price + 12),
          clearance: true,
          image,
          outOfStock: true,
          outOfStockSizes: [],
        },
      ],
    };
  }
  if (kind.includes("tie")) {
    return {
      badge: "Going Fast",
      onlineExclusive: true,
      rating: 4.6,
      promo: "",
      hems: false,
      sizes: ["One Size"],
      colors: [
        {
          colorKey: item.colorKey || "navy",
          color: item.color || "Navy",
          price,
          image,
          outOfStockSizes: [],
        },
      ],
    };
  }
  return {
    badge: null,
    onlineExclusive: false,
    rating: 4.2,
    promo: "",
    hems: false,
    sizes: SHOE_SIZES,
    colors: [
      { colorKey: "black", color: "Black", price, image, outOfStockSizes: ["8"] },
      {
        colorKey: "brown",
        color: "Brown",
        price: roundMoney(price + 10),
        compareAt: roundMoney(price + 30),
        onSale: true,
        image,
        outOfStockSizes: [],
      },
      { colorKey: "burgundy", color: "Burgundy", price, image, outOfStock: true, outOfStockSizes: [] },
    ],
  };
}

function lookKind(item) {
  return `${item?.type || ""} ${item?.name || ""}`.toLowerCase();
}

function sizesForLookItem(item) {
  return lookProfile(item).sizes;
}

function colorChoicesForLookItem(item) {
  return lookProfile(item).colors;
}

function serviceLabels(_item, ids) {
  return (ids ?? [])
    .map((id) => {
      if (String(id).startsWith("inseam:")) return `Inseam ${String(id).slice(7)}`;
      if (String(id).startsWith("finish:")) {
        return SHIRT_FINISHES.find((finish) => finish.id === String(id).slice(7))?.label;
      }
      return "";
    })
    .filter(Boolean);
}

function vasSummary(selection) {
  if (!selection) return "";
  return [
    selection.inseam ? `Inseam ${selection.inseam}` : "",
    selection.finish ? SHIRT_FINISHES.find((finish) => finish.id === selection.finish)?.label : "",
  ].filter(Boolean).join(" · ");
}

function joinPhrases(phrases) {
  if (phrases.length <= 1) return phrases[0] || "";
  if (phrases.length === 2) return `${phrases[0]} and ${phrases[1]}`;
  return `${phrases.slice(0, -1).join(", ")}, and ${phrases[phrases.length - 1]}`;
}

function stylistLookLine(suitColor, suitName, items) {
  if (!items?.length) return "";
  const color = String(suitColor || "suit").replace(/\s+/g, " ").trim().toLowerCase();
  const pieces = joinPhrases(items.map((item) => `${item.color} ${item.name}`.replace(/\s+/g, " ").trim().toLowerCase()));
  const lead = `Styled to finish this ${color} suit: a ${pieces}.`;
  return suitName ? `${lead} Chosen for the ${suitName}.` : lead;
}

function compatibleLookIds(colorKey, ids) {
  const look = lookForColor(colorKey);
  const allowed = new Set((look?.items ?? []).map((item) => item.id));
  return ids.filter((id) => allowed.has(id));
}

function Stars({ value }) {
  const rounded = Math.round(value);
  return (
    <span className="stars" aria-hidden="true">
      {[1, 2, 3, 4, 5].map((star) => (
        <svg key={star} className={star <= rounded ? "star is-on" : "star"} viewBox="0 0 20 20">
          <path d="M10 1.6 12.5 7l5.9.6-4.4 3.9 1.3 5.8L10 14.6 4.7 17.3 6 11.5 1.6 7.6 7.5 7 10 1.6z" />
        </svg>
      ))}
    </span>
  );
}

function ShuffleIcon() {
  return (
    <svg width="24" height="24" viewBox="0 0 24 24" aria-hidden="true">
      <path fill="currentColor" d="M16.4 4.2 20 7.6l-3.6 3.4-1.1-1.2 1.2-1.1H14c-.8 0-1.6.4-2.1 1L9.7 12l2.2 2.3c.5.6 1.3 1 2.1 1h2.5l-1.2-1.1 1.1-1.2 3.6 3.4-3.6 3.4-1.1-1.2 1.2-1.1H14c-1.4 0-2.7-.7-3.5-1.8L8.6 13.4 7 15.1c-.5.6-1.3 1-2.1 1H3v-1.6h1.9c.3 0 .6-.2.8-.4l1.9-2.1-1.9-2.1c-.2-.2-.5-.4-.8-.4H3V7.4h1.9c.8 0 1.6.4 2.1 1l1.6 1.7 1.9-2c.8-1.1 2.1-1.7 3.5-1.7h2.5l-1.2-1.1 1.1-1.1Z" />
    </svg>
  );
}

function PlusIcon() {
  return (
    <svg className="more-matches-plus" width="24" height="24" viewBox="0 0 24 24" aria-hidden="true">
      <rect x="5" y="11" width="14" height="2" fill="#3A3A3A" />
      <rect x="11" y="5" width="2" height="14" fill="#3A3A3A" />
    </svg>
  );
}

const CARD_TAILORING = [
  {
    id: "essentials",
    name: "Fit Essentials",
    price: 55,
    body: "We'll hem the pants and adjust sleeve length for a clean, finished look.",
    icon: "hem",
  },
  {
    id: "signature",
    name: "Signature Fit",
    price: 100,
    recommended: true,
    body: "Everything in Essentials, plus we shape the jacket and waist so you look sharper.",
    icon: "jacket",
  },
  {
    id: "custom",
    name: "Custom-Level Fit",
    price: 150,
    body: "Our most complete tailoring—refined lines, cleaner drape, and a truly made-for-you silhouette (without the custom price).",
    icon: "shield",
  },
];

const TAILOR_GLYPHS = {
  hem: {
    viewBox: "0 0 44 44",
    paths: [
      [`M21.6201 24.3599C21.6201 23.9499 21.2801 23.6099 20.8701 23.6099H10.8901C10.4801 23.6099 10.1401 23.9399 10.1401 24.3599C10.1201 27.1099 9.9301 29.7599 9.5801 32.0199C9.5801 32.0499 9.5701 32.0899 9.5601 32.1199C9.5001 32.5299 9.7801 32.9099 10.1801 32.9799C10.2201 32.9799 10.2601 32.9799 10.3001 32.9799C10.6601 32.9799 10.9801 32.7199 11.0401 32.3499C11.0401 32.3199 11.0501 32.2799 11.0601 32.2499C11.1101 31.9099 11.1601 31.5499 11.2101 31.1899C11.3601 30.0299 12.3401 29.1599 13.5001 29.1599H20.7501C21.1501 29.1599 21.4801 28.8499 21.5001 28.4499C21.5701 27.1099 21.6101 25.7899 21.6101 24.5199V24.3699L21.6201 24.3599Z`, "#B9CADD"],
      [`M34.4601 34.8802C34.3201 34.7102 34.1001 34.6102 33.8801 34.6102H27.0901C26.6501 34.6102 26.2401 34.3902 26.0001 34.0302C25.8601 33.8202 25.6301 33.7002 25.3801 33.7002H20.1301H9.90013C9.55013 33.7002 9.25013 33.9402 9.17013 34.2802C8.50013 37.1302 7.77013 37.7402 7.63013 37.7402C7.22013 37.7402 6.88013 38.0802 6.88013 38.4902C6.88013 38.9002 7.22013 39.2402 7.63013 39.2402H18.0001C17.6001 40.0102 17.2801 40.2502 17.1601 40.2502C16.7501 40.2502 16.4101 40.5902 16.4101 41.0002C16.4101 41.4102 16.7501 41.7502 17.1601 41.7502H31.0901C32.6201 41.7502 33.8101 39.6502 34.6301 35.5102C34.6701 35.2902 34.6201 35.0602 34.4701 34.8902L34.4601 34.8802Z`, "#B9CADD"],
      [`M33.0701 40.2403H19.1401C19.1701 40.1903 19.2001 40.1303 19.2301 40.0703C19.2301 40.0603 19.2401 40.0403 19.2501 40.0303C19.8401 38.9403 20.2901 37.4203 20.6401 35.7003C20.7001 35.3903 20.7601 35.0703 20.8201 34.7403C20.8201 34.7303 20.8201 34.7203 20.8201 34.7003C20.9601 33.9003 21.0801 33.0503 21.1901 32.1503C21.1901 32.1203 21.1901 32.0903 21.2001 32.0703C21.2701 31.5003 21.3301 30.9103 21.3801 30.3103C21.3801 30.2803 21.3801 30.2603 21.3801 30.2303C21.4301 29.6503 21.4701 29.0503 21.5001 28.4403C21.5001 28.4403 21.5001 28.4403 21.5001 28.4303C21.5401 27.7203 21.5701 27.0003 21.5901 26.2703C21.6101 25.6503 21.6201 25.0603 21.6201 24.5103C21.6201 24.2103 21.6201 23.8903 21.6201 23.5603C21.5701 19.5603 21.2001 15.8903 20.6001 13.0603C20.5801 12.9803 20.5701 12.9003 20.5501 12.8303C20.5201 12.6803 20.4801 12.5303 20.4401 12.3803C20.1501 11.1603 19.8001 10.0803 19.3801 9.22027C19.3801 9.21027 19.3701 9.19027 19.3601 9.18027C19.3501 9.15027 19.3301 9.13027 19.3201 9.10027C19.2601 8.99027 19.2101 8.88027 19.1501 8.78027H33.0801C33.4901 8.78027 33.8301 8.44027 33.8301 8.03027C33.8301 7.62027 33.4901 7.28027 33.0801 7.28027H17.1501C17.1501 7.28027 17.0901 7.29027 17.0601 7.30027C16.3901 7.34027 15.7201 7.82027 15.1601 8.77027H7.62009C4.43009 8.77027 3.59009 18.7303 3.59009 24.0003C3.59009 29.2703 4.43009 39.2303 7.62009 39.2303H14.6601C15.3501 40.9103 16.1701 41.7403 17.1401 41.7403H33.0701C33.4801 41.7403 33.8201 41.4003 33.8201 40.9903C33.8201 40.5803 33.4801 40.2403 33.0701 40.2403ZM15.6001 10.2703H18.2101C19.1801 12.5503 19.8601 16.7203 20.0701 21.5103C20.0801 21.8103 20.0901 22.1003 20.1001 22.4103C20.1001 22.5903 20.1001 22.7803 20.1101 22.9603C20.1201 23.4703 20.1301 23.9803 20.1301 24.5103C20.1301 25.1703 20.1301 25.8303 20.1001 26.4703C20.1001 26.4903 20.1001 26.5103 20.1001 26.5303C20.0901 26.9103 20.0701 27.2803 20.0601 27.6503H13.5201C12.7801 27.6503 12.0901 27.8703 11.5001 28.2403C11.5001 28.2403 11.5001 28.2203 11.5001 28.2103C11.5201 27.9803 11.5301 27.7603 11.5401 27.5303C11.5401 27.4803 11.5401 27.4203 11.5401 27.3703C11.5601 27.1003 11.5701 26.8403 11.5801 26.5803C11.5801 26.5103 11.5801 26.4403 11.5801 26.3703C11.5801 26.1303 11.6001 25.8903 11.6101 25.6603C11.6101 25.6403 11.6101 25.6103 11.6101 25.5903C11.6101 25.3403 11.6201 25.1003 11.6301 24.8603C11.6301 24.8003 11.6301 24.7403 11.6301 24.6703C11.6301 24.4303 11.6301 24.2003 11.6301 23.9803C11.6301 23.7603 11.6301 23.5203 11.6301 23.2903C11.6301 23.2303 11.6301 23.1703 11.6301 23.1103C11.6301 22.8703 11.6301 22.6203 11.6101 22.3703C11.6101 22.3703 11.6101 22.3603 11.6101 22.3503C11.6101 22.3503 11.6101 22.3303 11.6101 22.3203C11.6101 22.0803 11.5901 21.8303 11.5801 21.5803C11.5801 21.5203 11.5801 21.4603 11.5801 21.3903C11.5701 21.1303 11.5601 20.8603 11.5401 20.5903C11.5401 20.5503 11.5401 20.5103 11.5401 20.4703C11.5301 20.2303 11.5101 19.9903 11.4901 19.7503C11.4901 19.6803 11.4801 19.6103 11.4701 19.5303C11.4501 19.2503 11.4301 18.9803 11.4001 18.7003C11.4001 18.6503 11.4001 18.6003 11.3901 18.5503C11.3701 18.3103 11.3401 18.0703 11.3201 17.8303C11.3201 17.7603 11.3001 17.6803 11.3001 17.6103C11.2701 17.3403 11.2401 17.0603 11.2001 16.7903C11.2001 16.7303 11.1801 16.6703 11.1801 16.6003C11.1501 16.3703 11.1201 16.1403 11.0901 15.9203C11.0801 15.8503 11.0701 15.7803 11.0601 15.7103C11.0201 15.4403 10.9801 15.1803 10.9301 14.9203C10.9201 14.8503 10.9101 14.7903 10.8901 14.7303C10.8501 14.5203 10.8101 14.3003 10.7701 14.1003C10.7601 14.0303 10.7401 13.9703 10.7301 13.9003C10.6801 13.6503 10.6201 13.4103 10.5601 13.1703C10.5401 13.1103 10.5301 13.0503 10.5101 12.9903C10.4601 12.7903 10.4101 12.6003 10.3501 12.4103C10.3401 12.3603 10.3201 12.3003 10.3101 12.2503C10.2401 12.0303 10.1701 11.8203 10.1001 11.6103C10.0801 11.5603 10.0601 11.5003 10.0401 11.4503C9.98009 11.2703 9.91009 11.1103 9.84009 10.9403C9.82009 10.9003 9.81009 10.8703 9.80009 10.8303C9.72009 10.6503 9.63009 10.4703 9.55009 10.3103C9.55009 10.2903 9.53009 10.2703 9.52009 10.2503H15.6001V10.2703ZM5.09009 24.0003C5.09009 14.9403 6.86009 10.2703 7.62009 10.2703C7.83009 10.2703 8.13009 10.6503 8.44009 11.3903C7.64009 13.2603 6.73009 17.4903 6.73009 24.0003C6.73009 30.5103 7.64009 34.7003 8.43009 36.5803C8.04009 37.4603 7.72009 37.7303 7.62009 37.7303C6.86009 37.7303 5.09009 33.0603 5.09009 24.0003ZM11.2201 31.1903C11.3701 30.0303 12.3501 29.1603 13.5101 29.1603H19.9601C19.8601 30.6403 19.7101 32.0303 19.5201 33.3203C19.3401 33.2303 19.1501 33.1603 18.9301 33.1603C18.2201 33.1603 17.6501 33.7403 17.6501 34.4403C17.6501 35.1403 18.2301 35.7303 18.9301 35.7303C18.9901 35.7303 19.0401 35.7003 19.0901 35.7003C19.0701 35.7803 19.0601 35.8603 19.0401 35.9403C19.0201 36.0103 19.0101 36.0803 18.9901 36.1503C18.9301 36.3903 18.8801 36.6303 18.8201 36.8603C18.7601 37.0903 18.7001 37.3003 18.6301 37.5103C18.6101 37.5903 18.5901 37.6703 18.5601 37.7403H9.51009C10.3901 36.1403 10.9101 33.5303 11.2001 31.1903H11.2201Z`, "#232323"],
      [`M12.0601 6.79002C11.7601 6.79002 11.4801 6.61002 11.3601 6.32002C11.2401 6.01002 11.1101 5.71002 10.9901 5.41002C10.8301 5.03002 11.0101 4.59002 11.3901 4.43002C11.7701 4.27002 12.2101 4.45002 12.3701 4.83002C12.5001 5.14002 12.6301 5.45002 12.7501 5.77002C12.9001 6.15002 12.7101 6.59002 12.3301 6.74002C12.2401 6.78002 12.1501 6.79002 12.0501 6.79002H12.0601Z`, "#046DE9"],
      [`M13.5 38.6001C13.43 38.6001 13.35 38.5901 13.28 38.5701C12.88 38.4501 12.66 38.0301 12.78 37.6301C12.99 36.9501 13.18 36.2701 13.36 35.5801C13.46 35.1801 13.88 34.9401 14.27 35.0401C14.67 35.1401 14.91 35.5501 14.81 35.9501C14.63 36.6601 14.43 37.3701 14.22 38.0701C14.12 38.3901 13.82 38.6001 13.5 38.6001ZM14.98 32.2901C14.98 32.2901 14.9 32.2901 14.86 32.2901C14.45 32.2201 14.17 31.8401 14.24 31.4301C14.35 30.7301 14.45 30.0301 14.54 29.3201C14.59 28.9101 14.95 28.6301 15.37 28.6601C15.78 28.7101 16.08 29.0801 16.03 29.4901C15.94 30.2201 15.84 30.9501 15.72 31.6701C15.66 32.0401 15.34 32.3001 14.98 32.3001V32.2901ZM15.59 25.8201H15.57C15.16 25.8101 14.83 25.4701 14.84 25.0501C14.84 24.7001 14.85 24.3501 14.85 24.0001C14.85 23.6501 14.85 23.2801 14.84 22.9301C14.84 22.5201 15.16 22.1701 15.57 22.1601H15.59C16 22.1601 16.33 22.4801 16.34 22.8901C16.34 23.2601 16.35 23.6301 16.35 24.0001C16.35 24.3701 16.35 24.7301 16.34 25.0901C16.33 25.5001 16 25.8201 15.59 25.8201ZM15.28 19.3401C14.9 19.3401 14.58 19.0601 14.54 18.6801C14.46 17.9701 14.36 17.2701 14.24 16.5701C14.17 16.1601 14.45 15.7801 14.86 15.7101C15.26 15.6401 15.65 15.9201 15.72 16.3301C15.84 17.0501 15.94 17.7801 16.03 18.5101C16.08 18.9201 15.78 19.2901 15.37 19.3401C15.34 19.3401 15.31 19.3401 15.28 19.3401ZM14.08 12.9601C13.75 12.9601 13.44 12.7401 13.35 12.4001C13.17 11.7101 12.98 11.0301 12.77 10.3501C12.65 9.95015 12.87 9.53015 13.27 9.41015C13.67 9.29015 14.09 9.51015 14.21 9.91015C14.42 10.6101 14.62 11.3101 14.81 12.0301C14.91 12.4301 14.67 12.8401 14.27 12.9401C14.21 12.9601 14.14 12.9601 14.08 12.9601Z`, "#046DE9"],
      [`M11.6801 43.6299C11.5801 43.6299 11.4801 43.6099 11.3901 43.5699C11.0101 43.4099 10.8301 42.9699 10.9901 42.5899C11.1201 42.2899 11.2401 41.9799 11.3601 41.6799C11.5101 41.2999 11.9501 41.1099 12.3301 41.2599C12.7101 41.4099 12.9001 41.8499 12.7501 42.2299C12.6301 42.5399 12.5001 42.8599 12.3701 43.1699C12.2501 43.4599 11.9701 43.6299 11.6801 43.6299Z`, "#046DE9"],
      [`M34.42 30.48C33.73 30.48 33.09 30.75 32.59 31.2C32.09 30.76 31.45 30.48 30.76 30.48C30.07 30.48 29.43 30.75 28.93 31.2C28.43 30.76 27.79 30.48 27.1 30.48C25.55 30.48 24.29 31.74 24.29 33.29C24.29 34.84 25.55 36.1 27.1 36.1C27.79 36.1 28.43 35.83 28.93 35.38C29.43 35.82 30.07 36.1 30.76 36.1C31.45 36.1 32.09 35.83 32.59 35.38C33.09 35.82 33.73 36.1 34.42 36.1C35.97 36.1 37.23 34.84 37.23 33.29C37.23 31.74 35.97 30.48 34.42 30.48ZM27.09 34.61C26.37 34.61 25.78 34.02 25.78 33.3C25.78 32.58 26.37 31.99 27.09 31.99C27.48 31.99 27.83 32.16 28.08 32.45C28.06 32.5 28.06 32.54 28.05 32.59C28.04 32.64 28.03 32.68 28.02 32.73C27.98 32.92 27.95 33.11 27.95 33.31C27.95 33.51 27.98 33.7 28.02 33.89C28.03 33.94 28.04 33.98 28.05 34.03C28.06 34.08 28.07 34.12 28.08 34.17C27.83 34.46 27.48 34.63 27.09 34.63V34.61ZM30.75 34.61C30.26 34.61 29.81 34.33 29.58 33.89C29.48 33.7 29.43 33.5 29.43 33.3C29.43 33.1 29.48 32.9 29.58 32.71C29.81 32.26 30.25 31.99 30.75 31.99C31.13 31.99 31.49 32.16 31.74 32.45C31.73 32.5 31.72 32.54 31.71 32.59C31.7 32.64 31.69 32.69 31.67 32.73C31.63 32.92 31.6 33.11 31.6 33.3C31.6 33.49 31.63 33.68 31.67 33.87C31.68 33.92 31.69 33.97 31.71 34.01C31.72 34.06 31.73 34.1 31.74 34.15C31.49 34.44 31.14 34.61 30.75 34.61ZM34.42 34.61C33.93 34.61 33.48 34.33 33.25 33.89C33.15 33.7 33.1 33.5 33.1 33.3C33.1 33.1 33.15 32.9 33.25 32.71C33.48 32.26 33.92 31.99 34.41 31.99C35.13 31.99 35.72 32.58 35.72 33.3C35.72 34.02 35.13 34.61 34.41 34.61H34.42Z`, "#232323"],
    ],
  },
  jacket: {
    viewBox: "234 0 44 44",
    paths: [
      [`M274.103 18.7199C273.903 18.5799 273.653 18.5399 273.423 18.6199C271.773 19.1799 269.993 19.5699 267.833 19.8399C267.453 19.8899 267.173 20.2099 267.173 20.5799V20.6599C267.173 20.6599 267.173 20.6899 267.173 20.7099C267.183 20.9199 267.543 25.8299 271.793 26.8499C271.853 26.8599 271.913 26.8699 271.973 26.8699C272.023 26.8699 272.063 26.8699 272.113 26.8599C272.653 26.7599 273.053 26.6099 273.553 26.4199L273.933 26.2799C274.233 26.1699 274.423 25.8899 274.423 25.5799V19.3299C274.423 19.0899 274.303 18.8599 274.113 18.7199H274.103Z`, "#B9CADD"],
      [`M245.493 14.9002C245.493 14.5402 245.243 14.2402 244.893 14.1702C240.693 13.3102 239.753 12.2802 239.753 11.9902C239.753 11.5802 239.413 11.2402 239.003 11.2402C238.593 11.2402 238.253 11.5802 238.253 11.9902V17.1602C238.253 17.6802 238.513 18.1602 238.973 18.6002C238.823 18.6002 238.683 18.6402 238.563 18.7302C238.363 18.8702 238.253 19.1002 238.253 19.3402V33.7602C238.253 35.0302 239.613 36.0502 242.403 36.8702C242.473 36.8902 242.543 36.9002 242.613 36.9002C242.773 36.9002 242.933 36.8502 243.063 36.7502C243.253 36.6102 243.363 36.3902 243.363 36.1502V26.2802C243.363 26.0802 243.283 25.8902 243.133 25.7402C243.133 25.7402 243.123 25.7402 243.113 25.7302C245.253 23.9302 245.483 20.8802 245.493 20.7202C245.493 20.7002 245.493 20.6102 245.493 20.6002C245.493 20.5002 245.473 20.4102 245.443 20.3202C245.473 20.2402 245.493 20.1602 245.493 20.0802V14.9102V14.9002Z`, "#B9CADD"],
      [`M256.333 7.3098C250.073 7.3098 238.243 8.2898 238.243 11.9898V33.7598C238.243 34.1698 238.583 34.5098 238.993 34.5098C239.403 34.5098 239.743 34.1698 239.743 33.7598V26.6198C240.723 26.8998 241.643 27.0398 242.483 27.0398C243.733 27.0398 244.823 26.7398 245.753 26.1298C247.713 24.8398 248.353 22.5698 248.563 21.4198C250.113 21.5898 251.673 21.6998 253.123 21.7698V37.2598C253.123 37.6698 253.463 38.0098 253.873 38.0098C254.283 38.0098 254.623 37.6698 254.623 37.2598V34.4298C257.383 34.1198 259.533 31.7798 259.533 28.9398V21.7698C260.983 21.6998 262.553 21.5898 264.093 21.4198C264.293 22.5698 264.933 24.8398 266.903 26.1298C267.833 26.7398 268.923 27.0398 270.173 27.0398C271.013 27.0398 271.933 26.8998 272.913 26.6198V33.7598C272.913 34.1698 273.253 34.5098 273.663 34.5098C274.073 34.5098 274.413 34.1698 274.413 33.7598V11.9798C274.413 8.2798 262.583 7.2998 256.323 7.2998L256.333 7.3098ZM272.923 17.1498C272.923 17.5998 271.873 18.2398 269.883 18.8198V15.2198C271.093 14.8898 272.143 14.4998 272.923 14.0298V17.1498ZM262.003 20.1098V16.4298C264.163 16.2598 266.403 15.9898 268.373 15.5798V19.1998C266.693 19.5798 264.563 19.9098 262.003 20.1098ZM260.503 16.5298V20.2098C259.203 20.2798 257.823 20.3298 256.333 20.3298C254.843 20.3298 253.463 20.2898 252.163 20.2098V16.5298C253.683 16.6198 255.113 16.6598 256.333 16.6598C257.553 16.6598 258.983 16.6198 260.503 16.5298ZM244.293 19.1998V15.5798C246.263 15.9898 248.503 16.2698 250.663 16.4298V20.1098C248.103 19.9098 245.973 19.5798 244.293 19.1998ZM239.743 14.0298C240.523 14.4998 241.573 14.8898 242.783 15.2198V18.8198C240.783 18.2398 239.743 17.5998 239.743 17.1498V14.0298ZM244.923 24.8598C243.663 25.6798 241.923 25.7298 239.743 25.0298V19.1998C241.363 20.1698 244.103 20.8198 247.063 21.2298C246.883 22.1598 246.373 23.9298 244.913 24.8698L244.923 24.8598ZM258.043 28.9198C258.043 30.9298 256.563 32.5898 254.633 32.8898V21.8098C255.233 21.8298 255.813 21.8298 256.343 21.8298C256.873 21.8298 257.443 21.8298 258.053 21.8098V28.9298L258.043 28.9198ZM267.743 24.8598C266.293 23.9098 265.773 22.1498 265.593 21.2198C268.553 20.8098 271.303 20.1698 272.913 19.1898V25.0198C270.733 25.7198 268.993 25.6698 267.733 24.8498L267.743 24.8598Z`, "#232323"],
      [`M255.643 18.75C255.683 18.84 255.733 18.92 255.803 18.99C255.873 19.06 255.953 19.12 256.053 19.15C256.143 19.19 256.233 19.21 256.333 19.21C256.433 19.21 256.533 19.19 256.623 19.15C256.713 19.12 256.793 19.06 256.863 18.99C256.933 18.92 256.993 18.84 257.023 18.75C257.063 18.66 257.083 18.56 257.083 18.46C257.083 18.36 257.063 18.26 257.023 18.17C256.993 18.08 256.933 18 256.863 17.93C256.793 17.86 256.713 17.81 256.623 17.77C256.433 17.69 256.233 17.69 256.053 17.77C255.953 17.81 255.873 17.86 255.803 17.93C255.733 18 255.683 18.08 255.643 18.17C255.603 18.26 255.583 18.36 255.583 18.46C255.583 18.56 255.603 18.66 255.643 18.75Z`, "#232323"],
      [`M251.283 10.6504C250.593 10.6004 249.923 10.5404 249.263 10.4804C248.853 10.4304 248.483 10.7404 248.443 11.1504C248.403 11.5604 248.703 11.9304 249.113 11.9704C249.783 12.0404 250.473 12.1004 251.173 12.1504C251.193 12.1504 251.213 12.1504 251.223 12.1504C251.613 12.1504 251.943 11.8504 251.973 11.4504C252.003 11.0404 251.693 10.6804 251.273 10.6504H251.283Z`, "#046DE9"],
      [`M249.183 4.81038C249.183 4.81038 249.233 4.81038 249.263 4.81038C249.913 4.74038 250.583 4.69038 251.283 4.64038C251.693 4.61038 252.013 4.25038 251.983 3.84038C251.953 3.43038 251.583 3.13038 251.183 3.14038C250.473 3.19038 249.783 3.25038 249.113 3.32038C248.703 3.36038 248.403 3.73038 248.443 4.14038C248.483 4.53038 248.813 4.81038 249.193 4.81038H249.183Z`, "#046DE9"],
      [`M245.283 9.90031C244.583 9.77031 243.923 9.62031 243.333 9.46031C242.933 9.35031 242.523 9.59031 242.413 9.99031C242.303 10.3903 242.543 10.8003 242.943 10.9103C243.563 11.0803 244.253 11.2303 244.993 11.3703C245.043 11.3703 245.093 11.3803 245.133 11.3803C245.483 11.3803 245.803 11.1303 245.873 10.7703C245.953 10.3603 245.683 9.97031 245.283 9.89031V9.90031Z`, "#046DE9"],
      [`M243.133 5.84014C243.193 5.84014 243.263 5.84014 243.323 5.81014C243.913 5.65014 244.563 5.51014 245.273 5.37014C245.683 5.29014 245.943 4.90014 245.873 4.49014C245.793 4.08014 245.403 3.81014 244.993 3.90014C244.253 4.04014 243.573 4.20014 242.943 4.36014C242.543 4.47014 242.303 4.88014 242.413 5.28014C242.503 5.62014 242.803 5.84014 243.133 5.84014Z`, "#046DE9"],
      [`M239.743 7.64005C239.743 7.55005 239.823 7.43005 239.953 7.29005C240.253 7.00005 240.253 6.52005 239.953 6.23005C239.663 5.94005 239.183 5.93005 238.893 6.23005C238.453 6.66005 238.233 7.14006 238.233 7.65006C238.233 8.16006 238.453 8.64005 238.903 9.08005C239.053 9.22005 239.233 9.29005 239.423 9.29005C239.613 9.29005 239.813 9.21006 239.963 9.06006C240.253 8.76006 240.243 8.29006 239.953 8.00005C239.813 7.86005 239.733 7.74006 239.733 7.65006L239.743 7.64005Z`, "#046DE9"],
      [`M257.323 10.8103C256.993 10.8103 256.663 10.8103 256.333 10.8103C256.003 10.8103 255.673 10.8103 255.343 10.8103C254.953 10.8003 254.593 11.1403 254.583 11.5503C254.583 11.9603 254.913 12.3003 255.323 12.3103C255.653 12.3103 255.993 12.3103 256.333 12.3103C256.673 12.3103 257.013 12.3103 257.343 12.3103C257.753 12.3103 258.093 11.9603 258.083 11.5503C258.073 11.1403 257.723 10.7803 257.323 10.8103Z`, "#046DE9"],
      [`M263.553 3.32039C262.883 3.25039 262.193 3.19039 261.483 3.14039C261.073 3.13039 260.713 3.42039 260.683 3.84039C260.653 4.25039 260.963 4.61039 261.383 4.64039C262.073 4.69039 262.753 4.75039 263.403 4.81039C263.433 4.81039 263.453 4.81039 263.483 4.81039C263.863 4.81039 264.193 4.52039 264.233 4.14039C264.273 3.73039 263.973 3.36039 263.563 3.32039H263.553Z`, "#046DE9"],
      [`M273.753 6.22043C273.463 5.93043 272.983 5.93043 272.693 6.22043C272.403 6.51043 272.403 6.99043 272.693 7.28043C272.833 7.41043 272.903 7.54043 272.903 7.63043C272.903 7.72043 272.823 7.84043 272.683 7.98043C272.383 8.27043 272.383 8.74043 272.673 9.04043C272.823 9.19043 273.013 9.27043 273.213 9.27043C273.413 9.27043 273.593 9.20043 273.733 9.06043C274.183 8.62043 274.403 8.14043 274.403 7.64043C274.403 7.13043 274.183 6.66043 273.743 6.22043H273.753Z`, "#046DE9"],
      [`M269.723 4.37006C269.103 4.20006 268.413 4.05006 267.673 3.91006C267.263 3.83006 266.873 4.10006 266.793 4.50006C266.713 4.91006 266.983 5.30006 267.393 5.38006C268.093 5.51006 268.753 5.66006 269.343 5.82006C269.403 5.84006 269.473 5.85006 269.533 5.85006C269.863 5.85006 270.173 5.63006 270.253 5.29006C270.363 4.89006 270.123 4.48006 269.723 4.37006Z`, "#046DE9"],
      [`M269.333 9.47033C268.743 9.63033 268.083 9.77033 267.383 9.91033C266.973 9.99033 266.713 10.3803 266.793 10.7903C266.863 11.1503 267.173 11.4003 267.533 11.4003C267.583 11.4003 267.623 11.4003 267.673 11.3903C268.413 11.2503 269.093 11.0903 269.723 10.9303C270.123 10.8203 270.363 10.4103 270.253 10.0103C270.143 9.61033 269.733 9.37033 269.333 9.48033V9.47033Z`, "#046DE9"],
      [`M263.393 10.4701C262.743 10.5401 262.073 10.5901 261.373 10.6401C260.963 10.6701 260.643 11.0301 260.673 11.4401C260.703 11.8401 261.033 12.1401 261.423 12.1401C261.443 12.1401 261.463 12.1401 261.473 12.1401C262.183 12.0901 262.873 12.0301 263.533 11.9601C263.943 11.9201 264.243 11.5501 264.203 11.1401C264.163 10.7301 263.793 10.4201 263.383 10.4701H263.393Z`, "#046DE9"],
      [`M257.343 2.97021C257.013 2.97021 256.673 2.97021 256.333 2.97021C255.993 2.97021 255.653 2.97021 255.323 2.97021C254.913 2.97021 254.573 3.31021 254.583 3.73021C254.583 4.14021 254.923 4.47021 255.333 4.47021C255.663 4.47021 255.993 4.47021 256.333 4.47021C256.673 4.47021 257.003 4.47021 257.333 4.47021C257.743 4.47021 258.083 4.14021 258.083 3.73021C258.083 3.32021 257.753 2.98021 257.343 2.97021Z`, "#046DE9"],
    ],
  },
  shield: {
    viewBox: "470 0 44 44",
    paths: [
      [`M482.366 17.5898C482.296 17.2798 482.436 16.9598 482.706 16.7898L484.986 15.3698L481.976 13.1898C481.656 12.9598 481.566 12.5198 481.786 12.1798L484.906 7.27979L481.926 8.38979L478.756 13.3798L482.676 16.2198L479.446 18.2298C479.446 18.2298 481.646 28.3398 492.686 36.8898V33.9298C484.336 26.0598 482.466 17.9798 482.386 17.5998L482.366 17.5898Z`, "#B9CADD"],
      [`M474.957 22.4298C474.647 22.4298 474.357 22.2398 474.247 21.9298L473.917 20.9898C473.777 20.5998 473.987 20.1698 474.377 20.0298C474.767 19.8898 475.197 20.0998 475.337 20.4898L475.667 21.4398C475.807 21.8298 475.597 22.2598 475.207 22.3898C475.127 22.4198 475.047 22.4298 474.957 22.4298Z`, "#046DE9"],
      [`M484.187 37.2198C484.007 37.2198 483.817 37.1498 483.677 37.0198C483.177 36.5498 482.697 36.0798 482.247 35.6198C481.957 35.3198 481.967 34.8498 482.267 34.5598C482.567 34.2698 483.037 34.2798 483.327 34.5798C483.757 35.0298 484.217 35.4798 484.697 35.9198C484.997 36.1998 485.017 36.6798 484.737 36.9798C484.587 37.1398 484.387 37.2198 484.187 37.2198ZM480.247 32.8598C480.017 32.8598 479.797 32.7598 479.647 32.5598C479.237 32.0098 478.847 31.4598 478.497 30.9198C478.267 30.5698 478.367 30.1098 478.707 29.8798C479.057 29.6498 479.517 29.7498 479.747 30.0898C480.087 30.6098 480.457 31.1298 480.847 31.6498C481.097 31.9798 481.027 32.4498 480.697 32.6998C480.567 32.7998 480.407 32.8498 480.247 32.8498V32.8598ZM477.167 27.8598C476.887 27.8598 476.627 27.7098 476.497 27.4398C476.187 26.8198 475.907 26.2098 475.657 25.6198C475.497 25.2398 475.667 24.7998 476.047 24.6298C476.427 24.4698 476.867 24.6398 477.037 25.0198C477.277 25.5798 477.547 26.1598 477.837 26.7598C478.017 27.1298 477.867 27.5798 477.497 27.7598C477.387 27.8098 477.277 27.8398 477.167 27.8398V27.8598Z`, "#046DE9"],
      [`M488.017 40.3097C487.867 40.3097 487.717 40.2697 487.587 40.1697C487.307 39.9697 487.037 39.7697 486.767 39.5697C486.437 39.3197 486.367 38.8497 486.607 38.5197C486.847 38.1897 487.327 38.1197 487.657 38.3597C487.917 38.5497 488.187 38.7497 488.457 38.9397C488.797 39.1797 488.877 39.6497 488.637 39.9797C488.487 40.1897 488.257 40.2997 488.027 40.2997L488.017 40.3097Z`, "#046DE9"],
      [`M510.377 22.4301C510.297 22.4301 510.207 22.4201 510.127 22.3901C509.737 22.2501 509.527 21.8301 509.667 21.4401L509.997 20.5001C510.137 20.1101 510.567 19.9001 510.957 20.0401C511.347 20.1801 511.557 20.6001 511.417 21.0001L511.087 21.9401C510.977 22.2501 510.687 22.4401 510.377 22.4401V22.4301Z`, "#046DE9"],
      [`M501.147 37.2199C500.947 37.2199 500.747 37.1399 500.597 36.9799C500.317 36.6799 500.337 36.1999 500.637 35.9199C501.117 35.4699 501.577 35.0299 502.007 34.5799C502.297 34.2799 502.767 34.2699 503.067 34.5599C503.367 34.8499 503.377 35.3199 503.087 35.6199C502.637 36.0899 502.157 36.5599 501.657 37.0199C501.517 37.1499 501.327 37.2199 501.147 37.2199ZM505.087 32.8599C504.927 32.8599 504.777 32.8099 504.637 32.7099C504.307 32.4599 504.237 31.9899 504.487 31.6599C504.877 31.1299 505.247 30.6099 505.587 30.0999C505.817 29.7499 506.277 29.6599 506.627 29.8899C506.977 30.1199 507.067 30.5799 506.837 30.9299C506.477 31.4699 506.097 32.0199 505.687 32.5699C505.537 32.7699 505.317 32.8699 505.087 32.8699V32.8599ZM508.167 27.8599C508.057 27.8599 507.947 27.8299 507.837 27.7799C507.467 27.5999 507.317 27.1499 507.497 26.7799C507.797 26.1799 508.057 25.5999 508.297 25.0399C508.457 24.6599 508.897 24.4899 509.287 24.6499C509.667 24.8099 509.847 25.2499 509.677 25.6399C509.427 26.2199 509.147 26.8299 508.837 27.4599C508.707 27.7199 508.437 27.8799 508.167 27.8799V27.8599Z`, "#046DE9"],
      [`M497.317 40.31C497.077 40.31 496.847 40.2 496.707 39.99C496.467 39.65 496.547 39.18 496.887 38.95C497.157 38.76 497.427 38.57 497.677 38.37C498.007 38.12 498.477 38.19 498.727 38.52C498.977 38.85 498.907 39.32 498.577 39.57C498.307 39.77 498.037 39.97 497.747 40.17C497.617 40.26 497.467 40.31 497.317 40.31Z`, "#046DE9"],
      [`M496.947 29.56C497.017 29.42 497.097 29.27 497.167 29.13C497.177 29.1 497.187 29.08 497.207 29.06C501.567 19.81 501.717 11.46 501.477 7.66997L498.667 6.62997C498.337 6.50997 497.967 6.72997 497.997 7.03997C498.297 9.82997 498.957 20.64 492.667 32.35V35.38C494.767 33.41 496.217 30.96 496.947 29.56Z`, "#B9CADD"],
      [`M508.616 33.8604H500.396C499.986 33.8604 499.646 34.2004 499.646 34.6104C499.646 35.0204 499.986 35.3604 500.396 35.3604H508.616C509.026 35.3604 509.366 35.0204 509.366 34.6104C509.366 34.2004 509.026 33.8604 508.616 33.8604Z`, "#232323"],
      [`M510.416 8.96012L504.276 8.33012L504.056 7.98012C503.966 7.84012 503.836 7.74012 503.686 7.68012L498.926 5.91012C498.506 5.75012 498.036 5.82012 497.686 6.09012C497.666 6.11012 497.646 6.13012 497.626 6.15012C494.576 5.61012 490.746 5.61012 487.696 6.15012C487.676 6.13012 487.666 6.11012 487.636 6.09012C487.286 5.82012 486.816 5.75012 486.396 5.91012L481.636 7.68012C481.486 7.74012 481.356 7.84012 481.266 7.98012L481.046 8.33012L474.906 8.96012C474.496 9.00012 474.196 9.37012 474.236 9.78012C474.276 10.1701 474.606 10.4501 474.986 10.4501C475.016 10.4501 475.036 10.4501 475.066 10.4501L480.026 9.94012L478.096 12.9701C477.886 13.3001 477.966 13.7501 478.286 13.9801L481.296 16.1601L479.016 17.5801C478.936 17.6301 478.876 17.6901 478.816 17.7701C478.796 17.7901 478.786 17.8101 478.776 17.8401C478.746 17.8901 478.716 17.9501 478.696 18.0101C478.696 18.0401 478.676 18.0601 478.676 18.0901C478.666 18.1501 478.666 18.2101 478.676 18.2801C478.676 18.3101 478.676 18.3301 478.676 18.3601V18.3801C478.766 18.8001 481.036 28.6701 491.896 37.2301V41.6401C491.896 42.0501 492.236 42.3901 492.646 42.3901C493.056 42.3901 493.396 42.0501 493.396 41.6401V37.2301C504.256 28.6701 506.526 18.8001 506.616 18.3801V18.3601C506.616 18.3301 506.616 18.3101 506.616 18.2801C506.616 18.2201 506.616 18.1501 506.616 18.0901C506.616 18.0601 506.606 18.0401 506.596 18.0101C506.576 17.9501 506.556 17.8901 506.516 17.8401C506.506 17.8201 506.496 17.7901 506.476 17.7701C506.426 17.7001 506.356 17.6301 506.276 17.5801L503.996 16.1601L507.006 13.9801C507.326 13.7501 507.416 13.3101 507.196 12.9701L505.266 9.94012L510.226 10.4501C510.226 10.4501 510.276 10.4501 510.306 10.4501C510.686 10.4501 511.016 10.1601 511.056 9.78012C511.096 9.37012 510.796 9.00012 510.386 8.96012H510.416ZM480.296 18.5701L482.586 17.1401L483.056 16.8501L484.806 15.7601C485.156 15.5401 485.266 15.0801 485.046 14.7301C484.826 14.3801 484.366 14.2701 484.016 14.4901L482.696 15.3101L479.756 13.1801L482.416 9.00012L486.546 7.47012C486.546 7.47012 486.546 7.53012 486.546 7.55012C486.546 7.63012 486.536 7.73012 486.526 7.81012C486.516 7.98012 486.496 8.15012 486.486 8.34012C486.486 8.45012 486.476 8.57012 486.466 8.69012C486.456 8.88012 486.446 9.08012 486.436 9.29012C486.436 9.43012 486.436 9.57012 486.426 9.72012C486.426 9.94012 486.426 10.1601 486.416 10.3901C486.416 10.5501 486.416 10.7201 486.416 10.8901C486.416 11.1301 486.416 11.3801 486.416 11.6301C486.416 11.8101 486.426 12.0001 486.436 12.1901C486.436 12.4501 486.456 12.7201 486.476 13.0001C486.486 13.2001 486.496 13.4101 486.516 13.6201C486.536 13.9101 486.556 14.2001 486.586 14.5001C486.606 14.7201 486.626 14.9401 486.646 15.1601C486.676 15.4701 486.716 15.7801 486.756 16.1001C486.786 16.3301 486.816 16.5701 486.846 16.8001C486.886 17.1301 486.946 17.4601 486.996 17.8001C487.036 18.0501 487.076 18.2901 487.116 18.5401C487.176 18.8901 487.246 19.2401 487.316 19.6001C487.366 19.8501 487.416 20.1101 487.476 20.3601C487.556 20.7301 487.646 21.1001 487.736 21.4801C487.796 21.7401 487.856 22.0001 487.926 22.2601C488.026 22.6501 488.146 23.0501 488.256 23.4401C488.336 23.7001 488.406 23.9601 488.486 24.2301C488.616 24.6501 488.756 25.0701 488.906 25.5001C488.996 25.7501 489.066 26.0001 489.166 26.2601C489.336 26.7401 489.536 27.2301 489.726 27.7201C489.806 27.9301 489.876 28.1301 489.966 28.3401C490.256 29.0301 490.556 29.7301 490.896 30.4401C490.996 30.6601 491.126 30.8901 491.236 31.1101C491.466 31.5701 491.686 32.0401 491.936 32.5101V35.3001C483.606 28.3401 480.906 20.5801 480.316 18.5501L480.296 18.5701ZM502.646 15.3101L501.326 14.4901C500.976 14.2701 500.516 14.3801 500.296 14.7301C500.076 15.0801 500.186 15.5401 500.536 15.7601L502.286 16.8501L502.756 17.1401L505.046 18.5701C504.456 20.6001 501.756 28.3601 493.426 35.3201V32.5301C493.656 32.0901 493.866 31.6501 494.086 31.2101C494.206 30.9601 494.346 30.7101 494.456 30.4701C494.786 29.7701 495.096 29.0701 495.386 28.3801C495.466 28.1801 495.536 27.9901 495.616 27.7901C495.816 27.2901 496.016 26.7901 496.186 26.3001C496.276 26.0401 496.356 25.7901 496.446 25.5401C496.586 25.1201 496.736 24.6901 496.866 24.2801C496.946 24.0101 497.016 23.7501 497.096 23.4801C497.206 23.0901 497.326 22.7001 497.426 22.3201C497.496 22.0501 497.556 21.7801 497.626 21.5201C497.716 21.1501 497.806 20.7801 497.886 20.4301C497.946 20.1601 497.996 19.9001 498.046 19.6401C498.116 19.2901 498.186 18.9501 498.246 18.6101C498.296 18.3501 498.336 18.1001 498.376 17.8401C498.426 17.5101 498.476 17.1901 498.526 16.8701C498.556 16.6201 498.586 16.3701 498.616 16.1301C498.656 15.8301 498.686 15.5301 498.716 15.2301C498.736 14.9901 498.766 14.7601 498.786 14.5201C498.806 14.2401 498.836 13.9601 498.856 13.6901C498.876 13.4701 498.886 13.2501 498.896 13.0301C498.906 12.7701 498.926 12.5201 498.936 12.2701C498.936 12.0601 498.946 11.8601 498.956 11.6601C498.956 11.4201 498.956 11.2001 498.966 10.9701C498.966 10.7801 498.966 10.6001 498.966 10.4201C498.966 10.2101 498.966 10.0101 498.966 9.81012C498.966 9.64012 498.966 9.48012 498.956 9.32012C498.956 9.13012 498.946 8.96012 498.936 8.79012C498.936 8.64012 498.926 8.50012 498.916 8.37012C498.916 8.21012 498.896 8.06012 498.886 7.92012C498.886 7.80012 498.866 7.68012 498.856 7.57012C498.856 7.54012 498.856 7.51012 498.856 7.48012L502.986 9.01012L505.646 13.1901L502.706 15.3201L502.646 15.3101Z`, "#232323"],
    ],
  },
};

function TailorGlyph({ name }) {
  const glyph = TAILOR_GLYPHS[name] ?? TAILOR_GLYPHS.hem;
  return (
    <svg className="tailor-glyph" viewBox={glyph.viewBox} fill="none" aria-hidden="true">
      {glyph.paths.map(([d, fill]) => (
        <path key={d} d={d} fill={fill} />
      ))}
    </svg>
  );
}
function lookPieceBrand(item) {
  return item.brand || "Men's Wearhouse";
}

function lookPieceTitle(item) {
  const name = item.name ?? "";
  const color = item.color ?? "";
  if (!color || name.toLowerCase().includes(color.toLowerCase())) return name;
  return `${color} ${name}`.replace(/\s+/g, " ").trim();
}

function pairNote(note, occasion) {
  if (!note) return "";
  if (occasion && OCCASION_PHRASES[occasion]) {
    return `For ${OCCASION_PHRASES[occasion]}, ${note.charAt(0).toLowerCase()}${note.slice(1)}`;
  }
  return note;
}

function lookPiecesSentence(look, occasion) {
  if (look?.fromOccasion && look.occasionNote) return look.occasionNote;
  return pairNote(look?.note, occasion);
}

// Quiz answers as they read in the look heading ("Your work look, pulled together").
const LOOK_HEADING_OCCASION = {
  business: "work",
  wedding: "wedding",
  funeral: "funeral",
  prom: "prom",
  mixed: "all-purpose",
  formal: "black-tie",
  special: "special-event",
};

function lookHeading(occasionKey) {
  const phrase = LOOK_HEADING_OCCASION[occasionKey];
  return phrase ? `Your ${phrase} look, pulled together` : "Your look, pulled together";
}

function SuitOptions({ tailoringId, onTailoring, look, addedLooks, onOpenLook, onRemoveLook, occasion, occasionKey, showSuggestion = true }) {
  const items = look?.items ?? [];
  const tailoringBlock = (
    <>
      <div className="expand-head">
        <h3>Add Tailoring</h3>
        <p>Optional Add Ons</p>
      </div>
      <div className="tailor-row">
        {CARD_TAILORING.map((option) => {
          const selected = tailoringId === option.id;
          const classes = [
            "tailor-card",
            option.recommended && showSuggestion ? "is-recommended" : "",
            selected ? "is-selected" : "",
          ].filter(Boolean).join(" ");
          return (
            <article className={classes} key={option.id}>
              {option.recommended && showSuggestion && <span className="tailor-badge">Recommended</span>}
              <span className="tailor-icon">
                <TailorGlyph name={option.icon} />
              </span>
              <div className="tailor-copy">
                <div className="tailor-title">
                  <h4>{option.name}</h4>
                  <strong>{formatPrice(option.price)}</strong>
                </div>
                <p>{option.body}</p>
              </div>
              <button
                className={`card-plus tailor-add${selected ? " is-on" : ""}`}
                type="button"
                aria-pressed={selected}
                aria-label={selected ? `Remove ${option.name}` : `Add ${option.name}`}
                onClick={() => onTailoring(option.id)}
              >
                {selected ? (
                  <svg viewBox="0 0 14 14" aria-hidden="true">
                    <path fill="currentColor" d="M5.2 10.4 2.1 7.3 1 8.4l4.2 4.2L13 4.8 11.9 3.7 5.2 10.4Z" />
                  </svg>
                ) : (
                  <svg viewBox="0 0 14 14" aria-hidden="true">
                    <path fill="currentColor" d="M6 1h2v5h5v2H8v5H6V8H1V6h5V1Z" />
                  </svg>
                )}
              </button>
            </article>
          );
        })}
      </div>
    </>
  );
  const lookBlock = items.length > 0 ? (
        <>
          <div className="pair-head">
            <h3>{lookHeading(occasionKey)}</h3>
            <p>{lookPiecesSentence(look, occasion)}</p>
          </div>
          <div className="pair-row">
            {items.map((item) => {
              const selection = addedLooks[item.id];
              const added = Boolean(selection);
              const title = lookPieceTitle(item);
              const profile = lookProfile(item);
              const pickedColor = selection?.color || item.color;
              const pickedSize = selection?.size || "";
              const pickedQty = selection?.quantity || 1;
              const pickedVas = vasSummary(selection);
              const pickedLine = [`Qty: ${pickedQty}`, pickedSize, pickedColor, pickedVas].filter(Boolean).join(" · ");
              return (
                <article
                  className={`pair-card${added ? " is-on" : ""}`}
                  key={item.id}
                  onClick={() => {
                    if (!added) onOpenLook(item);
                  }}
                >
                  <div className="pair-photo">
                    <img src={item.image} alt="" />
                  </div>
                  <div className="pair-copy">
                    <span className="pair-brand">{lookPieceBrand(item)}</span>
                    <span className="pair-name">{title}</span>
                    <span className="pair-price">{formatPrice(item.price)}</span>
                    {profile.promo && (
                      <button
                        type="button"
                        className="pair-promo"
                        onClick={(event) => event.stopPropagation()}
                      >
                        {profile.promo}
                      </button>
                    )}
                    {added && (
                      <p className="pair-picked">
                        <span>{pickedLine}</span>
                        <button
                          type="button"
                          className="pair-edit"
                          onClick={(event) => {
                            event.stopPropagation();
                            onOpenLook(item, event);
                          }}
                        >
                          Edit
                        </button>
                      </p>
                    )}
                  </div>
                  <button
                    className={`card-plus pair-add${added ? " is-on" : ""}`}
                    type="button"
                    aria-pressed={added}
                    aria-label={added ? `Remove ${title}` : `Add ${title}`}
                    onClick={(event) => {
                      event.stopPropagation();
                      if (added) onRemoveLook(item.id);
                      else onOpenLook(item, event);
                    }}
                  >
                    {added ? (
                      <svg viewBox="0 0 14 14" aria-hidden="true">
                        <path fill="currentColor" d="M5.2 10.4 2.1 7.3 1 8.4l4.2 4.2L13 4.8 11.9 3.7 5.2 10.4Z" />
                      </svg>
                    ) : (
                      <svg viewBox="0 0 14 14" aria-hidden="true">
                        <path fill="currentColor" d="M6 1h2v5h5v2H8v5H6V8H1V6h5V1Z" />
                      </svg>
                    )}
                  </button>
                </article>
              );
            })}
          </div>
        </>
  ) : null;
  // v3: tailoring tiers (Fit Essentials, Signature Fit, Custom-Level Fit) are not offered here.
  void tailoringBlock;
  void showSuggestion;
  return lookBlock;
}

const OCCASION_PHRASES = {
  wedding: "your upcoming wedding",
  funeral: "a funeral or memorial",
  work: "work",
  business: "work",
  formal: "a black-tie evening",
  milestone: "a graduation or prom",
  versatile: "all-purpose events",
  travel: "travel",
  prom: "prom",
  mixed: "all-purpose events",
  special: "a special event",
};

const FIT_WORDS = {
  skinny: "slim-fit",
  close: "slim-fit",
  balanced: "modern-fit",
  roomy: "classic-fit",
  executive: "classic-fit",
};

const FEEL_PRIORITY = {
  executive: "comfort",
  roomy: "comfort",
  skinny: "a sharper shape",
  close: "a sharper shape",
  balanced: "room to move",
};

const ISSUE_PRIORITY = {
  broadShoulders: "your shoulders",
  fullerMidsection: "the waist",
  runsLong: "sleeve length",
  runsShort: "sleeve length",
  athleticBuild: "the waist",
  waistPinch: "the waist",
  pantsLong: "pant length",
  pantsShort: "pant length",
  seatThighs: "the hips and thighs",
};

function preferredColorPhrase(answers) {
  const labels = (answers.colors?.prefer ?? []).slice(0, 2).map((value) => {
    const option = questions.colors.options.find((item) => item.value === value);
    return String(option?.label ?? value).toLowerCase();
  }).filter(Boolean);
  if (labels.length === 0) return "";
  if (labels.length === 1) return labels[0];
  return `${labels[0]} and ${labels[1]}`;
}

function priorityPhrase(answers) {
  const issues = [...selectedIssues(answers.fitIssues), ...selectedIssues(answers.pantsFit)];
  const fromIssue = issues.map((issue) => ISSUE_PRIORITY[issue]).find(Boolean);
  if (fromIssue) return fromIssue;
  const feel = feelsOf(answers)[0];
  return feel ? FEEL_PRIORITY[feel] ?? "" : "";
}

function matchLede(answers) {
  const occasionKey = resolvedOccasion(answers) || answers.occasion;
  const occasion = occasionKey ? OCCASION_PHRASES[occasionKey] : "";
  const feels = feelsOf(answers);
  const fit = feels.length === 1 ? FIT_WORDS[feels[0]] ?? "" : "";
  const color = preferredColorPhrase(answers);
  const priority = color ? "" : priorityPhrase(answers);
  const suits = fit ? `${fit} suits` : "suits";
  let sentence = occasion ? `For ${occasion}, we found ${suits}` : `We found ${suits}`;
  if (color) sentence += ` in ${color}`;
  if (priority) sentence += ` that keep ${priority} in mind`;
  return `${sentence}.`;
}

function rentalStepDetail(stepId, dates) {
  const ready = dates && !dates.past ? formatDate(dates.ready) : null;
  const event = dates && !dates.past ? formatDate(dates.event) : null;
  const returnBy = dates && !dates.past ? formatDate(dates.returnBy) : null;
  switch (stepId) {
    case "reserve":
      return event ? `Check out today to hold this look for ${event}.` : "Check out to hold this look for your event.";
    case "fitted":
      return "Book a free fitting. We measure you and confirm every size.";
    case "pickup":
      return ready ? `Ready ${ready} for pickup in store, or delivered to your door.` : "Ready 3–4 days before your event, in store or delivered.";
    case "return":
      return returnBy ? `Return it ${returnBy}, in store or by mail.` : "Return it the day after your event, in store or by mail.";
    default:
      return "";
  }
}

function HowToRent({ dates }) {
  return (
    <ol className="rent-steps">
      {RENTAL_STEPS.map((step, index) => (
        <li className="rent-step" key={step.id}>
          <img src={step.icon} alt="" />
          <span className="rent-step-number">Step {index + 1}</span>
          <strong>{step.title}</strong>
          <span className="rent-step-detail">{rentalStepDetail(step.id, dates)}</span>
        </li>
      ))}
    </ol>
  );
}

function TailoringOptions({ suggestedId, suggestedReason, tailoringId, onSelect }) {
  return (
    <fieldset className="rail-block tailoring-set">
      <legend className="rail-section-title">Tailoring</legend>
      <div className="rate-row">
        {TAILORING_CHOICES.map((option) => {
          const suggested = option.id === suggestedId;
          const selected = option.id === tailoringId;
          return (
            <label className={`rate-card rate-choice${selected ? " is-selected" : ""}${suggested ? " is-suggested" : ""}`} key={option.id}>
              <input
                className="tier-radio"
                type="radio"
                name="tailoring-tier"
                value={option.id}
                checked={selected}
                onChange={() => onSelect(option.id)}
              />
              <span className="rate-choice-copy">
                <span className="rate-name">
                  {option.name}
                  {suggested && suggestedReason && <span className="tier-tag">{`Recommended · ${suggestedReason}`}</span>}
                </span>
                <span className="rate-plain">{option.detail}</span>
              </span>
              <span className="rate-choice-price">{option.price ? formatPrice(option.price) : "Included"}</span>
            </label>
          );
        })}
      </div>
    </fieldset>
  );
}

function RentalPackage({ pack, pieces, price }) {
  return (
    <div className="rail-block">
      <article className="rate-card rental-package">
        <h3 className="rate-name">{pack?.label ?? "Rental package"}</h3>
        <p className="rate-plain">{pack?.detail ?? "Jacket and pants come with every rental."}</p>
        <ul className="rate-includes">
          <li className="rate-include">
            <img src="/icons/mw/suits-bundle.png" alt="" />
            <span>Jacket and pants</span>
          </li>
          {pieces.map((piece) => (
            <li className="rate-include" key={piece.id}>
              {piece.icon ? <img src={piece.icon} alt="" /> : <span className="piece-icon-blank" aria-hidden="true" />}
              <span>{piece.label}</span>
            </li>
          ))}
        </ul>
        <p className="rate-total">{formatPrice(price)} for this rental</p>
      </article>
    </div>
  );
}

function QuickViewStars({ value }) {
  return (
    <span className="quick-view-stars" aria-label={`${value} out of 5 stars`} role="img">
      {[1, 2, 3, 4, 5].map((star) => {
        const fill = Math.max(0, Math.min(1, value - (star - 1)));
        const pct = fill >= 0.75 ? 100 : fill >= 0.25 ? 50 : 0;
        return <span key={star} className="quick-view-star" style={{ "--fill": `${pct}%` }} />;
      })}
    </span>
  );
}

function QuickView({ item, initial, onConfirm, onClose }) {
  const dialogRef = useRef(null);
  const errorRef = useRef(null);
  const priceWas = useRef(null);
  const profile = lookProfile(item);
  const colors = profile.colors;
  const startingKey = initial?.colorKey || item.colorKey || colors[0]?.colorKey || "";
  const [colorKey, setColorKey] = useState(startingKey);
  const [size, setSize] = useState(initial?.size || (profile.sizes.length === 1 ? profile.sizes[0] : ""));
  const [quantity, setQuantity] = useState(initial?.quantity ?? 1);
  const [inseam, setInseam] = useState(initial?.inseam || "");
  const [finish, setFinish] = useState(initial?.finish || "");
  const [frame, setFrame] = useState(0);
  const [errors, setErrors] = useState({});
  const [delta, setDelta] = useState(null);
  const alreadyAdded = Boolean(initial);
  const color = colors.find((choice) => choice.colorKey === colorKey) ?? colors[0];
  const shownSizes = profile.sizes;
  const inseamChoice = SHIRT_INSEAMS.find((option) => option.id === inseam);
  const finishChoice = SHIRT_FINISHES.find((option) => option.id === finish);
  const sizeDelta = size === "Extra long" ? 5 : 0;
  const vasDelta = (inseamChoice?.price ?? 0) + (finishChoice?.price ?? 0);
  const unitPrice = roundMoney((color?.price ?? item.price) + sizeDelta + vasDelta);
  const compareAt = color?.compareAt ? roundMoney(color.compareAt + sizeDelta + vasDelta) : null;
  const off = compareAt && compareAt > unitPrice ? Math.round((1 - unitPrice / compareAt) * 100) : null;
  const images = color?.image ? [color.image] : [];

  useEffect(() => {
    dialogRef.current?.focus();
  }, []);

  useEffect(() => {
    const node = dialogRef.current;
    if (!node) return undefined;
    const onKey = (event) => {
      if (event.key === "Escape") {
        event.preventDefault();
        onClose();
        return;
      }
      if (event.key !== "Tab") return;
      const focusable = [...node.querySelectorAll("button, select, a[href], input")].filter((el) => !el.disabled);
      if (focusable.length === 0) return;
      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [onClose]);

  useEffect(() => {
    if (priceWas.current == null) {
      priceWas.current = unitPrice;
      return undefined;
    }
    const diff = roundMoney(unitPrice - priceWas.current);
    priceWas.current = unitPrice;
    if (!diff) return undefined;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return undefined;
    setDelta(diff);
    const timer = window.setTimeout(() => setDelta(null), 900);
    return () => window.clearTimeout(timer);
  }, [unitPrice]);

  function chooseColor(next) {
    setColorKey(next.colorKey);
    setFrame(0);
    setErrors({});
    if (profile.sizes.length === 1) {
      setSize(profile.sizes[0]);
      return;
    }
    if (size && (next.outOfStock || next.outOfStockSizes?.includes(size))) setSize("");
  }

  function chooseSize(option) {
    const blocked = color?.outOfStock || color?.outOfStockSizes?.includes(option);
    if (!blocked) {
      setSize(option);
      setErrors((current) => ({ ...current, size: "" }));
      return;
    }
    const next = colors.find((choice) => (
      choice.colorKey !== colorKey && !choice.outOfStock && !choice.outOfStockSizes?.includes(option)
    ));
    if (!next) return;
    setColorKey(next.colorKey);
    setSize(option);
    setFrame(0);
    setErrors((current) => ({ ...current, size: "" }));
  }

  function submit() {
    const next = {};
    if (shownSizes.length > 1 && !size) next.size = "Select your size";
    if (profile.hems && !inseam) next.inseam = "Please select inseam";
    if (profile.hems && !finish) next.finish = "Please select Finish";
    setErrors(next);
    if (Object.keys(next).length > 0) {
      window.requestAnimationFrame(() => {
        errorRef.current?.scrollIntoView({ block: "nearest", behavior: "smooth" });
      });
      return;
    }
    onConfirm({
      size,
      quantity,
      inseam,
      finish,
      services: [
        inseam ? `inseam:${inseam}` : "",
        finish ? `finish:${finish}` : "",
      ].filter(Boolean),
      colorKey: color?.colorKey || item.colorKey,
      color: color?.color || item.color,
      price: unitPrice,
    });
  }

  const firstError = errors.size || errors.inseam || errors.finish;

  return (
    <div className="quick-view-backdrop" onClick={onClose}>
      <div
        className="quick-view"
        role="dialog"
        aria-modal="true"
        aria-labelledby="quick-view-title"
        ref={dialogRef}
        tabIndex={-1}
        onClick={(event) => event.stopPropagation()}
      >
        <div className="quick-view-closebar">
          <button className="quick-view-close" type="button" aria-label="Close" onClick={onClose}>
            <svg width="12" height="12" viewBox="0 0 12 12" aria-hidden="true">
              <path fill="#3A3A3A" d="M1.1 0 6 4.9 10.9 0 12 1.1 7.1 6 12 10.9 10.9 12 6 7.1 1.1 12 0 10.9 4.9 6 0 1.1 1.1 0Z" />
            </svg>
          </button>
        </div>
        <div className="quick-view-body">
          <div className="quick-view-gallery">
            <div className="quick-view-stage">
              {images.map((src, index) => (
                <img key={`${src}-${index}`} src={src} alt="" className={index === frame ? "is-active" : undefined} />
              ))}
              {profile.badge && <span className="quick-view-badge">{profile.badge}</span>}
            </div>
            {images.length > 0 && (
              <div className="quick-view-thumbs">
                {images.map((src, index) => (
                  <button
                    key={`thumb-${src}-${index}`}
                    type="button"
                    className={index === frame ? "is-active" : undefined}
                    aria-label={`Image ${index + 1}`}
                    aria-pressed={index === frame}
                    onClick={() => setFrame(index)}
                  >
                    <img src={src} alt="" />
                  </button>
                ))}
              </div>
            )}
          </div>
          <div className="quick-view-details">
            <div className="quick-view-top">
            <div className="quick-view-info-block">
            <div className="quick-view-brandline">
              <p className="quick-view-brand">{lookPieceBrand(item)}</p>
              {profile.onlineExclusive && <span className="quick-view-exclusive">Online Exclusive</span>}
            </div>
            <h2 id="quick-view-title" className="quick-view-name">{lookPieceTitle(item)}</h2>
            <p className="quick-view-rating">
              <QuickViewStars value={profile.rating} />
              <span>({profile.rating.toFixed(1)})</span>
            </p>
            </div>
            <div className="quick-view-priceblock">
              <p className="quick-view-price">
                <span>{formatPrice(unitPrice)}</span>
                {compareAt && <s>{formatPrice(compareAt)}</s>}
                {off ? <span className="quick-view-off">{off}% off</span> : null}
                {delta != null && (
                  <span className={`quick-view-delta${delta < 0 ? " is-down" : ""}`}>
                    {delta > 0 ? "+" : "−"} ${Math.abs(delta).toFixed(2)}
                  </span>
                )}
              </p>
              {color?.clearance && (
                <p className="quick-view-clearance">
                  Clearance
                  <button type="button" className="quick-view-info" aria-label="Clearance disclaimer">
                    i
                    <span className="quick-view-tip" role="tooltip">Clearance items are final sale.</span>
                  </button>
                </p>
              )}
              {(color?.promo || profile.promo) && (
                <button type="button" className="quick-view-promo">{color?.promo || profile.promo}</button>
              )}
            </div>
            </div>
            <div className="quick-view-field quick-view-color">
              <p className="quick-view-label" id="quick-view-color-label">
                Color: <span>{color?.color}</span>
              </p>
              <div className="quick-view-swatches" role="group" aria-labelledby="quick-view-color-label">
                {colors.map((choice) => {
                  const selected = choice.colorKey === color?.colorKey;
                  return (
                    <button
                      key={choice.colorKey}
                      type="button"
                      className={[
                        "quick-view-swatch",
                        selected ? "is-selected" : "",
                        choice.outOfStock ? "is-oos" : "",
                        choice.onSale ? "is-sale" : "",
                      ].filter(Boolean).join(" ")}
                      aria-pressed={selected}
                      aria-label={choice.outOfStock ? `${choice.color}, Out of Stock` : choice.color}
                      title={choice.outOfStock ? "Out of Stock" : undefined}
                      onClick={() => chooseColor(choice)}
                    >
                      <span style={{ background: SWATCH_HEX[choice.colorKey] ?? "#888" }} />
                      {choice.onSale && <em className="quick-view-sale">Sale</em>}
                    </button>
                  );
                })}
              </div>
            </div>
            <div className="quick-view-selectors">
            <div className="quick-view-field" ref={errors.size ? errorRef : undefined}>
              <p className="quick-view-label" id="quick-view-size-label">Size</p>
              <div className="quick-view-choices" role="group" aria-labelledby="quick-view-size-label">
                {shownSizes.map((option) => {
                  const selected = option === size;
                  const oos = color?.outOfStock || color?.outOfStockSizes?.includes(option);
                  return (
                    <button
                      key={option}
                      type="button"
                      className={[
                        "quick-view-choice",
                        selected ? "is-selected" : "",
                        oos ? "is-oos" : "",
                      ].filter(Boolean).join(" ")}
                      aria-pressed={selected}
                      title={oos ? "Out of Stock" : undefined}
                      onClick={() => chooseSize(option)}
                    >
                      {option}
                    </button>
                  );
                })}
              </div>
              {errors.size && <p className="quick-view-error" role="alert">{errors.size}</p>}
            </div>
            {profile.hems && (
              <>
                <div className="quick-view-field" ref={!errors.size && errors.inseam ? errorRef : undefined}>
                  <p className="quick-view-label" id="quick-view-inseam-label">Inseam</p>
                  <div className="quick-view-choices" role="group" aria-labelledby="quick-view-inseam-label">
                    {SHIRT_INSEAMS.map((option) => (
                      <button
                        key={option.id}
                        type="button"
                        className={inseam === option.id ? "quick-view-choice is-selected" : "quick-view-choice"}
                        aria-pressed={inseam === option.id}
                        onClick={() => {
                          setInseam(option.id);
                          setErrors((current) => ({ ...current, inseam: "" }));
                        }}
                      >
                        {option.label}
                      </button>
                    ))}
                  </div>
                  {errors.inseam && <p className="quick-view-error" role="alert">{errors.inseam}</p>}
                </div>
                <div className="quick-view-field" ref={!errors.size && !errors.inseam && errors.finish ? errorRef : undefined}>
                  <p className="quick-view-label" id="quick-view-finish-label">Finish</p>
                  <div className="quick-view-choices" role="group" aria-labelledby="quick-view-finish-label">
                    {SHIRT_FINISHES.map((option) => (
                      <button
                        key={option.id}
                        type="button"
                        className={finish === option.id ? "quick-view-choice is-selected" : "quick-view-choice"}
                        aria-pressed={finish === option.id}
                        onClick={() => {
                          setFinish(option.id);
                          setErrors((current) => ({ ...current, finish: "" }));
                        }}
                      >
                        {option.label}
                      </button>
                    ))}
                  </div>
                  {errors.finish && <p className="quick-view-error" role="alert">{errors.finish}</p>}
                </div>
              </>
            )}
            <div className="quick-view-purchase">
            <div className="quick-view-buy">
              <select
                className="quick-view-qty"
                aria-label="Quantity"
                value={quantity}
                onChange={(event) => setQuantity(Number(event.target.value))}
              >
                {[1, 2, 3].map((qty) => (
                  <option key={qty} value={qty}>{qty}</option>
                ))}
              </select>
              <button className="quick-view-add" type="button" onClick={submit}>
                {alreadyAdded ? "Update Product" : "Add Product to Look"}
              </button>
            </div>
            <button type="button" className="quick-view-details-link">View full product details</button>
            </div>
            </div>
            {firstError ? <span className="quick-view-error-live" role="status">{firstError}</span> : null}
          </div>
        </div>
      </div>
    </div>
  );
}
function CompleteLook({ id, look, suitColor, suitName, addedLooks, onOpen, onRemove }) {
  const lede = stylistLookLine(suitColor, suitName, look.items);
  const [showAll, setShowAll] = useState(false);
  const visibleItems = showAll ? look.items : look.items.slice(0, 3);
  const hiddenCount = look.items.length - visibleItems.length;
  return (
    <section className="complete-look" aria-labelledby={id}>
      <div className="look-head">
        <h3 id={id} className="complete-look-title">Complete the look</h3>
        <p className="look-optional">Optional add-ons</p>
      </div>
      {lede && <p className="look-lede">{lede}</p>}
      <ul className="look-list">
        {visibleItems.map((item) => {
          const selection = addedLooks[item.id];
          const added = Boolean(selection);
          const services = added ? serviceLabels(item, selection.services) : [];
          return (
            <li key={item.id}>
              <div
                className={`look-row${added ? " is-added" : ""}`}
                onClick={(event) => {
                  if (added) return;
                  if (event.target.closest(".look-check, .look-edit, .look-promo")) return;
                  onOpen(item, event);
                }}
              >
                {item.image || item.icon ? (
                  <img className="look-thumb" src={item.image || item.icon} alt="" />
                ) : (
                  <span className="look-thumb look-thumb-blank" aria-hidden="true" />
                )}
                <div className="look-copy">
                  <p className="look-name">{item.color} {item.name}</p>
                  <p className="look-price">{formatPrice(item.price)}</p>
                  {item.promo && (
                    <p className="look-promo" onClick={(event) => event.stopPropagation()}>{item.promo}</p>
                  )}
                  {added && (
                    <p className="look-meta">
                      Size {selection.size} · {selection.color || item.color}
                      {selection.quantity > 1 ? ` · Qty ${selection.quantity}` : ""}
                      {services.length > 0 ? ` · ${services.join(", ")}` : ""}
                      {" "}
                      <button
                        className="text-link look-edit"
                        type="button"
                        onClick={(event) => {
                          event.stopPropagation();
                          onOpen(item, event);
                        }}
                      >
                        Edit
                      </button>
                    </p>
                  )}
                </div>
                <button
                  className={`look-check${added ? " is-on" : ""}`}
                  type="button"
                  aria-pressed={added}
                  aria-label={added ? `Remove ${item.name}` : `View ${item.name}`}
                  onClick={(event) => {
                    event.stopPropagation();
                    if (added) onRemove(item.id);
                    else onOpen(item, event);
                  }}
                >
                  <span className="look-check-box" aria-hidden="true">
                    {added ? <CheckIcon /> : (
                      <svg viewBox="0 0 14 14" width="14" height="14" aria-hidden="true">
                        <path fill="currentColor" d="M6 1h2v5h5v2H8v5H6V8H1V6h5V1Z" />
                      </svg>
                    )}
                  </span>
                </button>
              </div>
            </li>
          );
        })}
      </ul>
      {hiddenCount > 0 && (
        <button className="text-link look-more" type="button" onClick={() => setShowAll(true)}>
          See more ({hiddenCount})
        </button>
      )}
    </section>
  );
}

const WARM_OCCASIONS = new Set(["wedding", "prom", "formal", "special", "milestone", "interview"]);


function fitArticle(word) {
  return /^[aeiou]/i.test(word || "") ? "an" : "a";
}

function bestMatchProof({ fit, size, occasion, pricePassed, fitAnswered = true }) {
  const fitSize = fit && size
    ? `${fitArticle(fit)} ${fit} in ${size}`
    : fit
      ? `${fitArticle(fit)} ${fit}`
      : size || (fitAnswered ? "in your fit" : null);
  const budgetBit = pricePassed ? ", and inside your budget" : "";
  if (!fitSize) {
    return occasion
      ? `Your best match is right for ${occasion}${budgetBit}.`
      : `Your best match meets the most of your answers${budgetBit}.`;
  }
  const occasionBit = occasion ? `, right for ${occasion}` : "";
  return `Your best match is ${fitSize}${occasionBit}${budgetBit}.`;
}

export function heroCopy({
  products = [],
  renting = false,
  fit,
  size,
  occasion,
  occasionKey,
  fitAnswered = true,
  nothingAnswered = false,
  budgetSet = false,
} = {}) {
  const list = Array.isArray(products) ? products : [];
  const best = list.filter((item) => item?.badge?.tier === "best");
  const good = list.filter((item) => item?.badge?.tier === "good");
  const lead = best[0] ?? good[0] ?? list.find((item) => item?.badge?.tier === "partial");
  const pricePassed = Boolean(lead?.badge?.checks?.some((check) => check.id === "price" && check.pass));
  const noun = renting ? "look" : "suit";
  const nouns = renting ? "looks" : "suits";

  // Nothing answered: no matches to rank, so be honest and point back to the questions.
  if (nothingAnswered) {
    return {
      headline: "Not sure yet? Start here.",
      subhead: `You skipped the questions, so these are our most popular ${nouns}${budgetSet ? " in your budget" : ""}. Add an answer or two and we'll sort them into matches.`,
    };
  }

  if (best.length === 1) {
    const n = good.length;
    const option = renting ? (n === 1 ? "look" : "looks") : (n === 1 ? "option" : "options");
    const more = n > 0 ? ` ${n} more good ${option} ${n === 1 ? "is" : "are"} below.` : "";
    return {
      headline: WARM_OCCASIONS.has(occasionKey) ? "Your best match is here." : "The right fit for the right day.",
      subhead: `${bestMatchProof({ fit, size, occasion: occasionKey ? occasion : null, pricePassed, fitAnswered })}${more}`,
    };
  }

  if (best.length >= 2) {
    const all = best.length === 2 ? "Both" : "All";
    if (!fitAnswered) {
      return {
        headline: `${best.length} ${nouns} that match your answers.`,
        subhead: occasionKey ? `${all} are right for ${occasion}. Compare them below.` : "Compare them below.",
      };
    }
    const fitSize = fit && size ? `${fit} in ${size}` : fit || size || "your fit";
    const right = occasion && occasionKey ? ` and right for ${occasion}` : "";
    return {
      headline: `${best.length} ${nouns} made for your fit.`,
      subhead: `${all} are ${fitSize}${right}. Compare them below.`,
    };
  }

  if (good.length > 0) {
    return {
      headline: fitAnswered ? "These come closest to your fit." : "These come closest to your answers.",
      subhead: `No ${noun} matches every answer, so we show how each lines up with what you picked.`,
    };
  }

  const rawMiss = lead?.badge?.miss || lead?.badge?.checks?.find((check) => check && !check.pass)?.line;
  const miss = rawMiss ? String(rawMiss).toLowerCase() : "your answers";
  return {
    headline: "Let's get you closer.",
    subhead: `We didn't find a full match for ${miss}. Edit your answers to see more options.`,
  };
}

export function profileChipText(groups, colors) {
  const lines = groups.flatMap((group) => group.lines.map((line) => ({ ...line, label: line.label ?? group.label })));
  const value = (label) => lines.find((line) => line.label === label && !line.missing)?.value;
  const picked = Array.isArray(colors) ? colors : colors?.prefer;
  const colorText = colorAnswerLabel(picked)?.split(" · ").join(", ");
  return [value("Jacket"), value("Fit Preference"), colorText].filter(Boolean).join(" · ");
}

function usePhoneHero() {
  const query = "(max-width: 767px)";
  const [phone, setPhone] = useState(() => window.matchMedia(query).matches);
  useEffect(() => {
    const media = window.matchMedia(query);
    const update = () => setPhone(media.matches);
    update();
    media.addEventListener("change", update);
    return () => media.removeEventListener("change", update);
  }, []);
  return phone;
}

// Which quiz question each fit profile row came from, so a row can be edited on its own.
const PROFILE_QUESTION = {
  Occasion: "occasion",
  "Fit Preference": "feel",
  Colors: "colors",
  "Colors to avoid": "colors",
  Material: "material",
  Budget: "budget",
};

// The same pencil opens just that question, whether it was answered or skipped.
function FitEditButton({ label, questionId, onEdit, verb = "Edit" }) {
  if (!onEdit || !questionId) return null;
  return (
    <button
      className="fit-line-edit"
      type="button"
      aria-label={`${verb} ${label.toLowerCase()}`}
      onClick={() => onEdit(questionId, { single: true })}
    >
      <PencilIcon />
    </button>
  );
}

function HeroFitLine({ line, onEdit }) {
  const [open, setOpen] = useState(false);
  const text = (
    <>
      {line.label ? <span className="fit-line-label">{line.label}: </span> : null}
      {line.value}
    </>
  );
  const edit = line.label ? <FitEditButton label={line.label} questionId={PROFILE_QUESTION[line.label]} onEdit={onEdit} /> : null;
  if (!line.clamp && edit) {
    return (
      <div className="fit-line-row">
        <p className="fit-group-line">{text}</p>
        {edit}
      </div>
    );
  }
  if (!line.clamp) return <p className={line.missing ? "fit-group-line is-unanswered" : "fit-group-line"}>{text}</p>;
  return (
    <div className="fit-notes">
      <p className={open ? "fit-group-line" : "fit-group-line is-clamped"}>{text}</p>
      <button className="fit-notes-toggle" type="button" onClick={() => setOpen((current) => !current)}>
        {open ? "Show less" : "Show more"}
      </button>
    </div>
  );
}

function HeroFitGroup({ group, onEdit }) {
  const [first, ...rest] = group.lines;
  return (
    <div className="fit-group">
      <div className="fit-group-head">
        <div className="fit-group-main">
          {group.label && <p className="fit-group-label">{group.label}</p>}
          {first && <HeroFitLine line={first} onEdit={onEdit} />}
        </div>
        {group.label && (
          <FitEditButton label={group.label} questionId={PROFILE_QUESTION[group.label]} onEdit={onEdit} verb={group.missing ? "Add" : "Edit"} />
        )}
      </div>
      {rest.map((line) => (
        <HeroFitLine line={line} onEdit={onEdit} key={`${line.label ?? "line"}-${line.value}`} />
      ))}
    </div>
  );
}

function summaryGroups(groups) {
  return groups
    .map((group) => {
      if (group.id === "personal") return group;
      if (group.id !== "size-fit") return null;
      const jacket = group.lines.filter((line) => line.label === "Jacket");
      return jacket.length ? { ...group, lines: jacket } : null;
    })
    .filter(Boolean);
}

function HeroFitCard({ groups, chip, onEditAnswers }) {
  const phone = usePhoneHero();
  const [open, setOpen] = useState(false);
  const preview = summaryGroups(groups);
  const collapsed = phone && !open;
  const shown = collapsed ? (chip ? [] : preview) : groups;
  const canExpand = phone && (Boolean(chip) || preview.length < groups.length);
  return (
    <section className="fit-card hero-fit-card" id="your-sizes" tabIndex={-1} aria-labelledby="fit-profile-title">
      <div className="fit-card-head">
        <h2 id="fit-profile-title" className="fit-card-title">Your Fit Profile</h2>
      </div>
      {collapsed && chip && <p className="hero-profile-chip">{chip}</p>}
      {shown.map((group) => (
        <HeroFitGroup group={group} onEdit={onEditAnswers} key={group.id} />
      ))}
      {canExpand && (
        <button className="fit-profile-expand" type="button" aria-expanded={open} onClick={() => setOpen((current) => !current)}>
          {open ? "Hide full profile" : "View full profile"}
        </button>
      )}
    </section>
  );
}

function pushLook(payload) {
  window.dataLayer = window.dataLayer || [];
  window.dataLayer.push(payload);
}

function lookBagShouldFail() {
  return window.__SUIT_LOOK_FAIL === true || new URLSearchParams(window.location.search).get("bag") === "fail";
}

function YourLook({ suit, size, tailoringId, items, addedLooks }) {
  const [bagStatus, setBagStatus] = useState("idle");
  const [flash, setFlash] = useState(false);
  const bagTimer = useRef(null);
  const viewedSuit = useRef(null);
  const promoState = useRef({ suitId: null, earned: null, nudge: null });
  const sizesTracked = useRef(null);
  const lastTotal = useRef(null);
  const selectedPackage = CARD_TAILORING.find((item) => item.id === tailoringId) ?? null;
  const rows = (items ?? []).map((item) => ({
    ...item,
    added: Boolean(addedLooks[item.id]),
    quantity: addedLooks[item.id]?.quantity || 1,
  }));
  const totals = lookTotals({
    suitPrice: suit?.price ?? 0,
    tailoringPrice: selectedPackage?.price > 0 ? selectedPackage.price : 0,
    items: rows.map((item) => ({
      type: item.type,
      price: item.price,
      quantity: item.quantity,
      added: item.added,
    })),
    hasJacketSize: Boolean(size?.jacket),
    hasPantsSize: Boolean(size?.pants),
  });
  const context = { suitId: suit?.id ?? null, itemCount: totals.itemCount, total: totals.total };

  useEffect(() => () => window.clearTimeout(bagTimer.current), []);

  useEffect(() => {
    setBagStatus("idle");
    return () => window.clearTimeout(bagTimer.current);
  }, [suit?.id]);

  useEffect(() => {
    if (!suit?.id || viewedSuit.current === suit.id) return;
    viewedSuit.current = suit.id;
    pushLook({ event: "order_summary_viewed", suitId: suit.id, itemCount: totals.itemCount, total: totals.total });
  }, [suit?.id, totals.itemCount, totals.total]);

  useEffect(() => {
    const previous = promoState.current;
    const suitChanged = previous.suitId !== (suit?.id ?? null);
    if (totals.promoEarned && (suitChanged || previous.earned === false)) {
      pushLook({ event: "promo_earned", promoName: totals.promoName, ...context });
    }
    if (!totals.promoEarned && totals.nudge && (suitChanged || previous.nudge !== totals.nudge)) {
      pushLook({ event: "promo_nudge_shown", nudge: totals.nudge, ...context });
    }
    promoState.current = {
      suitId: suit?.id ?? null,
      earned: totals.promoEarned,
      nudge: totals.promoEarned ? null : totals.nudge,
    };
  }, [suit?.id, totals.promoEarned, totals.nudge, totals.itemCount, totals.total, totals.promoName, context.suitId, context.itemCount, context.total]);

  useEffect(() => {
    if (!suit?.id || totals.canAddToBag) return;
    const key = `${suit.id}:error`;
    if (sizesTracked.current === key) return;
    sizesTracked.current = key;
    pushLook({ event: "sizes_error_shown", ...context });
  }, [suit?.id, totals.canAddToBag, context.suitId, context.itemCount, context.total]);

  useEffect(() => {
    if (lastTotal.current == null) {
      lastTotal.current = totals.total;
      return;
    }
    if (lastTotal.current === totals.total) return;
    lastTotal.current = totals.total;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    setFlash(true);
    const timer = window.setTimeout(() => setFlash(false), 650);
    return () => window.clearTimeout(timer);
  }, [totals.total]);

  function focusSizes(fromCta) {
    if (fromCta) pushLook({ event: "size_selector_opened_from_cta", ...context });
    const node = document.getElementById("your-sizes");
    if (!node) return;
    node.scrollIntoView({ behavior: "smooth", block: "center" });
    node.focus({ preventScroll: true });
  }

  function submitBag() {
    if (!totals.canAddToBag) {
      focusSizes(true);
      return;
    }
    if (bagStatus === "adding") return;
    pushLook({ event: "add_look_to_bag_clicked", ...context });
    setBagStatus("adding");
    window.clearTimeout(bagTimer.current);
    bagTimer.current = window.setTimeout(() => {
      const latest = context;
      if (lookBagShouldFail()) {
        setBagStatus("error");
        pushLook({ event: "add_look_to_bag_failed", ...latest });
        return;
      }
      setBagStatus("done");
      pushLook({ event: "add_look_to_bag_succeeded", ...latest });
    }, 650);
  }

  const ctaLabel = bagStatus === "adding" ? "Adding..." : "Add look to bag";

  return (
    <aside className="your-look results-dock" aria-label="Estimated total">
      <div className="your-look-dock">
        <p className={`your-look-total${flash ? " is-flash" : ""}`} aria-live="polite">
          <span>Est. Total</span>
          <strong>{formatPrice(totals.total)}</strong>
        </p>
        {bagStatus === "done" && <p className="your-look-status" role="status">This look was added to your bag.</p>}
        {bagStatus === "error" && (
          <p className="your-look-status is-error" role="status">
            We couldn&apos;t add this look. <button type="button" onClick={submitBag}>Try again</button>
          </p>
        )}
        <button
          className={`your-look-cta${totals.canAddToBag ? "" : " is-disabled"}`}
          type="button"
          aria-disabled={totals.canAddToBag ? undefined : "true"}
          aria-busy={bagStatus === "adding" ? "true" : undefined}
          onClick={submitBag}
        >
          {ctaLabel}
        </button>
      </div>
    </aside>
  );
}

function RentalAside({ suit, onReserve, reserved, note }) {
  if (!suit) return null;
  return (
    <aside className="rental-summary results-dock" aria-label="Estimated total">
      <div className="your-look-dock">
        <p className="your-look-total">
          <span>Est. Total</span>
          <strong>{formatPrice(suit.total ?? suit.price)}</strong>
        </p>
        {reserved && <p className="your-look-status" role="status">{note}</p>}
        <button className="your-look-cta" type="button" onClick={onReserve}>
          Reserve this look
        </button>
      </div>
    </aside>
  );
}

export default function Results({ answers, moreMode = "toggle", onSeeAll, onEditAnswers, onRestart, onViewDetails }) {
  const renting = answers.mode === "rent";
  const recommendations = useMemo(
    () => (renting ? getRentalRecommendations(answers) : getRecommendations(answers)),
    [answers, renting],
  );
  const summary = useMemo(() => buildResultSummary(answers), [answers]);
  const suggestedTierId = TAILORING_TIERS.some((tier) => tier.id === summary.tailoring?.id)
    ? summary.tailoring.id
    : NO_HEM.id;
  const defaultTierId = answers.tailoring === "bundle" && suggestedTierId !== NO_HEM.id ? suggestedTierId : NO_HEM.id;
  const [openId, setOpenId] = useState(null);
  // Groups past the first GROUP_PREVIEW cards stay collapsed until "Show all".
  const [openTiers, setOpenTiers] = useState(() => new Set());
  const [chosen, setChosen] = useState(null);
  const [variantIndexes, setVariantIndexes] = useState({});
  const [tailoringId, setTailoringId] = useState(defaultTierId);
  const [addedLooks, setAddedLooks] = useState({});
  const [quickViewId, setQuickViewId] = useState(null);
  const quickViewTrigger = useRef(null);
  const [handoff, setHandoff] = useState("");
  const followedId = openId;

  useEffect(() => {
    const resume = chosen && chosen.id === followedId;
    setTailoringId(resume ? chosen.tailoringId : defaultTierId);
    setAddedLooks(resume ? chosen.addedLooks : {});
    setQuickViewId(null);
  }, [followedId, defaultTierId]);

  useEffect(() => {
    setOpenId(null);
    setChosen(null);
  }, [recommendations]);

  useEffect(() => {
    if (renting || !openId) return undefined;
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = previous;
    };
  }, [renting, openId]);

  const selected = recommendations.find((product) => product.id === followedId) ?? null;
  const chosenSuit = chosen ? recommendations.find((product) => product.id === chosen.id) ?? null : null;
  const size = summary.sizeEstimate;
  const dates = summary.dates;
  const tailoring = CARD_TAILORING.find((item) => item.id === tailoringId) ?? null;
  // Every match shows, grouped by tier so it's clear which are best and which
  // are less good. The best group's count is the number the hero headline uses.
  const visibleCount = recommendations.length;
  const visibleRecommendations = recommendations.slice(0, visibleCount);
  const pinned = [chosenSuit, selected].filter((product, index, list) => (
    product && list.indexOf(product) === index && !visibleRecommendations.some((item) => item.id === product.id)
  ));
  const shownRecommendations = [...visibleRecommendations, ...pinned];
  const occasion = resolvedOccasion(answers);
  // Every question that shapes a match was skipped: show popular suits, not "matches".
  const browseOnly = !renting && answeredNothing(answers);
  const profileGroups = heroProfileGroups({
    answers,
    renting,
    size,
    fitName: summary.fitName,
  });
  const profileChip = profileChipText(profileGroups, answers.colors);
  const profileLine = (label) => profileGroups.flatMap((group) => group.lines).find((line) => line.label === label)?.value;
  const hero = heroCopy({
    products: recommendations,
    renting,
    fit: profileLine("Fit Preference"),
    size: profileLine("Jacket"),
    occasion: OCCASION_PHRASES[occasion] ?? OCCASION_PHRASES[answers.occasion] ?? "your event",
    occasionKey: answers.occasion,
    fitAnswered: renting || feelsOf(answers).length > 0,
    nothingAnswered: browseOnly,
    budgetSet: Boolean(answers.budget && answers.budget !== "flexible"),
  });

  const selectedOptions = selected ? variantOptions(selected) : [];
  const selectedVariant = selected
    ? selectedOptions[variantIndexes[selected.id] ?? defaultVariantIndex(selected, answers)]
    : null;
  const selectedLook = !renting && selectedVariant ? lookForColor(selectedVariant.colorKey, occasion) : null;
  const quickViewItem = selectedLook?.items.find((item) => item.id === quickViewId) ?? null;

  function lookPreview(nextAdded, tailoringPrice) {
    return lookTotals({
      suitPrice: selected?.price ?? 0,
      tailoringPrice,
      items: (selectedLook?.items ?? []).map((item) => ({
        type: item.type,
        price: item.price,
        quantity: nextAdded[item.id]?.quantity || 1,
        added: Boolean(nextAdded[item.id]),
      })),
      hasJacketSize: Boolean(size?.jacket),
      hasPantsSize: Boolean(size?.pants),
    });
  }

  function shownFor(product) {
    const options = renting
      ? [{ color: product.color, colorKey: product.colorKey, image: product.image }]
      : variantOptions(product);
    const variantIndex = renting ? 0 : variantIndexes[product.id] ?? defaultVariantIndex(product, answers);
    return { options, variantIndex, shown: options[variantIndex] ?? options[0] };
  }

  function chooseVariant(product, index) {
    setVariantIndexes((current) => ({ ...current, [product.id]: index }));
    if (renting || product.id !== followedId) return;
    const options = variantOptions(product);
    const shown = options[index] ?? options[0];
    setAddedLooks((current) => {
      const allowed = new Set(compatibleLookIds(shown?.colorKey, Object.keys(current)));
      return Object.fromEntries(Object.entries(current).filter(([id]) => allowed.has(id)));
    });
    setQuickViewId(null);
  }

  function toggleCard(product) {
    if (renting) {
      setChosen({ id: product.id });
      return;
    }
    setOpenId((current) => (current === product.id ? null : product.id));
  }

  function closeCustomize() {
    setOpenId(null);
    setQuickViewId(null);
  }

  function commitLook() {
    if (!selected) return;
    const options = variantOptions(selected);
    const variant = options[variantIndexes[selected.id] ?? defaultVariantIndex(selected, answers)] ?? options[0];
    setChosen({ id: selected.id, colorKey: variant?.colorKey ?? selected.colorKey, tailoringId, addedLooks });
    pushLook({ event: "look_confirmed", suitId: selected.id, ...lookPreview(addedLooks, tailoring?.price ?? 0) });
    closeCustomize();
  }

  function toggleLabel(product) {
    if (chosen?.id === product.id) return "Selected";
    if (chosen) return "Change suit";
    return "Choose this suit";
  }

  function commitTailoring(nextId) {
    setTailoringId(nextId);
    const price = CARD_TAILORING.find((item) => item.id === nextId)?.price ?? 0;
    const preview = lookPreview(addedLooks, price);
    pushLook({
      event: "tailoring_toggled",
      state: price > 0 ? "on" : "off",
      tailoringId: nextId,
      suitId: selected?.id ?? null,
      itemCount: preview.itemCount,
      total: preview.total,
    });
  }

  function chooseTailoring(id) {
    commitTailoring(tailoringId === id ? NO_HEM.id : id);
  }

  function openQuickView(item, event) {
    const current = event?.currentTarget;
    const trigger = current?.matches?.("button") ? current : current?.querySelector?.(".look-check");
    quickViewTrigger.current = trigger ?? null;
    window.dataLayer = window.dataLayer || [];
    window.dataLayer.push({ event: "quick_view_item", productId: item.id });
    setQuickViewId(item.id);
  }

  function closeQuickView() {
    setQuickViewId(null);
    const trigger = quickViewTrigger.current;
    window.requestAnimationFrame(() => {
      if (trigger && document.contains(trigger)) trigger.focus();
    });
  }

  function confirmQuickView(selection) {
    if (!quickViewId) return;
    const id = quickViewId;
    const already = Boolean(addedLooks[id]);
    const nextAdded = { ...addedLooks, [id]: selection };
    setAddedLooks(nextAdded);
    if (!already) {
      const preview = lookPreview(nextAdded, tailoring?.price ?? 0);
      pushLook({
        event: "recommended_item_added",
        sku: id,
        id,
        suitId: selected?.id ?? null,
        itemCount: preview.itemCount,
        total: preview.total,
      });
    }
    closeQuickView();
  }

  function removeLook(id) {
    if (!addedLooks[id]) return;
    const nextAdded = { ...addedLooks };
    delete nextAdded[id];
    setAddedLooks(nextAdded);
    const preview = lookPreview(nextAdded, tailoring?.price ?? 0);
    pushLook({
      event: "recommended_item_removed",
      sku: id,
      id,
      suitId: selected?.id ?? null,
      itemCount: preview.itemCount,
      total: preview.total,
    });
    if (quickViewId === id) closeQuickView();
  }

  const rentalNote = "Prototype: this would reserve the look and its pieces for your event date.";
  const chosenLook = !renting && chosen ? lookForColor(chosen.colorKey, occasion) : null;
  const draftTotals = lookPreview(addedLooks, tailoring?.price ?? 0);
  const purchaseAside = renting ? (
    <RentalAside
      suit={chosenSuit}
      reserved={handoff === "reserve"}
      note={rentalNote}
      onReserve={() => setHandoff("reserve")}
    />
  ) : chosenSuit ? (
    <YourLook
      suit={chosenSuit}
      size={size}
      tailoringId={chosen.tailoringId}
      items={chosenLook?.items ?? []}
      addedLooks={chosen.addedLooks ?? {}}
    />
  ) : null;

  const customizeBar = selected && (
    <div className="customize-bar">
      <p className="customize-total" aria-live="polite">
        <span>{draftTotals.itemCount} {draftTotals.itemCount === 1 ? "item" : "items"}</span>
        <strong>{formatPrice(draftTotals.total)}</strong>
      </p>
      <div className="customize-actions">
        <button className="button customize-commit" type="button" onClick={commitLook}>
          {chosen?.id === selected.id ? "Update look" : "Add to look"}
        </button>
      </div>
    </div>
  );

  const customizeOptions = selected && (
    <SuitOptions
      showSuggestion={answers.tailoring !== "skip"}
      tailoringId={tailoringId}
      onTailoring={chooseTailoring}
      look={selectedLook}
      occasion={occasion}
      occasionKey={answers.occasion}
      addedLooks={addedLooks}
      onOpenLook={openQuickView}
      onRemoveLook={removeLook}
    />
  );

  // v4: buying shows a standard product grid of full matches only.
  if (!renting) {
    return <ResultsPgp answers={answers} onRestart={onRestart} onViewDetails={onViewDetails} />;
  }

  return (
    <div className="results-layout">
      <section className="results-main" aria-labelledby="results-title">
        <div className="results-hero">
          <div className="results-hero-intro">
            <div className="results-hero-toolbar">
              <div className="results-expert">
                <span className="results-monogram" aria-hidden="true">M|W</span>
                <span className="results-expert-label">Style Expert</span>
              </div>
              <div className="results-hero-actions">
                <button className="results-hero-action" type="button" aria-label="Restart quiz" onClick={() => onRestart?.()}>
                  <ShuffleIcon />
                  <span>Restart quiz</span>
                </button>
              </div>
            </div>
            <div className="results-hero-copy">
              <h1 id="results-title">{hero.headline}</h1>
              <p className="results-lede">{hero.subhead}</p>
            </div>
          </div>
          <HeroFitCard groups={profileGroups} chip={profileChip} onEditAnswers={onEditAnswers} />
        </div>

        {recommendations.budgetMiss && (
          <p className="budget-alert" role="status">
            <span className="budget-alert-mark" aria-hidden="true">!</span>
            <span>{recommendations.budgetMiss.label}</span>
          </p>
        )}
        {recommendations.colorMiss && (
          <p className="budget-alert" role="status">
            <span className="budget-alert-mark" aria-hidden="true">!</span>
            <span>{recommendations.colorMiss}</span>
          </p>
        )}

        <p className="visually-hidden" aria-live="polite">
          {chosenSuit ? `${renting ? "Selected look" : "Selected suit"}, ${chosenSuit.brand} ${chosenSuit.name}` : ""}
        </p>
        <div className="results-stage">
          <div className="results-list" id="results-list">
          {(() => {
          const renderTile = (product, { plain = false } = {}) => {
            const { options, variantIndex, shown } = shownFor(product);
            const isChosen = chosen?.id === product.id;
            return (
              <li key={product.id}>
              <article
                className={`result-tile${isChosen ? " is-chosen" : ""}`}
                onClick={(event) => {
                  // The whole card opens the PDP, except the color swatches,
                  // which switch the photo in place like prod.
                  if (event.target.closest(".result-tile-swatches, .result-tile-media")) return;
                  onViewDetails?.(product.id, shown?.colorKey);
                }}
              >
                <button
                  className="result-tile-media"
                  type="button"
                  aria-label={`View details: ${product.brand} ${product.name}`}
                  onClick={() => onViewDetails?.(product.id, shown?.colorKey)}
                >
                  <img src={shown.image} alt="" loading="lazy" />
                  {!plain && <MatchBadge badge={product.badge} className="result-tile-badge" />}
                </button>
                <div className="result-tile-copy">
                  <p className="result-tile-price">
                    <strong>{formatPrice(product.price)}</strong>
                    {product.compareAt && <s>{formatPrice(product.compareAt)}</s>}
                    {product.compareAt && <span className="result-tile-sale">Clearance</span>}
                  </p>
                  <p className="result-tile-brand">{product.brand}</p>
                  <h3 className="result-tile-name">{product.name}</h3>
                  {options.length > 0 && (
                    <div className="result-tile-swatches" role="group" aria-label="Colors">
                      {options.map((option, optionIndex) => (
                        <button
                          key={`${option.colorKey}-${optionIndex}`}
                          type="button"
                          className={optionIndex === variantIndex ? "color-swatch is-selected" : "color-swatch"}
                          aria-label={optionIndex === variantIndex ? `${option.color}, selected` : option.color}
                          aria-pressed={optionIndex === variantIndex}
                          onClick={() => chooseVariant(product, optionIndex)}
                        >
                          <span style={{ background: SWATCH_HEX[option.colorKey] ?? "#888" }} />
                        </button>
                      ))}
                    </div>
                  )}
                  {renting && (
                    <p className="result-tile-meta">{RENTAL_TYPE_NAMES[product.type]} · Sizes confirmed at your fitting</p>
                  )}
                  {product.rating != null && (
                    <p className="result-tile-rating">
                      <svg className="result-tile-star" viewBox="0 0 20 20" aria-hidden="true">
                        <path d="M10 1.6 12.5 7l5.9.6-4.4 3.9 1.3 5.8L10 14.6 4.7 17.3 6 11.5 1.6 7.6 7.5 7 10 1.6z" />
                      </svg>
                      <span>{product.rating.toFixed(1)} ({product.reviews.toLocaleString("en-US")})</span>
                    </p>
                  )}
                  {!plain && (
                    <>
                      <p className="result-tile-why">Why it&apos;s a match</p>
                      <MatchChecks badge={product.badge} compact />
                    </>
                  )}
                </div>
              </article>
              </li>
            );
          };
          const noun = renting ? "look" : "suit";
          const fitPicked = renting || feelsOf(answers).length > 0;
          const tiers = browseOnly
            ? [{ tier: "popular", title: "Popular suits", note: "Most reviewed first" }]
            : [
              { tier: "best", title: "Best matches", note: fitPicked ? "Your fit, plus most of what you asked for" : "Most of what you asked for" },
              { tier: "good", title: "Good matches", note: fitPicked ? "Your fit, with fewer of your other picks" : "Some of what you asked for" },
              { tier: "partial", title: "Partial matches", note: "Close, but the size or fit is different" },
            ];
          // Nothing answered: in-budget suits first, then by review count.
          const popular = browseOnly
            ? [...shownRecommendations].sort((a, b) => Number(b.inBudget !== false) - Number(a.inBudget !== false)
              || (b.reviews ?? 0) - (a.reviews ?? 0) || (b.rating ?? 0) - (a.rating ?? 0))
            : [];
          return (
            <>
              {tiers.map(({ tier, title, note }) => {
                const all = tier === "popular"
                  ? popular
                  : shownRecommendations.filter((product) => (product.badge?.tier ?? "partial") === tier);
                if (!all.length) return null;
                const open = openTiers.has(tier);
                const items = open ? all : all.slice(0, GROUP_PREVIEW);
                const count = `${all.length} ${all.length === 1 ? noun : `${noun}s`}`;
                return (
                  <section className="results-grid-section" aria-labelledby={`results-${tier}-title`} key={tier}>
                    <div className="results-grid-head">
                      <div>
                        <h2 id={`results-${tier}-title`} className="section-title results-list-title">{title}</h2>
                        <p className="results-grid-note">{note}</p>
                      </div>
                      <p className="results-grid-count">{count}</p>
                    </div>
                    <ul className="results-grid">
                      {items.map((product) => renderTile(product, { plain: tier === "popular" }))}
                    </ul>
                    {all.length > GROUP_PREVIEW && (
                      <div className="more-matches-row">
                        <button
                          className={`more-matches${open ? " is-less" : ""}`}
                          type="button"
                          aria-expanded={open}
                          onClick={() => setOpenTiers((current) => {
                            const next = new Set(current);
                            if (next.has(tier)) next.delete(tier); else next.add(tier);
                            return next;
                          })}
                        >
                          <span className="more-matches-label">
                            {open ? "Show fewer" : `Show all ${all.length} ${title.toLowerCase()}`}
                          </span>
                          {!open && <PlusIcon />}
                        </button>
                      </div>
                    )}
                  </section>
                );
              })}
            </>
          );
          })()}

            {moreMode === "link" && !renting && (
              <button className="more-matches" type="button" onClick={onSeeAll}>
                See all quiz matches
              </button>
            )}
          </div>
        </div>
        {purchaseAside}

        {chosenSuit && renting && (
          <div className="results-card">
            <section className="card-section" aria-labelledby="rent-steps-title">
              <h2 id="rent-steps-title" className="section-title">How to rent</h2>
              <HowToRent dates={dates} />
              {dates?.tooSoon && (
                <p className="date-warning">
                  Your event is less than 4 days away. Call or visit a store to make sure this look is ready in time.
                </p>
              )}
            </section>

            <section className="card-section fitting-section" aria-labelledby="fitting-title">
              <img className="fitting-icon" src="/icons/mw/measurement.png" alt="" />
              <div>
                <h2 id="fitting-title" className="section-title">Book your fitting</h2>
                <p className="section-copy">
                  Rentals aren't tailored. Instead, a free fitting confirms your jacket, pants, shirt, and shoe sizes,
                  so everything fits when you pick it up.
                </p>
                <button className="button secondary" type="button" onClick={() => setHandoff("fitting")}>
                  Book a fitting appointment
                </button>
                {handoff === "fitting" && (
                  <p className="handoff-inline" role="status">Prototype: this would open nearby stores and fitting times.</p>
                )}
              </div>
            </section>
          </div>
        )}
      </section>

      {selected && !renting && (
        <div className="customize-sheet" role="dialog" aria-modal="true" aria-labelledby="customize-sheet-title">
          <button className="customize-sheet-scrim" type="button" aria-label="Close" onClick={closeCustomize} />
          <div className="customize-sheet-panel" id={`suit-expand-${selected.id}`}>
            <div className="customize-sheet-head">
              <div>
                <p className="product-brand">{selected.brand}</p>
                <h2 id="customize-sheet-title" className="customize-sheet-title">{selected.name}</h2>
              </div>
              <button className="customize-sheet-close" type="button" aria-label="Close" onClick={closeCustomize}>
                <svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true" focusable="false">
                  <path d="M3.5 3.5 12.5 12.5M12.5 3.5 3.5 12.5" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
                </svg>
              </button>
            </div>
            <div className="customize-sheet-body">{customizeOptions}</div>
            {customizeBar}
          </div>
        </div>
      )}
      {quickViewItem && (
        <QuickView
          key={quickViewItem.id}
          item={quickViewItem}
          initial={addedLooks[quickViewItem.id] || null}
          onConfirm={confirmQuickView}
          onClose={closeQuickView}
        />
      )}
      <SiteFooter />
    </div>
  );
}
