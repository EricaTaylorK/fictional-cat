import { useEffect, useMemo, useState } from "react";
import SiteFooter from "../../../src/components/SiteFooter.jsx";
import { SWATCH_HEX } from "../data/products.js";
import { colorsIn, questions } from "../data/quizConfig.js";
import { answeredNothing, feelsOf, formatPrice, getRecommendations, materialsOf, quizListingFilters } from "../lib/recommendation.js";
import { toListingProduct } from "../lib/listingProduct.js";
import { FACETS as SITE_FACETS } from "../../../src/data/catalog.js";
import { appliedTokens, emptyFilters, matchingProducts, removeAppliedToken } from "../../../src/filters.js";
import useDesktop from "../../../src/hooks/useDesktop.js";
import FilterSheetEntry from "./FilterSheetEntry.jsx";
import "../results-pgp.css";

// Suit Finder v4 results: a standard product grid page (PGP).
// Constructor returns only suits that meet every answer, so there are no
// best/good/partial groups. The quiz answers show as applied-filter chips.

const PAGE_SIZE = 24;

const SORTS = [
  { id: "featured", label: "Featured" },
  { id: "price-asc", label: "Price Low to High" },
  { id: "price-desc", label: "Price High to Low" },
  { id: "rating", label: "Top Rated" },
];

// Facets mirror the standard PGP filter row. Each one opens the site's real
// filter sheet at that facet; "Filter" opens it with every facet closed.
const FACETS = ["Size", "Color", "Fit", "Type", "Brand", "Pattern", "Occasion", "Price"];

// Facets the sheet lists, in the live order. Promo, lining, lapel, and jacket
// style are left out: the quiz suits carry no data for them.
const SHEET_FACET_IDS = ["color", "size", "fit", "type", "brand", "pattern", "occasion", "price", "material"];
const SHEET_FACETS = SHEET_FACET_IDS.map((id) => SITE_FACETS.find((facet) => facet.id === id)).filter(Boolean);

// Quiz answers that are also live filters. Their chips keep the quiz wording
// ("Rich & Bold"), and the sheet opens with their values already checked.
const QUIZ_FACETS = {
  color: (a) => ({ ...a, colors: { ...a.colors, prefer: [] } }),
  fit: (a) => ({ ...a, feel: [] }),
  material: (a) => ({ ...a, material: [] }),
  price: (a) => ({ ...a, budget: null }),
};

function sameValues(a = [], b = []) {
  return a.length === b.length && a.every((item) => b.includes(item));
}

// What the sheet shows checked: the quiz answers as live filters, plus anything
// the shopper added in the sheet.
function sheetDraft(answers, extra) {
  const fromQuiz = quizListingFilters(answers).selections;
  return {
    selections: { ...fromQuiz, ...extra.selections },
    priceMin: extra.priceMin,
    priceMax: extra.priceMax,
  };
}

// Applying the sheet: a quiz answer stays (with its chip) while its values are
// untouched. Once the shopper edits that facet, the answer gives way to the
// sheet's selection, shown with the live filter labels.
function applySheet(answers, next) {
  const fromQuiz = quizListingFilters(answers).selections;
  let nextAnswers = answers;
  const selections = {};
  for (const [facetId, values] of Object.entries(next.selections)) {
    if (!values?.length) continue;
    if (QUIZ_FACETS[facetId] && sameValues(values, fromQuiz[facetId])) continue;
    selections[facetId] = [...values];
  }
  for (const [facetId, clear] of Object.entries(QUIZ_FACETS)) {
    const kept = sameValues(next.selections[facetId] ?? [], fromQuiz[facetId] ?? []);
    const customPrice = facetId === "price" && (next.priceMin != null || next.priceMax != null);
    if (fromQuiz[facetId]?.length && (!kept || customPrice)) nextAnswers = clear(nextAnswers);
  }
  return { answers: nextAnswers, extra: { selections, priceMin: next.priceMin, priceMax: next.priceMax } };
}

// How the lede names each occasion: "Every suit here is right for ___".
const OCCASION_LEDE = {
  business: "work",
  wedding: "a wedding",
  funeral: "a funeral or memorial",
  prom: "prom",
  mixed: "work, weddings, and whatever comes up",
};

const BUDGET_CHIPS = {
  "under-100": "Under $100",
  "100-250": "$100 – $250",
  "250-500": "$250 – $500",
  "above-500": "$500+",
};

// Chip labels follow the live listing's filter values (Modern Fit, Linen), not the quiz card titles.
const MATERIAL_CHIPS = {
  "wool-blend": "Wool Blend",
  linen: "Linen",
  "cotton-blend": "Cotton Blend",
  polyester: "Performance Blend",
};

const COLOR_CHIPS = {
  classics: "Classics",
  earthTones: "Earth Tones",
  richBold: "Rich & Bold",
  lightSoft: "Light & Soft",
};

const EMPTY_MESSAGE = "No results match your filters";

function optionLabel(question, value) {
  return question?.options?.find((option) => option.value === value) ?? null;
}

// One chip per answer the shopper gave. Removing a chip drops that answer.
export function answerChips(answers) {
  const chips = [];
  const occasion = optionLabel(questions.occasion, answers.occasion);
  if (occasion) chips.push({ key: "occasion", label: occasion.label, remove: (a) => ({ ...a, occasion: null }) });
  for (const feel of feelsOf(answers)) {
    const option = optionLabel(questions.feel, feel);
    chips.push({
      key: `feel-${feel}`,
      label: option?.fitName ?? option?.label ?? feel,
      remove: (a) => ({ ...a, feel: feelsOf(a).filter((item) => item !== feel) }),
    });
  }
  for (const color of answers.colors?.prefer ?? []) {
    const label = COLOR_CHIPS[color] ?? optionLabel(questions.colors, color)?.label;
    if (!label) continue;
    chips.push({
      key: `color-${color}`,
      label,
      remove: (a) => ({ ...a, colors: { ...a.colors, prefer: (a.colors?.prefer ?? []).filter((item) => item !== color) } }),
    });
  }
  for (const material of materialsOf(answers)) {
    if (!MATERIAL_CHIPS[material]) continue;
    chips.push({
      key: `material-${material}`,
      label: MATERIAL_CHIPS[material],
      remove: (a) => ({ ...a, material: materialsOf(a).filter((item) => item !== material) }),
    });
  }
  if (BUDGET_CHIPS[answers.budget]) {
    chips.push({ key: "budget", label: BUDGET_CHIPS[answers.budget], remove: (a) => ({ ...a, budget: null }) });
  }
  return chips;
}

function joinList(items) {
  if (items.length <= 1) return items.join("");
  if (items.length === 2) return `${items[0]} and ${items[1]}`;
  return `${items.slice(0, -1).join(", ")}, and ${items.at(-1)}`;
}

// Copy is truthful to what the quiz decided: occasion, cut, color, fabric,
// and budget. It never claims a size or body fit, because the quiz didn't ask.
export function pgpCopy(answers, count) {
  const parts = [
    feelsOf(answers).length ? "fit" : null,
    colorsIn(answers.colors?.prefer).length ? "colors" : null,
    materialsOf(answers).length ? "fabric" : null,
    BUDGET_CHIPS[answers.budget] ? "budget" : null,
  ].filter(Boolean);
  const occasion = OCCASION_LEDE[answers.occasion];

  if (answeredNothing(answers) && !BUDGET_CHIPS[answers.budget]) {
    return {
      headline: "Popular suits to start with.",
      lede: "You skipped the questions, so these are our most-reviewed suits. Answer a few and we'll narrow it down.",
    };
  }
  // Zero results keep the normal header, like the PGP keeps its title and count
  // (RFW-609). The empty message itself lives in the grid area.
  if (count === 0) {
    return {
      headline: "0 suits that check every box.",
      lede: "Try removing a filter below, or retake the quiz for a fresh lineup of suits.",
    };
  }
  const headline = count === 1 ? "1 suit that checks every box." : `${count} suits that check every box.`;
  const all = count === 1 ? "This suit" : "Every suit here";
  let lede;
  if (occasion && parts.length) {
    lede = `${all} is right for ${occasion} and matches your ${joinList(parts)}.`;
  } else if (occasion) {
    lede = `${all} is right for ${occasion}.`;
  } else {
    lede = `${all} matches your ${joinList(parts)}.`;
  }
  return { headline, lede };
}

function variantOptions(product) {
  if (product.variants?.length) return product.variants;
  return [{ colorKey: product.colorKey, color: product.color, image: product.image }];
}

function defaultVariantIndex(product, answers) {
  const options = variantOptions(product);
  const prefer = colorsIn(answers.colors?.prefer ?? []);
  const index = options.findIndex((item) => prefer.includes(item.colorKey));
  return Math.max(0, index);
}

function sortProducts(list, sort) {
  const sorted = [...list];
  if (sort === "price-asc") sorted.sort((a, b) => a.price - b.price);
  if (sort === "price-desc") sorted.sort((a, b) => b.price - a.price);
  if (sort === "rating") sorted.sort((a, b) => (b.rating ?? 0) - (a.rating ?? 0) || (b.reviews ?? 0) - (a.reviews ?? 0));
  return sorted;
}

function ShuffleIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" aria-hidden="true">
      <path fill="currentColor" d="M16.4 4.2 20 7.6l-3.6 3.4-1.1-1.2 1.2-1.1H14c-.8 0-1.6.4-2.1 1L9.7 12l2.2 2.3c.5.6 1.3 1 2.1 1h2.5l-1.2-1.1 1.1-1.2 3.6 3.4-3.6 3.4-1.1-1.2 1.2-1.1H14c-1.4 0-2.7-.7-3.5-1.8L8.6 13.4 7 15.1c-.5.6-1.3 1-2.1 1H3v-1.6h1.9c.3 0 .6-.2.8-.4l1.9-2.1-1.9-2.1c-.2-.2-.5-.4-.8-.4H3V7.4h1.9c.8 0 1.6.4 2.1 1l1.6 1.7 1.9-2c.8-1.1 2.1-1.7 3.5-1.7h2.5l-1.2-1.1 1.1-1.1Z" />
    </svg>
  );
}

function SortIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true">
      <path d="M4.5 2.5v11M2 11l2.5 2.5L7 11M11.5 13.5v-11M9 5l2.5-2.5L14 5" fill="none" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

function FilterIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true">
      <path d="M2 4h12M2 8h12M2 12h12" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" />
      <circle cx="10.5" cy="4" r="1.6" fill="#fff" stroke="currentColor" strokeWidth="1.2" />
      <circle cx="5.5" cy="8" r="1.6" fill="#fff" stroke="currentColor" strokeWidth="1.2" />
      <circle cx="9" cy="12" r="1.6" fill="#fff" stroke="currentColor" strokeWidth="1.2" />
    </svg>
  );
}

function ClearIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true">
      <circle cx="8" cy="8" r="7" fill="#3a3a3a" />
      <path d="M5.6 5.6 10.4 10.4M10.4 5.6 5.6 10.4" stroke="#fff" strokeWidth="1.4" strokeLinecap="round" />
    </svg>
  );
}

function StarIcon() {
  return (
    <svg className="rpgp-star" viewBox="0 0 20 20" aria-hidden="true">
      <path d="M10 1.6 12.5 7l5.9.6-4.4 3.9 1.3 5.8L10 14.6 4.7 17.3 6 11.5 1.6 7.6 7.5 7 10 1.6z" />
    </svg>
  );
}

function ProductCard({ product, answers, onViewDetails }) {
  const options = variantOptions(product);
  const [index, setIndex] = useState(() => defaultVariantIndex(product, answers));
  const shown = options[index] ?? options[0];
  const open = () => onViewDetails?.(product.id, shown?.colorKey);
  return (
    <li>
      <article className="rpgp-card">
        <button
          className="rpgp-card-media"
          type="button"
          aria-label={`View details: ${product.brand} ${product.name}`}
          onClick={open}
        >
          <img src={shown?.image ?? product.image} alt="" loading="lazy" />
        </button>
        <div className="rpgp-card-info">
          <p className="rpgp-price">
            <strong>{formatPrice(product.price)}</strong>
            {product.compareAt && <s>{formatPrice(product.compareAt)}</s>}
            {product.compareAt && <span>Clearance</span>}
          </p>
          {options.length > 0 && (
            <div className="rpgp-swatches" role="group" aria-label="Colors">
              {options.map((option, optionIndex) => (
                <button
                  key={`${option.colorKey}-${optionIndex}`}
                  type="button"
                  className={optionIndex === index ? "rpgp-swatch is-selected" : "rpgp-swatch"}
                  aria-label={option.color}
                  aria-pressed={optionIndex === index}
                  onClick={() => setIndex(optionIndex)}
                >
                  <span style={{ background: SWATCH_HEX[option.colorKey] ?? "#888" }} />
                </button>
              ))}
            </div>
          )}
          <button className="rpgp-card-names" type="button" onClick={open}>
            <span className="rpgp-brand">{product.brand}</span>
            <span className="rpgp-name">{product.name}</span>
          </button>
          {product.rating != null && (
            <p className="rpgp-rating">
              <StarIcon />
              <span>{product.rating.toFixed(1)} ({product.reviews.toLocaleString("en-US")})</span>
            </p>
          )}
        </div>
      </article>
    </li>
  );
}

export default function ResultsPgp({ answers: quizAnswers, onRestart, onViewDetails }) {
  // Removing a chip drops that answer for this results view.
  const [answers, setAnswers] = useState(quizAnswers);
  const [sort, setSort] = useState("featured");
  const [sortOpen, setSortOpen] = useState(false);
  const [pickup, setPickup] = useState(false);
  const [shownCount, setShownCount] = useState(PAGE_SIZE);
  // Filters the shopper added in the real filter sheet, on top of the quiz answers.
  const [extra, setExtra] = useState(emptyFilters);
  const [sheet, setSheet] = useState(null); // { facet, draft } while the sheet is open
  const desktop = useDesktop();

  useEffect(() => {
    setAnswers(quizAnswers);
    setExtra(emptyFilters());
  }, [quizAnswers]);
  useEffect(() => setShownCount(PAGE_SIZE), [answers, extra, sort]);

  useEffect(() => {
    if (!sortOpen) return undefined;
    const close = (event) => {
      if (!event.target.closest?.(".rpgp-sort-wrap")) setSortOpen(false);
    };
    document.addEventListener("pointerdown", close);
    return () => document.removeEventListener("pointerdown", close);
  }, [sortOpen]);

  const browseOnly = answeredNothing(answers) && !BUDGET_CHIPS[answers.budget];
  const matches = useMemo(() => {
    const ranked = getRecommendations(answers);
    if (browseOnly) {
      return [...ranked].sort((a, b) => (b.reviews ?? 0) - (a.reviews ?? 0) || (b.rating ?? 0) - (a.rating ?? 0));
    }
    // Only suits that pass every answered check, as Constructor returns them.
    return ranked.filter((product) => (product.badge?.checks ?? []).every((check) => check.pass));
  }, [answers, browseOnly]);

  // Every suit as the filter sheet sees it, keyed by id.
  const listing = useMemo(() => new Map(getRecommendations({}).map((product) => [product.id, toListingProduct(product)])), []);

  // Narrow the quiz matches by whatever the shopper added in the sheet.
  const filtered = useMemo(() => {
    const keep = new Set(matchingProducts(matches.map((product) => listing.get(product.id)).filter(Boolean), extra, "").map((item) => item.id));
    return matches.filter((product) => keep.has(product.id));
  }, [matches, extra, listing]);

  // The sheet counts against the suits the quiz answers allow before the
  // facets it controls, so unchecking a quiz color shows what it would add.
  const sheetPool = useMemo(() => {
    if (!sheet) return [];
    const open = Object.values(QUIZ_FACETS).reduce((current, clear) => clear(current), answers);
    const ranked = getRecommendations(open);
    const pool = answeredNothing(open) ? ranked : ranked.filter((product) => (product.badge?.checks ?? []).every((check) => check.pass));
    return pool.map((product) => listing.get(product.id)).filter(Boolean);
  }, [sheet, answers, listing]);

  function openSheet(facetId = null) {
    setSortOpen(false);
    setSheet({ facet: facetId, draft: sheetDraft(answers, extra) });
  }

  function applyFromSheet(next) {
    const result = applySheet(answers, next);
    setAnswers(result.answers);
    setExtra(result.extra);
    setSheet(null);
  }

  const products = useMemo(() => sortProducts(filtered, sort), [filtered, sort]);
  const filterChips = appliedTokens(extra).map((token) => ({
    key: `filter-${token.key}`,
    label: token.label,
    removeFilter: () => setExtra((current) => removeAppliedToken(current, token)),
  }));
  const chips = [...answerChips(answers), ...filterChips];
  const copy = pgpCopy(answers, products.length);
  const sortLabel = SORTS.find((item) => item.id === sort)?.label ?? "Featured";
  const visible = products.slice(0, shownCount);

  const sortMenu = sortOpen && (
    <ul className="rpgp-sort-menu" role="listbox" aria-label="Sort by">
      {SORTS.map((item) => (
        <li key={item.id}>
          <button
            type="button"
            role="option"
            aria-selected={item.id === sort}
            onClick={() => { setSort(item.id); setSortOpen(false); }}
          >
            {item.label}
          </button>
        </li>
      ))}
    </ul>
  );

  const pickupToggle = (label) => (
    <label className="rpgp-pickup">
      <span>{label}</span>
      <input type="checkbox" checked={pickup} onChange={(event) => setPickup(event.target.checked)} />
      <span className="rpgp-toggle" aria-hidden="true" />
    </label>
  );

  return (
    <div className="results-layout rpgp">
      <section className="rpgp-intro" aria-labelledby="rpgp-title">
        <div className="rpgp-intro-inner">
          <div className="rpgp-intro-toolbar">
            <div className="rpgp-expert">
              <span className="rpgp-monogram" aria-hidden="true">M|W</span>
              <span className="rpgp-expert-label">Style Expert</span>
            </div>
            <button className="rpgp-restart" type="button" onClick={() => onRestart?.()}>
              <ShuffleIcon />
              <span>Restart quiz</span>
            </button>
          </div>
          <h1 id="rpgp-title" className="rpgp-headline">{copy.headline}</h1>
          <p className="rpgp-lede">{copy.lede}</p>
        </div>
      </section>

      <div className="rpgp-body">
        {/* Desktop filter bar */}
        <div className="rpgp-filterbar rpgp-desktop">
          <div className="rpgp-filter-row">
            <div className="rpgp-filter-buttons">
              <div className="rpgp-sort-wrap">
                <button className="rpgp-filter-btn" type="button" aria-haspopup="listbox" aria-expanded={sortOpen} onClick={() => setSortOpen((open) => !open)}>
                  <span>Sort: {sortLabel}</span>
                  <SortIcon />
                </button>
                {sortMenu}
              </div>
              <button className="rpgp-filter-btn" type="button" aria-haspopup="dialog" onClick={() => openSheet()}>
                <span>Filter</span>
                <FilterIcon />
              </button>
              {FACETS.map((facet) => (
                <button className="rpgp-filter-btn" type="button" key={facet} aria-haspopup="dialog" onClick={() => openSheet(facet.toLowerCase())}>{facet}</button>
              ))}
            </div>
            {pickupToggle("Pick Up At Store")}
          </div>
        </div>

        {/* Mobile filter row + scrolling facets */}
        <div className="rpgp-mobile">
          <div className="rpgp-m-row">
            <div className="rpgp-m-controls">
              <button className="rpgp-m-control" type="button" aria-haspopup="dialog" onClick={() => openSheet()}>
                <span>Filter</span>
                <FilterIcon />
              </button>
              <div className="rpgp-sort-wrap">
                <button className="rpgp-m-control" type="button" aria-haspopup="listbox" aria-expanded={sortOpen} onClick={() => setSortOpen((open) => !open)}>
                  <span>Sort</span>
                  <SortIcon />
                </button>
                {sortMenu}
              </div>
            </div>
            {pickupToggle("Pick Up")}
          </div>
          <div className="rpgp-scroller rpgp-facets">
            {FACETS.map((facet) => (
              <button className="rpgp-filter-btn" type="button" key={facet} aria-haspopup="dialog" onClick={() => openSheet(facet.toLowerCase())}>{facet}</button>
            ))}
          </div>
        </div>

        {chips.length > 0 && (
          <div className="rpgp-scroller rpgp-applied" role="group" aria-label="Applied filters">
            {chips.map((chip) => (
              <button
                key={chip.key}
                className="rpgp-chip"
                type="button"
                aria-label={`Remove ${chip.label}`}
                onClick={() => (chip.removeFilter ? chip.removeFilter() : setAnswers((current) => chip.remove(current)))}
              >
                <span>{chip.label}</span>
                <ClearIcon />
              </button>
            ))}
          </div>
        )}

        <p className="visually-hidden" aria-live="polite">
          {products.length > 0 ? copy.headline : EMPTY_MESSAGE}
        </p>

        {products.length > 0 ? (
          <ul className="rpgp-grid">
            {visible.map((product) => (
              <ProductCard key={product.id} product={product} answers={answers} onViewDetails={onViewDetails} />
            ))}
          </ul>
        ) : (
          // PGP empty state (RFW-609) layout; the CTA restarts the quiz instead of clearing filters.
          <div className="rpgp-empty">
            <p className="rpgp-empty-title">{EMPTY_MESSAGE}</p>
            <button className="rpgp-empty-clear" type="button" onClick={() => onRestart?.()}>
              Restart quiz
            </button>
          </div>
        )}

        {products.length > shownCount && (
          <div className="rpgp-more">
            <p>You've viewed {shownCount} of {products.length} suits</p>
            <button type="button" onClick={() => setShownCount((count) => count + PAGE_SIZE)}>Load More</button>
          </div>
        )}
      </div>
      <SiteFooter />
      {sheet && (
        <FilterSheetEntry
          key={sheet.facet ?? "all"}
          initialFacet={sheet.facet}
          draft={sheet.draft}
          products={sheetPool}
          search=""
          desktop={desktop}
          variant="groupings"
          sizeVariant="guided"
          facets={SHEET_FACETS}
          onChange={(draft) => setSheet((current) => current && { ...current, draft })}
          onApply={applyFromSheet}
          onClear={() => setSheet((current) => current && { ...current, draft: emptyFilters() })}
          onClose={() => setSheet(null)}
        />
      )}
    </div>
  );
}
