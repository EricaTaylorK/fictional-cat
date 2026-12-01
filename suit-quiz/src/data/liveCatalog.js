// Suits from the live menswearhouse.com Suits listing (all 4 pages), captured
// 2026-11-30 into liveSuits.json. Each row is:
// [styleCode, slug, brand, name, price, compareAt, rating, reviews,
//  fabricContent, stretch (0/1), siteColorFamily, imageColorCodes[]]
//
// The quiz needs fit, fabric, colors, and occasions for scoring. The listing
// doesn't carry those as fields, so they are read from the product name, the
// fabric content line, and each color's image code. Prices and ratings are a
// snapshot and will drift from the live site.
import rows from "./liveSuits.json";

const IMAGE_BASE = "https://image.menswearhouse.com/is/image/TMW/";

function image(code, colorCode) {
  return `${IMAGE_BASE}TMW_${code}_${colorCode}_MAIN?wid=800&fmt=jpeg&qlt=85`;
}

// Words in a color code -> quiz color key. First recognized word wins, so
// "LIGHT_BLUE_PLAID" is blue and "BURG_NAVY_TAN" is burgundy.
const COLOR_WORDS = {
  navy: ["NAVY", "NVY", "MIDNIGHT", "INDIGO"],
  blue: ["BLUE", "BLUEPOSTMAN", "BLUEBLACK", "BLUEWHITE", "SKY", "STEEL", "ROYAL", "DENIM", "SLATE", "CHAMBRAY"],
  gray: ["GRAY", "GREY", "CHARCOAL", "CHAR", "GRAPHITE", "PLATINUM", "DOVE", "DRAY", "GREYBROWN", "BW", "BLACKWHITE"],
  black: ["BLACK", "BLK"],
  brown: ["BROWN", "CHOCOLATE", "MOCHA", "COPPER", "BRONZE", "RUSSET"],
  tan: ["TAN", "TANBLUE", "KHAKI", "BEIGE", "STONE", "WHEAT", "CAMEL", "OATMEAL", "TAUPE", "ECRU", "BONE", "YELLOW"],
  burgundy: ["BURGUNDY", "BURG", "BURGNVYTAN", "WINE", "BERRY", "VIOLET"],
  green: ["GREEN", "GRN", "OLIVE", "SAGE", "TEAL", "HUNTER"],
  pink: ["PINK", "ROSE", "CORAL", "RASPBERRY"],
  white: ["WHITE"],
  red: ["RED"],
  orange: ["RUST"],
};
const WORD_TO_KEY = new Map(Object.entries(COLOR_WORDS).flatMap(([key, words]) => words.map((word) => [word, key])));

const WORD_LABELS = {
  BLUEPOSTMAN: "Blue", BLUEBLACK: "Blue/Black", BLUEWHITE: "Blue/White", BLACKWHITE: "Black/White", BW: "Black/White",
  GREYBROWN: "Gray/Brown", TANBLUE: "Tan/Blue", BURGNVYTAN: "Burgundy/Navy/Tan", BURG: "Burgundy", GRN: "Green",
  BLK: "Black", NVY: "Navy", PLD: "Plaid", LT: "Light", DK: "Dark", MED: "Medium", CHAR: "Charcoal", DRAY: "Gray",
  WP: "Windowpane", GING: "Gingham", CHECKPLAID: "Check Plaid", GREY: "Gray", G: "", SOLID: "", BASIC: "", CASUAL: "",
};

const PATTERN = /PLAID|CHECK|WINDOW|TIC|HOUNDSTOOTH|STRIPE|DONEGAL|SEERSUCKER|GRID|NEAT|GING|PLD/;
const PATTERN_NAME = /plaid|check|windowpane|tic\b|houndstooth|stripe|donegal|seersucker|grid|pinstripe/i;

function colorTokens(colorCode) {
  // "01_CALVIN_KLEIN_2_PIECE_SUITS_NAVY_SOLID" -> ["NAVY", "SOLID"]
  const parts = colorCode.split(/_(?:2|3)_PIECE_(?:SUITS|TUXEDO)_|_SUIT_JACKETS_/);
  return (parts.length > 1 ? parts.at(-1) : colorCode).split("_").filter(Boolean);
}

function colorKeyOf(tokens) {
  for (const token of tokens) {
    const key = WORD_TO_KEY.get(token);
    if (key) return key;
  }
  return "gray";
}

function colorLabel(tokens) {
  const words = tokens
    .map((token) => (token in WORD_LABELS ? WORD_LABELS[token] : token.charAt(0) + token.slice(1).toLowerCase()))
    .filter(Boolean);
  return words.join(" ") || "Solid";
}

function fitOf(name) {
  const text = name.toLowerCase();
  if (text.includes("skinny")) return { fit: "close", fitName: "Skinny fit" };
  if (text.includes("slim") || text.includes("x-fit")) return { fit: "close", fitName: "Slim fit" };
  if (text.includes("tailored")) return { fit: "close", fitName: "Tailored fit" };
  if (text.includes("executive")) return { fit: "roomy", fitName: "Executive fit" };
  if (text.includes("relaxed")) return { fit: "roomy", fitName: "Relaxed fit" };
  if (text.includes("classic")) return { fit: "roomy", fitName: "Classic fit" };
  return { fit: "balanced", fitName: "Modern fit" };
}

function percent(content, fiber) {
  const match = content.match(new RegExp(`(\\d+)%\\s*${fiber}`, "i"));
  return match ? Number(match[1]) : 0;
}

// Fabric content -> the fabric text liveMaterial() reads (wool, linen, cotton, or polyester blend).
function fabricOf(content, name) {
  const linen = percent(content, "linen");
  const wool = percent(content, "wool");
  const cotton = percent(content, "cotton");
  if (linen >= 100) return "Linen";
  if (linen >= 50) return "Linen blend";
  if (wool > 0) return wool >= 95 ? "Wool" : "Wool blend";
  if (cotton >= 50) return "Cotton blend";
  if (!content) {
    if (/linen/i.test(name)) return "Linen blend";
    if (/wool/i.test(name)) return "Wool blend";
  }
  return "Polyester blend";
}

const DARK = new Set(["navy", "black"]);
const LIGHT_WORDS = new Set(["LIGHT", "LT", "SKY", "DUSTY", "PLATINUM", "DOVE", "STEEL"]);

function occasionsOf({ name, colorKey, tokens, patterned }) {
  if (/tuxedo/i.test(name)) return ["formal", "milestone", "wedding"];
  const light = tokens.some((token) => LIGHT_WORDS.has(token));
  const dark = DARK.has(colorKey) || ((colorKey === "gray" || colorKey === "blue") && !light);
  if (dark && !patterned) {
    return colorKey === "black"
      ? ["formal", "funeral", "wedding", "work", "versatile", "milestone"]
      : ["wedding", "funeral", "work", "versatile", "milestone"];
  }
  if (dark) return ["work", "wedding", "versatile"];
  if (patterned) return ["wedding", "versatile"];
  return ["wedding", "milestone", "versatile"];
}

const CUT_NOTES = {
  close: "A slim cut that follows your shape through the chest and waist.",
  balanced: "The modern cut follows the chest and waist, then eases off so it never feels tight.",
  roomy: "The classic cut gives room through the chest, waist, and seat from the first wear.",
};

function split(total) {
  if (total == null) return null;
  const pants = Math.round(total * 0.3 * 100) / 100;
  return { jacket: Math.round((total - pants) * 100) / 100, pants };
}

function styleCodeOf(product) {
  return String(product.image ?? "").match(/\/TMW_([A-Z0-9]{4})_/)?.[1] ?? null;
}

export function liveSuitProducts(curated = []) {
  const taken = new Set(curated.map(styleCodeOf).filter(Boolean));
  // The live listing has a few separate styles that share one photo and name
  // (e.g. 3BYR and 3BYN). Keep the first so results don't show twins.
  const seenLooks = new Set();
  return rows
    .filter(([code]) => !taken.has(code))
    .filter(([, , brand, name, price, , , , , , , colorCodes]) => {
      const look = `${brand}|${name}|${price}|${colorCodes[0]?.split("_").slice(1).join("_")}`;
      if (seenLooks.has(look)) return false;
      seenLooks.add(look);
      return true;
    })
    .map(([code, slug, brand, name, price, compareAt, rating, reviews, content, stretch, , colorCodes]) => {
      const variants = colorCodes.map((colorCode) => {
        const tokens = colorTokens(colorCode);
        return { colorKey: colorKeyOf(tokens), color: colorLabel(tokens), image: image(code, colorCode), catalogId: null, tokens };
      });
      const lead = variants[0];
      const patterned = PATTERN_NAME.test(name) || PATTERN.test(lead.tokens.join("_"));
      const { fit, fitName } = fitOf(name);
      const now = split(price);
      const was = split(compareAt);
      const formality = occasionsOf({ name, colorKey: lead.colorKey, tokens: lead.tokens, patterned });
      return {
        id: `live-${code.toLowerCase()}`,
        catalogId: null,
        liveSlug: slug,
        brand,
        name,
        color: lead.color,
        colorKey: lead.colorKey,
        fitName,
        fabric: fabricOf(content, name),
        fit,
        price,
        compareAt,
        jacket: { price: now.jacket, compareAt: was?.jacket ?? null },
        pants: { price: now.pants, compareAt: was?.pants ?? null },
        rating: rating ?? null,
        reviews: reviews ?? 0,
        image: lead.image,
        variants: variants.length > 1 ? variants.map(({ tokens, ...variant }) => variant) : undefined,
        formality,
        versatility: formality.includes("funeral") ? 5 : 3,
        comfort: stretch ? 5 : 3,
        tailoringEase: 4,
        stretch: Boolean(stretch),
        cutNote: CUT_NOTES[fit],
        rewearNote: patterned
          ? "A pattern that shows a little personality. Best for work and events where you can have some fun."
          : "A solid you can wear again and again.",
      };
    });
}
