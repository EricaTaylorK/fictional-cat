import { liveColor, products, SWATCH_HEX } from "./products.js";
import { rentals } from "./rentals.js";

// Stand-in for answer cards that do not have a finished icon yet.
export const PLACEHOLDER_ICON = "/icons/mw/placeholder-hammer.svg";

export const questions = {
  mode: {
    id: "mode",
    title: "Are you buying or renting?",
    help: "Not sure? Think about how many times you'll wear it.",
    type: "single",
    options: [
      { value: "buy", label: "Buy a suit", detail: "Yours to keep and wear again.", icon: "/icons/mw/shop.png" },
      { value: "rent", label: "Rent a suit or tux", detail: "A suit or tux for one event.", icon: "/icons/mw/suits-bundle.png" },
    ],
  },
  occasion: {
    id: "occasion",
    title: "What's the occasion?",
    help: "Pick one. The event tells us how formal the suit should be.",
    type: "occasionPlus",
    skippable: true,
    rentHelp: "Pick one. The event helps us decide between a suit and a tux.",
    rentOptions: [
      { value: "wedding", label: "Wedding", detail: "Getting married, or going as a guest.", icon: "/icons/mw/wedding.png" },
      { value: "formal", label: "Black tie", detail: "Galas, formal dinners, and any invite that says black tie.", icon: "/icons/mw/special-event.png" },
      { value: "prom", label: "Prom", detail: "For you, or a prom-goer you're shopping for.", icon: "/icons/mw/school-event.png" },
      { value: "special", label: "Special event", detail: "A quinceañera, anniversary, or other celebration.", icon: "/icons/mw/quinceanera.png" },
    ],
    options: [
      { value: "business", label: "Work", detail: "Office days, big meetings, and interviews.", icon: "/icons/mw/suits-bundle.png" },
      { value: "wedding", label: "Wedding", detail: "Getting married, or going as a guest.", icon: "/icons/mw/wedding.png" },
      { value: "funeral", label: "Funeral", detail: "A funeral or memorial service.", icon: "/icons/mw/funeral-tile.png" },
      { value: "prom", label: "Prom", detail: "For you, or a prom-goer you're shopping for.", icon: "/icons/mw/school-event.png" },
      { value: "mixed", label: "A bit of everything", detail: "One suit for work, weddings, and whatever comes up.", icon: "/icons/mw/special-event.png" },
    ],
  },
  feel: {
    id: "feel",
    title: "Which fit options might work for you?",
    help: "Select as many as you like. It’s fine if more than one sounds right. There are no wrong answers; skip this question if you’re not sure yet.",
    progressName: "Fit",
    type: "multi",
    cards: "full",
    skippable: true,
    // Four cards cover the live menswearhouse.com Fit filter (All Suits): Close & tapered is
    // Slim + Skinny, More room is Classic + Relaxed. Older saved "skinny"/"relaxed" answers still work.
    options: [
      { value: "close", label: "Close & tapered", fitName: "Slim or Skinny Fit", detail: "A closer silhouette through the body and legs. Choose this if you like a sharper, more tapered look.", icon: "/icons/mw/sharp.png" },
      { value: "balanced", label: "Balanced", fitName: "Modern Fit", detail: "A little shape with comfortable room through the body—a good middle ground between close and roomy.", icon: "/icons/mw/balanced.png" },
      { value: "roomy", label: "More room", fitName: "Classic or Relaxed Fit", detail: "More ease through the chest, seat and legs. Classic feels more structured; Relaxed has a looser drape.", icon: "/icons/mw/relaxed.png" },
      { value: "executive", label: "Roomiest", fitName: "Executive Fit", detail: "Our roomiest cut, with extra space through the midsection and legs while staying comfortable at the chest and shoulders.", icon: "/icons/mw/relaxed.png" },
    ],
  },
  eventDate: {
    id: "eventDate",
    title: "When is the event?",
    help: "Your look is ready 3 days before the event and due back the day after.",
    type: "date",
    skippable: true,
    skipLabel: "Not sure of the date yet?",
  },
  pieces: {
    id: "pieces",
    title: "What should the look include?",
    help: "Pick one. The more pieces, the less you have to bring.",
    type: "pieces",
    skippable: true,
  },
  colors: {
    id: "colors",
    title: "Any colors in mind?",
    help: "Pick all you like and we'll show those first. Open to anything? Skip this one.",
    type: "colors",
    skippable: true,
    // Each card stores its own value in colors.prefer and expands to the live
    // menswearhouse.com Color filter values (Black, Blue, Brown, Burgundy, Gray, Green,
    // Orange, Pink, Red, Tan, White). Navy suits are filed under Blue, as on the live site.
    options: [
      { value: "classics", label: "Classics", detail: "Black, blue, and gray.", colors: ["black", "blue", "gray"], displayColors: ["black", "navy", "gray"] },
      { value: "earthTones", label: "Earth tones", detail: "Brown, tan, and green.", colors: ["brown", "tan", "green"], displayColors: ["brown", "tan", "green"] },
      { value: "richBold", label: "Rich and bold", detail: "Burgundy, red, and orange.", colors: ["burgundy", "red", "orange"], displayColors: ["burgundy", "red", "orange"] },
      { value: "lightSoft", label: "Light and soft", detail: "White and pink.", colors: ["white", "pink"], displayColors: ["white", "pink"] },
    ],
  },
  material: {
    id: "material",
    title: "Which fabrics would you like to shop?",
    help: "Select one or more. You’ll see suits in any fabric you pick.",
    type: "multi",
    cards: "full",
    skippable: true,
    // Each card maps to the live menswearhouse.com Material filter values.
    // Picking several shows suits in any of them. Older saved single answers still work.
    options: [
      {
        value: "wool-blend",
        label: "Wool Blend",
        fitName: "Temperature-regulating",
        detail: "Feels comfortable indoors and out, with natural temperature regulation.",
        filters: ["wool-blend"],
        icon: PLACEHOLDER_ICON,
      },
      {
        value: "linen",
        label: "Linen",
        fitName: "Lightweight & breathable",
        detail: "Feels airy and breezy, especially in heat and humidity.",
        filters: ["linen", "linen-blend"],
        icon: PLACEHOLDER_ICON,
      },
      {
        value: "cotton-blend",
        label: "Cotton Blend",
        fitName: "Soft & breathable",
        detail: "Soft to the touch, with a little more weight for mild days.",
        filters: ["cotton-blend"],
        icon: PLACEHOLDER_ICON,
      },
      {
        value: "polyester",
        label: "Performance Blend",
        fitName: "Wrinkle-resistant",
        detail: "Holds its shape and bounces back from wrinkles, a practical option for travel.",
        filters: ["polyester", "polyester-blend"],
        icon: PLACEHOLDER_ICON,
      },
    ],
  },
  measurementKnowledge: {
    id: "measurementKnowledge",
    title: "Do you know your suit size?",
    help: "Jacket size, pant size, or both. Even one helps.",
    type: "single",
    options: [
      { value: "some", label: "I know my size", detail: "Share your jacket size, pant size, or both.", icon: PLACEHOLDER_ICON },
      { value: "no", label: "Help me estimate", detail: "We'll work it out from your usual shirt and jeans sizes.", icon: PLACEHOLDER_ICON },
    ],
  },
  measurements: {
    id: "measurements",
    title: "What sizes do you know?",
    help: "Pick your jacket size, pant size, or both. Not sure? It's on the tag inside a suit jacket or pants you own. Just use the number.",
    type: "measurements",
  },
  fitIssues: {
    id: "fitIssues",
    title: "Where do jackets feel off?",
    help: "Pick any that apply. We'll use your answers to suggest a size and any tailoring.",
    type: "multi",
    skippable: true,
    skipLabel: "Jackets usually feel fine",
    options: [
      {
        value: "broadShoulders",
        icon: "/icons/mw/tight-shoulders.png",
        label: "Jackets pull across my shoulders or back",
        detail: "Tight when I reach forward or cross my arms",
      },
      {
        value: "fullerMidsection",
        icon: "/icons/mw/tight-button.png",
        label: "Jackets pull at the button",
        detail: "I need more room through the middle",
      },
      {
        value: "runsLong",
        icon: "/icons/mw/sleeve.png",
        label: "Sleeves and jackets usually run long",
        detail: "Sleeves cover my shirt cuff, or the jacket hangs low",
        excludes: ["runsShort"],
      },
      {
        value: "runsShort",
        icon: "/icons/mw/tight-sleeves.png",
        label: "Sleeves and jackets usually run short",
        detail: "My wrists show, or the jacket stops too high",
        excludes: ["runsLong"],
      },
    ],
  },
  pantsFit: {
    id: "pantsFit",
    title: "Where do pants feel off?",
    help: "Pick any that apply. We'll use your answers to suggest a size and any tailoring.",
    type: "multi",
    skippable: true,
    skipLabel: "Pants usually feel fine",
    options: [
      {
        value: "athleticBuild",
        icon: "/icons/mw/athletic.png",
        label: "Pants gap at the waist",
        detail: "My jacket fits my chest, but my waist is trimmer",
      },
      {
        value: "seatThighs",
        icon: "/icons/mw/baggy-pants.png",
        label: "Pants are tight through the hips or thighs",
        detail: "Snug when I sit, take stairs, or crouch",
      },
      {
        value: "waistPinch",
        icon: "/icons/mw/tight-waist.png",
        label: "Pants pinch at the waist",
        detail: "The waistband feels tight, even when the jacket is fine",
      },
      {
        value: "pantsLong",
        icon: "/icons/mw/hem.png",
        label: "Pants usually run long",
        detail: "The hem covers my shoes or stacks on the floor",
        excludes: ["pantsShort"],
      },
      {
        value: "pantsShort",
        icon: "/icons/mw/tailor-leg-hem.png",
        label: "Pants usually run short",
        detail: "The hem stops above my shoes",
        excludes: ["pantsLong"],
      },
    ],
  },
  everydaySizes: {
    id: "everydaySizes",
    title: "What sizes do you usually buy?",
    help: "We'll use these to estimate your jacket and pant size.",
    type: "sizes",
    groups: [
      {
        id: "shirt",
        label: "T-shirt or casual shirt size",
        options: ["XS", "S", "M", "L", "XL", "XXL", "3XL", "4XL", "5XL"].map((value) => ({ value, label: value })),
      },
      {
        id: "waist",
        label: "Jeans or pants waist size",
        options: [28, 29, 30, 31, 32, 33, 34, 36, 38, 40, 42, 44, 46, 48, 50, 52, 54, 56, 58, 60].map((value) => ({ value: String(value), label: String(value) })),
      },
    ],
  },
  height: {
    id: "height",
    title: "What are your height and weight?",
    help: "We ask so we can pick the right jacket and pant length and give you a better size estimate. A close guess is fine.",
    type: "height",
    skippable: true,
  },
  tailoring: {
    id: "tailoring",
    title: "Want your suit tailored?",
    help: "Most suits look sharpest with a few small adjustments. We'll suggest what yours needs, based on your answers.",
    note: "You'll see the price before checkout, and you can remove tailoring anytime.",
    type: "single",
    options: [
      { value: "consider", label: "Yes, suggest tailoring", icon: PLACEHOLDER_ICON },
      { value: "skip", label: "No, just the suit", icon: PLACEHOLDER_ICON },
    ],
  },
  budget: {
    id: "budget",
    title: "What do you want to spend?",
    help: "We ask so we can show suits in this range first.",
    type: "single",
    options: [
      // Ranges match the live menswearhouse.com Price filter (Under $50 and $50–$100 share one card).
      { value: "under-100", label: "Under $100", icon: PLACEHOLDER_ICON },
      { value: "100-250", label: "$100–$250", icon: PLACEHOLDER_ICON },
      { value: "250-500", label: "$250–$500", icon: PLACEHOLDER_ICON },
      { value: "above-500", label: "$500+", icon: PLACEHOLDER_ICON },
      { value: "flexible", label: "Flexible for the right fit", icon: PLACEHOLDER_ICON },
    ],
  },
};

// Suit Finder v3 is buy-only and short: Occasion, Fit, Colors, Material, Budget.
// Buy or Rent, rental steps, height and weight, sizes, fit issues, and tailoring are removed.
export function getQuestionFlow() {
  return ["occasion", "feel", "colors", "material", "budget"];
}

export function occasionOptions(question, answers) {
  return answers.mode === "rent" ? question.rentOptions : question.options;
}

const BUY_OCCASION = {
  business: "work",
  prom: "milestone",
  mixed: "versatile",
};

export function resolvedOccasion(answers) {
  const value = answers.occasion;
  if (!value) return null;
  if (answers.mode === "rent") return value;
  return BUY_OCCASION[value] ?? value;
}

// Older saved answers used per-color values and groups. Keep them working.
const LEGACY_COLOR_GROUPS = {
  darks: ["navy", "blue", "gray", "black"],
  warm: ["tan", "brown", "burgundy", "green"],
  light: ["white"],
  navy: ["navy"],
  gray: ["gray"],
  black: ["black"],
  brownTan: ["brown", "tan"],
  burgundy: ["burgundy"],
  green: ["green"],
  blue: ["blue"],
  pink: ["pink"],
  white: ["white"],
};

const COLOR_NAMES = {
  navy: "Navy",
  blue: "Blue",
  gray: "Gray",
  black: "Black",
  brown: "Brown",
  tan: "Tan",
  burgundy: "Burgundy",
  green: "Green",
  pink: "Pink",
  white: "White",
};

export function colorsIn(values) {
  const palettes = new Map([
    ...questions.colors.options.map((option) => [option.value, option.colors]),
    ...Object.entries(LEGACY_COLOR_GROUPS),
  ]);
  return [...new Set((Array.isArray(values) ? values : []).flatMap((value) => palettes.get(value) ?? [value]))];
}

// The card keeps its own label even when the lane only carries one of its colors.
function visibleCopy(option) {
  return { label: option.label };
}

function catalogColors(mode) {
  const items = mode === "rent" ? rentals : products.flatMap((product) => [product, ...(product.variants ?? [])]);
  return new Set(items.map((item) => liveColor(item.colorKey)));
}

export function colorThemes(mode) {
  const available = catalogColors(mode);
  return questions.colors.options
    .map((option) => {
      const colors = option.colors.filter((key) => available.has(key) || key === "pink");
      const swatchKeys = option.displayColors ?? colors;
      return {
        ...option,
        ...visibleCopy(option),
        colors,
        swatches: swatchKeys.map((key) => ({ key, hex: SWATCH_HEX[key] })),
      };
    })
    .filter((option) => option.colors.length > 0);
}
