import { COLOR_FAMILY, FACETS, PRICE_RANGES } from "./data/catalog.js";

const FIELD = {
  promo: "promos",
  size: "sizes",
  color: "colors",
  fit: "fit",
  type: "type",
  brand: "brand",
  material: "material",
  pattern: "pattern",
  occasion: "occasions",
  jacket: "jacket",
  lining: "lining",
  lapel: "lapel",
};

export function emptyFilters() {
  return { selections: {}, priceMin: null, priceMax: null };
}

export function cloneFilters(filters) {
  return {
    selections: Object.fromEntries(
      Object.entries(filters.selections).map(([key, values]) => [key, [...values]])
    ),
    priceMin: filters.priceMin,
    priceMax: filters.priceMax,
  };
}

export function selectionCount(filters, facetId) {
  const selected = filters.selections[facetId]?.length ?? 0;
  if (facetId === "price" && (filters.priceMin != null || filters.priceMax != null)) {
    return selected + 1;
  }
  return selected;
}

export function totalSelections(filters) {
  const fromFacets = Object.values(filters.selections).reduce((sum, values) => sum + values.length, 0);
  const custom = filters.priceMin != null || filters.priceMax != null ? 1 : 0;
  return fromFacets + custom;
}

function optionLabel(facetId, optionId) {
  if (facetId === "price") {
    return PRICE_RANGES.find((range) => range.id === optionId)?.label ?? optionId;
  }
  const facet = FACETS.find((item) => item.id === facetId);
  return facet?.options?.find((option) => option.id === optionId)?.label ?? optionId;
}

function customPriceLabel(filters) {
  if (filters.priceMin != null && filters.priceMax != null) {
    return `$${filters.priceMin}–$${filters.priceMax}`;
  }
  if (filters.priceMax != null) return `Under $${filters.priceMax}`;
  if (filters.priceMin != null) return `Over $${filters.priceMin}`;
  return null;
}

export function appliedTokens(filters) {
  const tokens = [];
  for (const facet of FACETS) {
    for (const optionId of filters.selections[facet.id] ?? []) {
      tokens.push({
        key: `${facet.id}:${optionId}`,
        facetId: facet.id,
        optionId,
        label: optionLabel(facet.id, optionId),
      });
    }
  }
  const custom = customPriceLabel(filters);
  if (custom) {
    tokens.push({
      key: "price:custom",
      facetId: "price",
      custom: true,
      label: custom,
    });
  }
  return tokens;
}

export function removeAppliedToken(filters, token) {
  const next = cloneFilters(filters);
  if (token.custom) {
    next.priceMin = null;
    next.priceMax = null;
    return next;
  }
  next.selections[token.facetId] = (next.selections[token.facetId] ?? []).filter(
    (id) => id !== token.optionId
  );
  if (next.selections[token.facetId].length === 0) {
    delete next.selections[token.facetId];
  }
  return next;
}

function hasValue(product, facetId, optionId) {
  const value = product[FIELD[facetId]];
  if (facetId === "color" && Array.isArray(value)) {
    return value.some((color) => (COLOR_FAMILY[color] ?? color) === optionId);
  }
  return Array.isArray(value) ? value.includes(optionId) : value === optionId;
}

function inBucket(price, rangeId) {
  const range = PRICE_RANGES.find((item) => item.id === rangeId);
  return price >= range.min && price <= range.max;
}

function matchesCustomRange(price, filters) {
  if (filters.priceMin == null && filters.priceMax == null) return true;
  if (filters.priceMin != null && price < filters.priceMin) return false;
  if (filters.priceMax != null && price > filters.priceMax) return false;
  return true;
}

function matchesPrice(price, filters) {
  const buckets = filters.selections.price ?? [];
  const hasBuckets = buckets.length > 0;
  const hasCustom = filters.priceMin != null || filters.priceMax != null;
  if (!hasBuckets && !hasCustom) return true;
  if (hasBuckets && buckets.some((id) => inBucket(price, id))) return true;
  if (hasCustom && matchesCustomRange(price, filters)) return true;
  return false;
}

function matchesSize(product, selected) {
  return selected.length === 0 || selected.some((id) => product.sizes.includes(id));
}

function matchesFacet(product, filters, facetId) {
  if (facetId === "price") return matchesPrice(product.price, filters);
  const selected = filters.selections[facetId] ?? [];
  if (selected.length === 0) return true;
  if (facetId === "size") return matchesSize(product, selected);
  return selected.some((optionId) => hasValue(product, facetId, optionId));
}

export function matchesSearch(product, search) {
  const query = search.trim().toLowerCase();
  if (!query) return true;
  return (
    product.name.toLowerCase().includes(query) ||
    product.brandName.toLowerCase().includes(query)
  );
}

function matchesFilters(product, filters, skipFacet) {
  const facetIds = Object.keys(FIELD).concat("price");
  return facetIds.every((facetId) => {
    if (facetId === skipFacet) return true;
    return matchesFacet(product, filters, facetId);
  });
}

export function matchingProducts(products, filters, search) {
  return products.filter(
    (product) => matchesSearch(product, search) && matchesFilters(product, filters)
  );
}

export function countOption(products, filters, search, facetId, optionId) {
  return products.filter((product) => {
    if (!matchesSearch(product, search)) return false;
    if (!matchesFilters(product, filters, facetId)) return false;
    if (facetId === "price") {
      return inBucket(product.price, optionId);
    }
    return hasValue(product, facetId, optionId);
  }).length;
}

export function sortProducts(products, sort) {
  const list = [...products];
  if (sort === "price-asc") list.sort((a, b) => a.price - b.price);
  else if (sort === "price-desc") list.sort((a, b) => b.price - a.price);
  else if (sort === "newest") list.sort((a, b) => b.newest - a.newest);
  else if (sort === "rating") {
    list.sort((a, b) => b.rating - a.rating || b.reviews - a.reviews);
  }
  return list;
}

export function parseBound(raw) {
  const trimmed = String(raw).trim();
  if (!trimmed) return null;
  const cleaned = trimmed.replace(/[$,\s]/g, "");
  if (!/^\d+(\.\d+)?$/.test(cleaned)) return undefined;
  const value = Number(cleaned);
  if (!Number.isFinite(value) || value < 0) return undefined;
  return value;
}

export function readPrice(minInput, maxInput) {
  const priceMin = parseBound(minInput);
  const priceMax = parseBound(maxInput);
  const minError = priceMin === undefined ? "Enter a valid price" : "";
  const maxError = priceMax === undefined ? "Enter a valid price" : "";
  const rangeError =
    !minError && !maxError && priceMin != null && priceMax != null && priceMax < priceMin
      ? "Maximum price must be at least minimum price"
      : "";
  return {
    priceMin: priceMin == null ? null : priceMin,
    priceMax: priceMax == null ? null : priceMax,
    minError,
    maxError,
    rangeError,
    valid: !minError && !maxError && !rangeError,
  };
}

export function priceVariant() {
  const value = new URLSearchParams(window.location.search).get("variant");
  return value === "minmax" ? "minmax" : "groupings";
}

export function money(amount) {
  return amount.toLocaleString("en-US", { style: "currency", currency: "USD" });
}
