// Turns a Style Expert suit into the shape the site's filter sheet reads
// (src/filters.js), so the real PGP filters can narrow the quiz results.
// Every value comes from the suit's own data. Sizes are the one exception:
// the quiz data has none, so each suit gets a believable chest range,
// expanded to live Men's Wearhouse sizes the same way the site catalog does.
import { FACETS } from "../../../src/data/catalog.js";
import { sizesForChests } from "../../../src/data/mwSizes.js";
import { liveColor } from "../data/products.js";
import { liveMaterial } from "./recommendation.js";

const BRAND_IDS = Object.fromEntries(
  (FACETS.find((facet) => facet.id === "brand")?.options ?? []).map((option) => [option.label.toLowerCase(), option.id])
);

// Quiz occasion tags -> the live Occasion filter values.
const OCCASION_IDS = {
  work: "business",
  wedding: "wedding",
  formal: "formal",
  prom: "prom",
  casual: "casual",
};

const PATTERNS = [
  ["plaid", /PLAID|PLD|WINDOWPANE|_WP_|TARTAN/],
  ["check", /CHECK|HOUNDSTOOTH|GING|GRID|_TIC|NEAT/],
  ["stripe", /STRIPE|SEERSUCKER/],
  ["texture", /DONEGAL|SHARKSKIN|TWILL|TEXTURE|BIRDSEYE|NAILHEAD/],
];

function slug(text) {
  return String(text).toLowerCase().replace(/&/g, "and").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
}

function brandId(name) {
  const key = String(name ?? "").toLowerCase();
  return BRAND_IDS[key] ?? Object.entries(BRAND_IDS).find(([label]) => label.startsWith(key) || key.startsWith(label))?.[1] ?? slug(name);
}

function fitId(product) {
  const name = String(product.fitName ?? "").toLowerCase();
  for (const id of ["executive", "skinny", "slim", "modern", "classic", "relaxed"]) {
    if (name.includes(id)) return id;
  }
  return { close: "slim", balanced: "modern", roomy: "classic" }[product.fit] ?? "modern";
}

function typeId(product) {
  const name = String(product.name ?? "");
  if (/tux/i.test(name)) return "tuxedo";
  if (/separate/i.test(name)) return "separates";
  if (/3[- ]?piece|three[- ]piece|vested/i.test(name)) return "3-piece";
  return "2-piece";
}

function variantsOf(product) {
  return product.variants?.length ? product.variants : [{ colorKey: product.colorKey, image: product.image }];
}

function patternsOf(product) {
  const found = new Set();
  for (const variant of variantsOf(product)) {
    const image = String(variant.image ?? "").toUpperCase();
    const match = PATTERNS.find(([, pattern]) => pattern.test(image));
    found.add(match ? match[0] : "solid");
  }
  return [...found];
}

function seed(id) {
  return [...String(id)].reduce((sum, char) => sum + char.charCodeAt(0), 0);
}

// Stand-in size run: chests 36–46, 38–48, or 40–50, picked from the suit id.
function chestsFor(id) {
  const start = 36 + (seed(id) % 3) * 2;
  return Array.from({ length: 6 }, (_, index) => String(start + index * 2));
}

export function toListingProduct(product) {
  return {
    id: product.id,
    name: product.name ?? "",
    brandName: product.brand ?? "",
    brand: brandId(product.brand),
    price: product.price,
    rating: product.rating ?? 0,
    reviews: product.reviews ?? 0,
    newest: 0,
    // Even chests and waists only, as the size filter design lists them.
    sizes: sizesForChests(chestsFor(product.id)).filter(evenSize),
    colors: [...new Set(variantsOf(product).map((variant) => liveColor(variant.colorKey)).filter(Boolean))],
    fit: fitId(product),
    type: typeId(product),
    material: liveMaterial(product.fabric),
    pattern: patternsOf(product),
    occasions: [...new Set((product.formality ?? []).map((tag) => OCCASION_IDS[tag]).filter(Boolean))],
    promos: [],
  };
}

function evenSize(id) {
  const number = id.match(/^(\d+)/);
  return !number || Number(number[1]) % 2 === 0;
}
