import { colorsIn, questions, resolvedOccasion } from "../data/quizConfig.js";
import { liveColor, products, TAILORING_ESTIMATE } from "../data/products.js";
import {
  RENTAL_MIN_LEAD_DAYS,
  RENTAL_PACKAGES,
  RENTAL_PIECES,
  RENTAL_READY_DAYS,
  RENTAL_TYPE_NAMES,
  rentals,
} from "../data/rentals.js";

const occasionLabels = {
  wedding: "a wedding",
  funeral: "a funeral or memorial",
  work: "work",
  business: "business",
  formal: "a black-tie evening",
  milestone: "a graduation or prom",
  versatile: "all-purpose events",
  travel: "travel",
  prom: "prom",
  mixed: "all-purpose events",
  special: "a special event",
};

const fitLabels = {
  skinny: "as close as it gets",
  close: "close & tapered",
  balanced: "balanced",
  roomy: "more room",
  relaxed: "relaxed and easy",
  executive: "the roomiest fit",
};

const fitNameLabels = {
  skinny: "skinny fit",
  close: "slim or skinny fit",
  balanced: "modern fit",
  roomy: "classic or relaxed fit",
  relaxed: "relaxed fit",
  executive: "executive fit",
};

// Skinny and executive have no catalog suits of their own, so they score as the nearest catalog fit.
const FIT_SCORING = { skinny: "close", relaxed: "roomy", executive: "roomy" };
const CLOSEST_FIT_ONLY = { skinny: true, relaxed: true, executive: true };
const MERGED_FIT_NAMES = { close: ["Slim", "Skinny"], roomy: ["Classic", "Relaxed"] };

export function scoringFeel(feel) {
  return FIT_SCORING[feel] ?? feel;
}

// Fit is multi-select in v3. Older saved answers hold a single string.
// Skipping a multi-select question saves ["none"]; that means "no fit picked", not a fit.
export function feelsOf(answers) {
  const value = answers?.feel;
  if (Array.isArray(value)) return value.filter((item) => item && item !== "none");
  return value && value !== "none" ? [value] : [];
}

// The fabric step is multi-select. Older saved answers hold a single string.
export function materialsOf(answers) {
  const value = answers?.material;
  if (Array.isArray(value)) return value.filter((item) => item && item !== "none");
  return value && value !== "none" ? [value] : [];
}

function materialOptions(answers) {
  const picked = materialsOf(answers);
  return (questions.material?.options ?? []).filter((item) => picked.includes(item.value));
}

// True when the shopper skipped everything that shapes a match (budget aside).
export function answeredNothing(answers = {}) {
  return !answers.occasion
    && feelsOf(answers).length === 0
    && colorsIn(answers.colors?.prefer).length === 0
    && materialsOf(answers).length === 0;
}

// For one product, score against the picked fit that suits it best.
function withFeel(product, answers) {
  if (!Array.isArray(answers?.feel)) return answers;
  const list = feelsOf(answers);
  const feel = list.find((item) => scoringFeel(item) === product?.fit)
    ?? list.find((item) => isAdjacentFit(product?.fit, scoringFeel(item)))
    ?? list[0];
  return { ...answers, feel };
}

const budgetPhrases = {
  "under-100": "under $100",
  "100-250": "in the $100–$250 range",
  "250-500": "in the $250–$500 range",
  "above-500": "at $500 or more",
  "under-250": "under $250",
  "250-400": "in the $250–$400 range",
  "400-600": "in the $400–$600 range",
  "over-600": "at $600 or more",
  "under-150": "under $150",
  "150-200": "in the $150–$200 range",
  "200-250": "in the $200–$250 range",
  "over-250": "at $250 or more",
};

export function getBudgetRange(budget) {
  const ranges = {
    "under-100": [0, 100],
    "100-250": [100.01, 250],
    "250-500": [250.01, 500],
    "above-500": [500.01, Infinity],
    "under-250": [0, 249],
    "250-400": [250, 400],
    "400-600": [401, 600],
    "over-600": [601, Infinity],
    "under-150": [0, 149.99],
    "150-200": [150, 200],
    "200-250": [200.01, 250],
    "over-250": [250.01, Infinity],
    flexible: [0, Infinity],
  };
  return ranges[budget] ?? [0, Infinity];
}

// Fit issues are asked on two screens (jackets, then pants). Both feed the same signals.
function fitIssueValues(answers) {
  return [...(answers.fitIssues ?? []), ...(answers.pantsFit ?? [])].filter((issue) => issue !== "none");
}

export function isLowConfidence(answers) {
  const measurements = answers.measurements ?? {};
  const knownNumbers = [measurements.jacket, measurements.chest, measurements.waist].filter(Boolean);
  const issues = fitIssueValues(answers);

  if (answers.measurementKnowledge === "yes" || answers.measurementKnowledge === "some") {
    return knownNumbers.length === 0;
  }
  if (answers.measurementKnowledge !== "no") return false;
  const inches = Number(answers.height);
  if (Number.isFinite(inches) && inches >= 48) return inches < 67 || inches > 75;

  return (
    issues.length >= 2 ||
    answers.height === "short" ||
    answers.height === "extra-tall"
  );
}

const fitNoteLabels = {
  broadShoulders: "room through the shoulders",
  athleticBuild: "broad chest, trimmer waist",
  fullerMidsection: "room through the middle",
  seatThighs: "room through the hips and thighs",
  waistPinch: "a let-out at the pants waist",
  pantsLong: "pants hemmed to your shoe",
  pantsShort: "a longer inseam, hemmed to your shoe",
  runsLong: "shorter sleeves and jacket",
  runsShort: "longer sleeves and jacket",
};

const LENGTHS = ["S", "R", "L"];
const LENGTH_NAMES = { S: "Short", R: "Regular", L: "Long" };
const LENGTH_WORDS = { short: "S", regular: "R", long: "L", s: "S", r: "R", l: "L" };
const STANDARD_DROP = 6;

// Quiz fit answer -> the live menswearhouse.com Fit filter values.
const FIT_TO_CATALOG = {
  skinny: ["skinny"],
  close: ["slim", "skinny"],
  balanced: ["modern"],
  roomy: ["classic", "relaxed"],
  relaxed: ["relaxed"],
  executive: ["executive"],
};

export function parseJacket(raw) {
  if (raw == null) return null;
  const text = String(raw).trim().toLowerCase();
  if (!text) return null;
  const match = text.match(/(\d{2,3})(?:\s*(short|regular|long|[srl]))?/);
  if (!match) return null;
  const chest = Number(match[1]);
  if (!chest || chest < 30 || chest > 70) return null;
  return { chest, length: match[2] ? LENGTH_WORDS[match[2]] : null };
}

export function parseHeight(raw) {
  if (raw == null) return null;
  const text = String(raw)
    .trim()
    .toLowerCase()
    .replace(/[“”″]/g, "\"")
    .replace(/[‘’′]/g, "'");
  if (!text) return null;

  let feet;
  let inches;
  let match = text.match(/(\d+)\s*(?:ft|feet|')\s*(\d{1,2})?/);
  if (match) {
    feet = Number(match[1]);
    inches = Number(match[2] || 0);
  } else if ((match = text.match(/^(\d+)\s+(\d{1,2})$/))) {
    feet = Number(match[1]);
    inches = Number(match[2]);
  } else if ((match = text.match(/^(\d+)$/))) {
    const total = Number(match[1]);
    if (total >= 48 && total <= 96) {
      feet = Math.floor(total / 12);
      inches = total % 12;
    } else if (total >= 4 && total <= 7) {
      feet = total;
      inches = 0;
    } else {
      return null;
    }
  } else {
    return null;
  }

  if (inches >= 12) {
    feet += Math.floor(inches / 12);
    inches %= 12;
  }
  if (feet < 4 || feet > 8) return null;
  return { feet, inches, total: feet * 12 + inches };
}

export function getFitSignals(answers) {
  const signals = new Set(fitIssueValues(answers));
  const chest = parseJacket(answers.measurements?.jacket)?.chest || largestSize(answers.measurements?.chest);
  const waist = largestSize(answers.measurements?.waist);
  if (chest && waist) {
    const drop = chest - waist;
    if (drop >= 8) signals.add("athleticBuild");
    if (drop <= 4) signals.add("fullerMidsection");
  }
  return signals;
}

function heightFromMeasurements(answers) {
  const parsed = parseHeight(answers.measurements?.height);
  if (parsed) return parsed;
  const feet = Number(answers.measurements?.heightFeet);
  if (!feet) return null;
  const inches = Number(answers.measurements?.heightInches) || 0;
  return { feet, inches, total: feet * 12 + inches };
}

function heightLength(answers) {
  if (answers.height === "short") return "S";
  if (answers.height === "regular") return "R";
  if (answers.height === "tall" || answers.height === "extra-tall") return "L";
  const inches = Number(answers.height);
  if (Number.isFinite(inches) && inches >= 48) {
    if (inches < 67) return "S";
    if (inches > 72) return "L";
    return "R";
  }

  const parsed = heightFromMeasurements(answers);
  if (!parsed?.total) return null;
  if (parsed.total < 67) return "S";
  if (parsed.total > 72) return "L";
  return "R";
}

export function inferLength(answers) {
  const fromJacket = parseJacket(answers.measurements?.jacket)?.length
    || (["S", "R", "L"].includes(answers.measurements?.jacketLength) ? answers.measurements.jacketLength : null);
  if (fromJacket) return fromJacket;

  const base = heightLength(answers);
  if (!base) return null;
  const signals = getFitSignals(answers);
  let index = LENGTHS.indexOf(base);
  if (signals.has("runsLong")) index = Math.max(0, index - 1);
  if (signals.has("runsShort")) index = Math.min(LENGTHS.length - 1, index + 1);
  return LENGTHS[index];
}

export const SHIRT_SIZE_CHEST = { XS: 36, S: 38, M: 40, L: 42, XL: 46, XXL: 48, "3XL": 52, "4XL": 56, "5XL": 60 };

function buildDrop(answers) {
  const signals = getFitSignals(answers);
  if (signals.has("athleticBuild")) return 8;
  if (signals.has("fullerMidsection") || signals.has("waistPinch")) return 4;
  return STANDARD_DROP;
}

export const SHIRT_ORDER = ["XS", "S", "M", "L", "XL", "XXL", "3XL", "4XL", "5XL"];

// Usual sizes can be one value (older saved answers) or a list from the multi-select step.
export function sizeList(value) {
  if (Array.isArray(value)) return value.filter(Boolean).map(String);
  return value ? [String(value)] : [];
}

function largestSize(value) {
  const list = sizeList(value).map(Number).filter(Number.isFinite).sort((a, b) => a - b);
  return list.at(-1) ?? null;
}

function sortedShirts(value) {
  return sizeList(value)
    .filter((size) => SHIRT_ORDER.includes(size))
    .sort((a, b) => SHIRT_ORDER.indexOf(a) - SHIRT_ORDER.indexOf(b));
}

function sortedWaists(value) {
  return sizeList(value).map(Number).filter(Number.isFinite).sort((a, b) => a - b);
}

// Results show the range the shopper picked, for example "M–L" or "32–34".
export function shirtRange(value) {
  const list = sortedShirts(value);
  if (!list.length) return null;
  return list[0] === list.at(-1) ? list[0] : `${list[0]}–${list.at(-1)}`;
}

export function waistRange(value) {
  const list = sortedWaists(value);
  if (!list.length) return null;
  return list[0] === list.at(-1) ? String(list[0]) : `${list[0]}–${list.at(-1)}`;
}

// The estimate starts from the largest size picked, so a size that fluctuates gets room a tailor can take in.
function knownChest(answers) {
  const largestShirt = sortedShirts(answers.everydaySizes?.shirt).at(-1);
  return parseJacket(answers.measurements?.jacket)?.chest
    || largestSize(answers.measurements?.chest)
    || SHIRT_SIZE_CHEST[largestShirt]
    || null;
}

function knownWaist(answers) {
  const largestWaist = sortedWaists(answers.everydaySizes?.waist).at(-1);
  return largestSize(answers.measurements?.waist) || largestWaist || null;
}

export function getSizeEstimate(answers) {
  const parsedJacket = parseJacket(answers.measurements?.jacket);
  const lengthCode = parsedJacket?.length || inferLength(answers) || "R";
  const chest = knownChest(answers);
  const waist = knownWaist(answers);
  if (!chest && !waist) {
    return { jacket: null, pants: null, length: LENGTH_NAMES[lengthCode], lengthCode };
  }
  const jacketSize = Math.round((parsedJacket?.chest ?? chest ?? waist + buildDrop(answers)) / 2) * 2;
  return {
    jacket: `${jacketSize}${lengthCode}`,
    pants: `${waist ?? jacketSize - buildDrop(answers)}W`,
    length: LENGTH_NAMES[lengthCode],
    lengthCode,
  };
}

export function describeSize(size) {
  const parts = [];
  if (size?.jacket) {
    const chest = String(size.jacket).replace(/[SRL]$/i, "");
    const length = (size.length || "Regular").toLowerCase();
    parts.push(`${chest} ${length} jacket`);
  } else if (size?.length) {
    parts.push(`${size.length.toLowerCase()} length jacket`);
  }
  if (size?.pants) {
    const waist = String(size.pants).replace(/W$/i, "");
    parts.push(`${waist}-inch waist`);
  }
  return parts.join(", ");
}

export function inferLikelySize(answers) {
  const length = inferLength(answers);
  const estimate = getSizeEstimate(answers);
  if (!estimate.jacket) {
    return length ? `${LENGTH_NAMES[length]} (${length}) length` : "Regular (R) length";
  }
  return `${estimate.jacket} jacket, ${estimate.pants.replace("W", "")} waist pants`;
}

export function recommendTailoring(answers) {
  const signals = getFitSignals(answers);
  if (signals.has("athleticBuild")) {
    return {
      id: "signature",
      reason: "Shapes the jacket waist to your trimmer build and sets the pants waist.",
      because: "Your chest and waist point to an athletic build, so we'll take in the jacket and pants waist to match.",
    };
  }
  if (signals.has("fullerMidsection")) {
    return {
      id: "signature",
      reason: "Adjusts the jacket button point so nothing pulls.",
      because: "You said jackets pull at the button, so we'll start with more room through the middle.",
    };
  }
  if (signals.has("waistPinch")) {
    return {
      id: "signature",
      reason: "Lets out the pants waist so the waistband stops pinching.",
      because: "You said the waistband feels tight, so we'll let out the pants waist.",
    };
  }
  if (signals.has("runsLong")) {
    return {
      id: "essentials",
      reason: "Sets the sleeves to your arm length and hems the pants.",
      because: "You said sleeves and jackets usually run long, so we'll set the sleeves to your arms and hem the pants.",
    };
  }
  if (signals.has("runsShort")) {
    return {
      id: "essentials",
      reason: "Sets the sleeves to your arm length and hems the pants.",
      because: "You said sleeves and jackets usually run short, so we'll start in a longer length and finish the sleeves and hem.",
    };
  }
  if (signals.has("pantsLong")) {
    return {
      id: "essentials",
      reason: "Hems the pants so they break at your shoe.",
      because: "You said pants usually run long, so we'll hem the pants so they break at your shoe.",
    };
  }
  if (signals.has("pantsShort")) {
    return {
      id: "essentials",
      reason: "Starts with a longer inseam and hems to your shoe.",
      because: "You said pants usually run short, so we'll start with a longer inseam and hem to your shoe.",
    };
  }
  return {
    id: "essentials",
    reason: "Every suit needs a hem and a sleeve check.",
    because: "Your size usually fits off the rack, so a hem and a sleeve check is all this suit needs.",
  };
}

const budgetLabels = {
  "under-100": "under-$100 budget",
  "100-250": "$100–$250 budget",
  "250-500": "$250–$500 budget",
  "above-500": "$500+ budget",
  "under-250": "under-$250 budget",
  "250-400": "$250–$400 budget",
  "400-600": "$400–$600 budget",
  "over-600": "$600+ budget",
  "under-150": "under-$150 budget",
  "150-200": "$150–$200 budget",
  "200-250": "$200–$250 budget",
  "over-250": "$250+ budget",
};

const priceFormat = new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" });

export function formatPrice(price) {
  return priceFormat.format(price).replace(/\.00$/, "");
}

function scoreFitSignals(product, answers, evidence) {
  const signals = getFitSignals(answers);
  const fitName = (product.fitName || "This cut").toLowerCase();
  let score = 0;

  if (signals.has("broadShoulders")) {
    if (product.fit === "roomy") score += 8;
    if (product.fit === "balanced") score += 4;
    if (product.fit === "close") score -= 8;
    if (product.stretch) score += 6;
    if (product.fit !== "close") {
      evidence.push(`The ${fitName} leaves room through the shoulders and back, which a tailor can't add later.`);
    } else if (product.stretch) {
      evidence.push("Stretch in the fabric gives across the shoulders and back when you reach.");
    }
  }

  if (signals.has("athleticBuild")) {
    if (product.fit === "close") score += 12;
    if (product.fit === "balanced") score += 6;
    if (product.fit === "roomy") score -= 10;
    if (product.stretch) score += 4;
    if (product.fit === "close") {
      evidence.push(`The ${fitName} tapers from a broad chest down to a trimmer waist.`);
    } else if (product.fit === "balanced") {
      evidence.push("Fits a broad chest, and a tailor can take in the jacket and pants waist.");
    }
  }

  if (signals.has("fullerMidsection")) {
    if (product.fit === "roomy") score += 28;
    if (product.fit === "close") score -= 20;
    if (product.fit === "roomy") {
      evidence.push(`The ${fitName} gives room at the button and waist, so nothing pulls.`);
    }
  }

  if (signals.has("seatThighs")) {
    if (product.fit === "roomy") score += 20;
    if (product.stretch) score += 10;
    if (product.fit === "close" && !product.stretch) score -= 14;
    if (product.stretch) {
      evidence.push("Stretch in the fabric gives through the hips and thighs when you sit or move.");
    } else if (product.fit === "roomy") {
      evidence.push(`The ${fitName} cuts the pants fuller through the hips and thighs.`);
    }
  }

  return score;
}

function isAdjacentFit(fit, feel) {
  return fit === "balanced" || feel === "balanced";
}

// Product color keys plus their live filter color (navy -> blue), so quiz picks
// made in live-site colors match the catalog.
function colorKeysFor(product) {
  const keys = [product.colorKey, ...(product.variants ?? []).map((item) => item.colorKey)].filter(Boolean);
  return [...new Set(keys.flatMap((key) => [key, liveColor(key)]))];
}

function everyColorAvoided(product, avoid) {
  if (!avoid.length) return false;
  const keys = colorKeysFor(product);
  return keys.length > 0 && keys.every((key) => avoid.includes(key));
}

const CLOSEST_COLORS = {
  lightSoft: ["tan", "green"],
};

function preferredColorKeys(answers) {
  return colorsIn(answers.colors?.prefer);
}

function colorRank(product, answers) {
  const prefer = preferredColorKeys(answers);
  if (!prefer.length) return 0;
  const keys = colorKeysFor(product);
  if (keys.some((key) => prefer.includes(key))) return 0;
  const closest = (answers.colors?.prefer ?? []).flatMap((value) => CLOSEST_COLORS[value] ?? []);
  const indexes = keys.map((key) => closest.indexOf(key)).filter((index) => index >= 0);
  if (indexes.length) return 1 + Math.min(...indexes);
  return 9;
}

function colorMissLabel(answers, pool) {
  const prefer = preferredColorKeys(answers);
  if (!prefer.length || pool.some((product) => colorRank(product, answers) === 0)) return null;
  const picked = answers.colors?.prefer ?? [];
  if (picked.length === 1 && picked[0] === "lightSoft") {
    return "No white or pink suits right now. Closest options:";
  }
  return "None of the colors you picked are in this assortment. Closest options:";
}

function byColorThenScore(answers) {
  return (a, b) => colorRank(a, answers) - colorRank(b, answers)
    || b.score - a.score
    || a.originalIndex - b.originalIndex;
}

function matchedColor(product, prefer) {
  if (!prefer.length) return null;
  if (prefer.includes(product.colorKey)) return product.color;
  return product.variants?.find((item) => prefer.includes(item.colorKey))?.color ?? null;
}

function scoreProduct(product, answers, index) {
  answers = withFeel(product, answers);
  let score = 0;
  const evidence = [];
  const [budgetMin, budgetMax] = getBudgetRange(answers.budget);
  const formality = product.formality ?? [];
  const prefer = colorsIn(answers.colors?.prefer);
  const occasion = resolvedOccasion(answers);

  if (occasion && formality.includes(occasion)) {
    score += 32;
    evidence.push(product.occasionNotes?.[occasion] ?? `A straightforward choice for ${occasionLabels[answers.occasion] ?? occasionLabels[occasion]}.`);
  } else if (occasion) {
    score -= 18;
  }

  score += scoreFitSignals(product, answers, evidence);

  if (product.fit === scoringFeel(answers.feel)) {
    score += 26;
    evidence.push(product.cutNote ?? `The fit matches how you want it to feel: ${fitLabels[scoringFeel(answers.feel)]}.`);
  } else if (isAdjacentFit(product.fit, scoringFeel(answers.feel))) {
    score += 9;
  }

  const inBudget = product.price >= budgetMin && product.price <= budgetMax;
  if (inBudget) {
    score += 18;
    if (budgetLabels[answers.budget]) {
      evidence.push(product.compareAt
        ? `On sale at ${formatPrice(product.price)} (was ${formatPrice(product.compareAt)}), inside your ${budgetLabels[answers.budget]}.`
        : `${formatPrice(product.price)}, inside your ${budgetLabels[answers.budget]}.`);
    }
  } else if (answers.budget && answers.budget !== "flexible") {
    const edge = Math.min(Math.max(product.price, budgetMin), budgetMax);
    score -= Math.min(18, Math.ceil(Math.abs(product.price - edge) / 20));
  }

  if (scoringFeel(answers.feel) === "roomy") score += (product.comfort ?? 0) * 2;
  if (answers.tailoring !== "skip") {
    score += (product.tailoringEase ?? 0) * 2;
  }

  const colorName = matchedColor(product, prefer);
  const avoid = colorsIn(answers.colors?.avoid);
  if (colorName) {
    score += 20;
    evidence.push(`In ${colorName.toLowerCase()}, a color you picked.`);
  } else if (everyColorAvoided(product, avoid)) {
    score -= 20;
  }

  return {
    ...product,
    score,
    evidence: evidence.slice(0, 4),
    inBudget: !answers.budget || answers.budget === "flexible" || inBudget,
    originalIndex: index,
  };
}

function budgetMissLabel(budget, count, item = "suit") {
  const phrase = budgetPhrases[budget] ?? "in your budget";
  if (count === 0) return `Nothing ${phrase} matched. Closest options:`;
  const noun = count === 1 ? item : `${item}s`;
  return `Only ${count} ${noun} ${phrase} matched. Closest options:`;
}

function buildTradeoffs(product, answers) {
  answers = withFeel(product, answers);
  const notes = [];
  const [budgetMin, budgetMax] = getBudgetRange(answers.budget);
  const occasion = resolvedOccasion(answers);
  if (occasion && product.formality && !product.formality.includes(occasion)) {
    notes.push(`Not the usual choice for ${occasionLabels[answers.occasion]}.`);
  }
  if (answers.feel && product.fit && product.fit !== scoringFeel(answers.feel) && product.fitName) {
    notes.push(`${product.fitName} isn't the ${fitNameLabels[answers.feel]} you asked for.`);
  }
  if (CLOSEST_FIT_ONLY[answers.feel] && product.fit === scoringFeel(answers.feel)) {
    notes.push(`The closest fit we carry to the ${fitNameLabels[answers.feel]} you picked.`);
  }
  if (answers.budget && answers.budget !== "flexible" && !product.inBudget) {
    if (product.price > budgetMax) {
      notes.push(`Over your budget by ${formatPrice(product.price - budgetMax)}.`);
    } else if (product.price < budgetMin) {
      notes.push(`Below your ${budgetLabels[answers.budget] ?? "budget"}.`);
    }
  }
  const prefer = colorsIn(answers.colors?.prefer);
  if (prefer.length && !matchedColor(product, prefer)) {
    notes.push(`${product.color} wasn't a color you picked.`);
  }
  const avoid = colorsIn(answers.colors?.avoid);
  if (everyColorAvoided(product, avoid)) {
    notes.push(`${product.color} is a color you wanted to avoid.`);
  }
  return notes;
}

const FEEL_ALIASES = { classic: "roomy", modern: "balanced", slim: "close" };
const FIT_ORDER = ["close", "balanced", "roomy"];
const TIER_LABELS = { best: "Best Match", good: "Good Match", partial: "Partial Match" };
const TIER_RANK = { best: 0, good: 1, partial: 2 };

function titleCase(text) {
  return String(text)
    .replace(/\b\w/g, (letter) => letter.toUpperCase())
    .replace(/ Or /g, " or ");
}

function sizeCheck(answers) {
  // The v3 quiz no longer asks for sizes; only check size when an older saved answer has one.
  const askedSize = answers.measurementKnowledge || answers.measurements || answers.everydaySizes || answers.height;
  if (!askedSize) return null;
  const everyday = answers.everydaySizes ?? {};
  const estimate = getSizeEstimate(answers);
  const jacket = estimate.jacket ? String(estimate.jacket).replace(/[SRL]$/i, "") : sizeList(everyday.jacket)[0] ?? null;
  const length = inferLength(answers) ? LENGTH_NAMES[inferLength(answers)] : null;
  const waist = knownWaist(answers) ?? (sizeList(everyday.pants)[0] || null);
  const missing = !jacket ? "Jacket size missing" : !length ? "Length missing" : !waist ? "Waist missing" : null;
  return {
    id: "size",
    label: "Size",
    pass: !missing,
    line: missing ?? `${jacket} ${length} · ${waist} waist`,
  };
}

function fitCheck(product, answers) {
  answers = withFeel(product, answers);
  const feel = FEEL_ALIASES[answers.feel] ?? answers.feel;
  if (!feel || !product.fit) return null;
  const target = scoringFeel(feel);
  const wanted = titleCase(fitNameLabels[feel] ?? fitNameLabels[target] ?? "your fit");
  if (product.fit !== target) {
    const slimmer = FIT_ORDER.indexOf(product.fit) < FIT_ORDER.indexOf(target);
    return { id: "fit", label: "Fit", pass: false, line: `${slimmer ? "Slimmer" : "Roomier"} than ${wanted}` };
  }
  const signals = getFitSignals(answers);
  const tightNote = ["broadShoulders", "fullerMidsection", "seatThighs"].find((signal) => signals.has(signal));
  const tightNotes = {
    broadShoulders: "broad shoulders",
    fullerMidsection: "fuller middle",
    seatThighs: "seat and thighs",
  };
  if (tightNote && product.fit === "close" && !product.stretch) {
    return { id: "fit", label: "Fit", pass: false, line: `Slim cut · ${tightNotes[tightNote]}` };
  }
  // "Close & tapered" and "More room" each cover two catalog fits; name the one this suit is.
  const ownFit = MERGED_FIT_NAMES[feel]?.find((name) => new RegExp(name, "i").test(product.fitName ?? ""));
  const line = ownFit ? `${ownFit} Fit` : CLOSEST_FIT_ONLY[feel] ? `Closest to ${wanted}` : wanted;
  return { id: "fit", label: "Fit", pass: true, line };
}

function colorCheck(product, answers) {
  const prefer = colorsIn(answers.colors?.prefer);
  if (!prefer.length) return null;
  const avoid = colorsIn(answers.colors?.avoid);
  const picked = matchedColor(product, prefer);
  if (picked) return { id: "color", label: "Color", pass: true, line: `${picked}, your color` };
  if (everyColorAvoided(product, avoid)) {
    return { id: "color", label: "Color", pass: false, line: "A color you avoid" };
  }
  return { id: "color", label: "Color", pass: false, line: "Not your colors" };
}

function priceCheck(price, budget) {
  // "Flexible" sets no limit, so there's nothing to check and nothing to count as a match.
  if (!budget || budget === "flexible") return null;
  const [budgetMin, budgetMax] = getBudgetRange(budget);
  const range = {
    "under-100": "under $100",
    "100-250": "$100–$250",
    "250-500": "$250–$500",
    "above-500": "$500+",
    "under-250": "under $250",
    "250-400": "$250–$400",
    "400-600": "$400–$600",
    "over-600": "$600+",
    "under-150": "under $150",
    "150-200": "$150–$200",
    "200-250": "$200–$250",
    "over-250": "$250+",
  }[budget] ?? "budget";
  if (price > budgetMax) return { id: "price", label: "Price", pass: false, line: `Over ${range}` };
  if (price < budgetMin) return { id: "price", label: "Price", pass: false, line: `Under ${range}` };
  return { id: "price", label: "Price", pass: true, line: `In your ${range}` };
}

function occasionCheck(product, answers) {
  const occasion = resolvedOccasion(answers);
  if (!occasion) return null;
  const name = occasionLabels[occasion] ?? occasionLabels[answers.occasion] ?? "your event";
  const pass = (product.formality ?? []).includes(occasion);
  return { id: "occasion", label: "Occasion", pass, line: pass ? `For ${name}` : `Not for ${name}` };
}

// Product fabric text -> live Material filter value.
export function liveMaterial(fabric) {
  const text = String(fabric ?? "").toLowerCase();
  if (!text) return null;
  if (text.includes("linen")) return text.includes("blend") ? "linen-blend" : "linen";
  if (text.includes("wool")) return "wool-blend";
  if (text.includes("cotton")) return "cotton-blend";
  return "polyester-blend";
}

const materialLabels = {
  "wool-blend": "wool blend",
  linen: "linen",
  "cotton-blend": "cotton blend",
  polyester: "performance blend",
};

function materialCheck(product, answers) {
  const options = materialOptions(answers);
  if (!options.length) return null;
  const fabric = liveMaterial(product.fabric);
  const match = options.find((option) => option.filters.includes(fabric));
  if (match) return { id: "material", label: "Material", pass: true, line: `In ${materialLabels[match.value] ?? "your fabric"}` };
  const names = options.map((option) => materialLabels[option.value] ?? "your fabric");
  const list = names.length > 1 ? `${names.slice(0, -1).join(", ")} or ${names.at(-1)}` : names[0];
  return { id: "material", label: "Material", pass: false, line: `Not ${list}` };
}

// Size and fit must match. Color, price, occasion, and material are nice-to-haves; unanswered ones are left out.
export function matchBadge(product, answers, { renting = false } = {}) {
  const must = renting ? [] : [sizeCheck(answers), fitCheck(product, answers)].filter(Boolean);
  const nice = [
    colorCheck(product, answers),
    renting ? priceCheck(product.total ?? product.price, answers.rentalBudget) : priceCheck(product.price, answers.budget),
    occasionCheck(product, answers),
    materialCheck(product, answers),
  ].filter(Boolean);
  const miss = must.find((check) => !check.pass) ?? null;
  const niceCount = nice.filter((check) => check.pass).length;
  // Best = the fit plus two other answers, or every other answer when fewer than two were given.
  const tier = miss ? "partial" : niceCount >= Math.min(2, nice.length) ? "best" : "good";
  return {
    tier,
    label: TIER_LABELS[tier],
    miss: miss?.line ?? null,
    checks: [...must, ...nice],
  };
}

function passedChecks(item) {
  return (item.badge?.checks ?? []).filter((check) => check?.pass).length;
}

// Tier first. Within a tier, the suits that meet the most of the shopper's
// answers come first; ties keep the existing score and color order.
function byTier(list) {
  return list
    .map((item, index) => ({ item, index, passed: passedChecks(item) }))
    .sort((a, b) => TIER_RANK[a.item.badge.tier] - TIER_RANK[b.item.badge.tier] || b.passed - a.passed || a.index - b.index)
    .map(({ item }) => item);
}

function maxPossibleScore(answers) {
  const prefer = colorsIn(answers.colors?.prefer)[0];
  const occasion = resolvedOccasion(answers);
  const [budgetMin, budgetMax] = getBudgetRange(answers.budget);
  const price = budgetMax === Infinity ? Math.max(budgetMin, 700) : (budgetMin + budgetMax) / 2;
  let best = 0;
  for (const fit of ["close", "balanced", "roomy"]) {
    for (const stretch of [false, true]) {
      const candidate = {
        fit,
        stretch,
        fitName: "Suit",
        formality: occasion ? [occasion] : [],
        versatility: 5,
        comfort: 5,
        tailoringEase: 5,
        price,
        colorKey: prefer,
        color: "Navy",
        cutNote: "cut",
        rewearNote: "rewear",
      };
      const scored = scoreProduct(candidate, answers, 0);
      if (scored.score > best) best = scored.score;
    }
  }
  return best || 1;
}

function honestPercent(score, maxScore) {
  const percent = Math.round((score / maxScore) * 98);
  return Math.max(35, Math.min(98, percent));
}

export function getRecommendations(answers, assortment = products) {
  const pool = assortment.map((product, index) => ({
    ...scoreProduct(product, answers, index),
    colorRank: colorRank(product, answers),
  }));
  const byScore = (a, b) => b.score - a.score || a.originalIndex - b.originalIndex;
  const prefer = preferredColorKeys(answers);
  const inBudget = pool.filter((product) => product.inBudget).sort(byScore);
  const overBudget = pool.filter((product) => !product.inBudget).sort(byScore);
  const ranked = prefer.length ? [...pool].sort(byColorThenScore(answers)) : [...inBudget, ...overBudget];
  const maxScore = maxPossibleScore(answers);
  const limitedBudget = answers.budget && answers.budget !== "flexible";
  const budgetMiss = limitedBudget && inBudget.length < 3
    ? { label: budgetMissLabel(answers.budget, inBudget.length), count: inBudget.length }
    : null;

  const result = byTier(ranked.map((product) => {
    const [budgetMin, budgetMax] = getBudgetRange(answers.budget);
    return {
      ...product,
      matchPercent: honestPercent(product.score, maxScore),
      badge: matchBadge(product, answers),
      bundlePrice: product.price + (answers.tailoring === "bundle" ? TAILORING_ESTIMATE : 0),
      budgetOver: limitedBudget && product.price > budgetMax ? product.price - budgetMax : null,
      belowBudget: limitedBudget && product.price < budgetMin,
      tradeoffs: buildTradeoffs(product, answers),
    };
  }));
  result.budgetMiss = budgetMiss;
  result.colorMiss = colorMissLabel(answers, pool);
  return result;
}

export function quizCatalogIds(answers, limit = 9) {
  const prefer = new Set(colorsIn(answers.colors?.prefer));
  const ids = [];
  for (const product of getRecommendations(answers).slice(0, limit)) {
    const options = product.variants?.length
      ? product.variants
      : [{ colorKey: product.colorKey, catalogId: product.catalogId }];
    const chosen = options.filter((option) => {
      if (!option.catalogId) return false;
      if (prefer.size && !prefer.has(option.colorKey) && !prefer.has(liveColor(option.colorKey))) return false;
      return true;
    });
    if (prefer.size && !chosen.length) continue;
    for (const option of chosen) ids.push(option.catalogId);
  }
  return [...new Set(ids)];
}

export function quizListingFilters(answers) {
  const selections = {};
  const prefer = colorsIn(answers.colors?.prefer);
  if (prefer.length) selections.color = [...prefer];
  const fits = feelsOf(answers).flatMap((feel) => FIT_TO_CATALOG[feel] ?? []);
  if (fits.length) selections.fit = [...new Set(fits)];
  const materials = materialOptions(answers).flatMap((option) => option.filters);
  if (materials.length) selections.material = [...new Set(materials)];

  // Budget maps onto the live Price filter buckets; "Flexible" leaves price open.
  const PRICE_BUCKETS = {
    "under-100": ["under-50", "50-100"],
    "100-250": ["100-250"],
    "250-500": ["250-500"],
    "above-500": ["above-500"],
  };
  if (PRICE_BUCKETS[answers.budget]) selections.price = PRICE_BUCKETS[answers.budget];
  const filters = { selections, priceMin: null, priceMax: null };
  return filters;
}

const DAY_MS = 24 * 60 * 60 * 1000;

function parseIsoDate(value) {
  const match = String(value ?? "").match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (!match) return null;
  return new Date(Number(match[1]), Number(match[2]) - 1, Number(match[3]));
}

function startOfDay(date) {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate());
}

function addDays(date, days) {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate() + days);
}

const dateFormat = new Intl.DateTimeFormat("en-US", { weekday: "short", month: "short", day: "numeric" });

export function formatDate(date) {
  return date ? dateFormat.format(date) : "";
}

export function rentalDates(eventDate, today = new Date()) {
  const event = parseIsoDate(eventDate);
  if (!event) return null;
  const daysAway = Math.round((event - startOfDay(today)) / DAY_MS);
  return {
    event,
    ready: addDays(event, -RENTAL_READY_DAYS),
    returnBy: addDays(event, 1),
    daysAway,
    past: daysAway < 0,
    tooSoon: daysAway >= 0 && daysAway < RENTAL_MIN_LEAD_DAYS,
  };
}

export function rentalPieces(answers) {
  const pack = RENTAL_PACKAGES.find((item) => item.id === Number(answers.pieces));
  if (!pack) return [];
  return pack.pieces
    .map((id) => RENTAL_PIECES.find((piece) => piece.id === id))
    .filter(Boolean);
}

export function rentalTotal(look, pieces) {
  return Math.round((look.price + pieces.reduce((sum, piece) => sum + piece.price, 0)) * 100) / 100;
}

const RENTAL_TYPE_SCORES = {
  formal: { tux: 16, dinner: 12, tailcoat: 14, suit: -12 },
  wedding: { tux: 6, dinner: 4, tailcoat: 0, suit: 6 },
  prom: { tux: 8, dinner: 10, tailcoat: -20, suit: 2 },
  special: { tux: 4, dinner: 6, tailcoat: -20, suit: 6 },
};

const RENTAL_TYPE_NOTES = {
  formal: {
    tux: "A true tuxedo, with the satin details black tie calls for.",
    dinner: "A dinner jacket reads as black tie, with more personality.",
    tailcoat: "A full-dress tailcoat, for the most formal invitations.",
  },
  wedding: {
    tux: "A tuxedo looks right for the groom, the wedding party, or an evening wedding.",
    suit: "A suit fits most ceremonies, from daytime to evening.",
    dinner: "A dinner jacket stands out at an evening reception.",
    tailcoat: "A tailcoat suits the most formal ceremonies.",
  },
  prom: {
    tux: "A tuxedo is the classic prom pick.",
    dinner: "A dinner jacket stands out in photos.",
    suit: "A suit keeps it sharp and simple.",
  },
  special: {
    tux: "A tuxedo dresses up any celebration.",
    dinner: "A dinner jacket feels festive without going overboard.",
    suit: "A suit is easy to wear at most celebrations.",
  },
};

function scoreRental(look, answers, pieces, index) {
  let score = 0;
  const evidence = [];
  const [budgetMin, budgetMax] = getBudgetRange(answers.rentalBudget);
  const prefer = colorsIn(answers.colors?.prefer);
  const total = rentalTotal(look, pieces);
  const occasion = resolvedOccasion(answers);

  if (occasion && look.formality.includes(occasion)) {
    score += 32;
    const note = RENTAL_TYPE_NOTES[occasion]?.[look.type];
    if (note) evidence.push(note);
  } else if (occasion) {
    score -= 18;
  }
  score += RENTAL_TYPE_SCORES[occasion]?.[look.type] ?? 0;

  const inBudget = total >= budgetMin && total <= budgetMax;
  if (inBudget) {
    score += 18;
  } else if (answers.rentalBudget && answers.rentalBudget !== "flexible") {
    const edge = Math.min(Math.max(total, budgetMin), budgetMax);
    score -= Math.min(18, Math.ceil(Math.abs(total - edge) / 10));
  }

  const avoid = colorsIn(answers.colors?.avoid);
  if (prefer.includes(look.colorKey)) {
    score += 20;
    evidence.push(`In ${look.color.toLowerCase()}, a color you picked.`);
  } else if (avoid.includes(look.colorKey)) {
    score -= 20;
  }

  if (look.rating != null && look.reviews >= 20) {
    score += Math.max(0, Math.round((look.rating - 4) * 10));
    if (look.rating >= 4.3) {
      evidence.push(`Rated ${look.rating.toFixed(1)} out of 5 by ${look.reviews.toLocaleString("en-US")} renters.`);
    }
  }

  return {
    ...look,
    score,
    total,
    evidence: evidence.slice(0, 4),
    inBudget: !answers.rentalBudget || answers.rentalBudget === "flexible" || inBudget,
    originalIndex: index,
  };
}

function rentalTradeoffs(look, answers) {
  const notes = [];
  const occasion = resolvedOccasion(answers);
  if (occasion && !look.formality.includes(occasion)) {
    notes.push(`Not the usual choice for ${occasionLabels[answers.occasion]}.`);
  } else if (occasion === "formal" && look.type === "suit") {
    notes.push("A suit, not a tuxedo. Some black-tie invitations expect a tux.");
  }
  const prefer = colorsIn(answers.colors?.prefer);
  const avoid = colorsIn(answers.colors?.avoid);
  if (prefer.length && !prefer.includes(look.colorKey)) notes.push(`${look.color} wasn't a color you picked.`);
  if (avoid.includes(look.colorKey)) notes.push(`${look.color} is a color you wanted to avoid.`);
  if (look.reviews < 20) notes.push(look.reviews ? `Only ${look.reviews} reviews so far.` : "No reviews yet.");
  return notes;
}

function maxRentalScore(answers, pieces) {
  const [budgetMin, budgetMax] = getBudgetRange(answers.rentalBudget);
  const pieceTotal = pieces.reduce((sum, piece) => sum + piece.price, 0);
  const price = (budgetMax === Infinity ? Math.max(budgetMin, 300) : (budgetMin + budgetMax) / 2) - pieceTotal;
  let best = 0;
  for (const type of Object.keys(RENTAL_TYPE_NAMES)) {
    const candidate = {
      type,
      price,
      colorKey: colorsIn(answers.colors?.prefer)[0],
      color: "Black",
      rating: 5,
      reviews: 1000,
      formality: resolvedOccasion(answers) ? [resolvedOccasion(answers)] : [],
    };
    best = Math.max(best, scoreRental(candidate, answers, pieces, 0).score);
  }
  return best || 1;
}

export function getRentalRecommendations(answers, assortment = rentals) {
  const pieces = rentalPieces(answers);
  const pool = assortment.map((look, index) => ({
    ...scoreRental(look, answers, pieces, index),
    colorRank: colorRank(look, answers),
  }));

  const byScore = (a, b) => b.score - a.score || a.originalIndex - b.originalIndex;
  const prefer = preferredColorKeys(answers);
  const inBudget = pool.filter((look) => look.inBudget).sort(byScore);
  const overBudget = pool.filter((look) => !look.inBudget).sort(byScore);
  const ranked = prefer.length ? [...pool].sort(byColorThenScore(answers)) : [...inBudget, ...overBudget];
  const maxScore = maxRentalScore(answers, pieces);

  const result = byTier(ranked.map((look) => ({
    ...look,
    matchPercent: honestPercent(look.score, maxScore),
    badge: matchBadge(look, answers, { renting: true }),
    tradeoffs: rentalTradeoffs(look, answers),
  })));
  result.budgetMiss = null;
  result.colorMiss = colorMissLabel(answers, pool);
  return result;
}

export function buildResultSummary(answers) {
  const prefer = (answers.colors?.prefer ?? []).map((value) => {
    const palette = questions.colors.options.find((option) => option.value === value);
    return palette?.label ?? value;
  });
  return {
    mode: answers.mode === "rent" ? "rent" : "buy",
    dates: rentalDates(answers.eventDate),
    pieces: rentalPieces(answers),
    occasion: occasionLabels[resolvedOccasion(answers)] ?? occasionLabels[answers.occasion] ?? "your event",
    fit: feelsOf(answers).map((feel) => fitLabels[feel]).filter(Boolean).join(" or ") || "a balanced fit",
    fitName: feelsOf(answers).map((feel) => fitNameLabels[feel]).filter(Boolean).join(", ") || "balanced fit",
    size: inferLikelySize(answers),
    sizeEstimate: getSizeEstimate(answers),
    // A shopper who chose "No, just the suit" gets no suggestion at all.
    tailoring: answers.tailoring === "skip" ? null : recommendTailoring(answers),
    fitNotes: [...getFitSignals(answers)].map((signal) => fitNoteLabels[signal]),
    colors: prefer,
    needsMeasurementHelp: isLowConfidence(answers),
  };
}
