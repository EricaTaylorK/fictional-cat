import { useCallback, useMemo, useState } from "react";
import { PRODUCTS } from "./data/catalog.js";
import {
  cloneFilters,
  emptyFilters,
  matchingProducts,
  priceVariant,
  removeAppliedToken,
  sortProducts,
} from "./filters.js";
import FilterBar from "./components/FilterBar.jsx";
import FilterSheet from "./components/FilterSheet.jsx";
import ProductGrid from "./components/ProductGrid.jsx";
import SiteFooter from "./components/SiteFooter.jsx";
import SiteHeader from "./components/SiteHeader.jsx";
import { CompactCard, LargeHeroBanner, WideSlimBanner } from "../suit-quiz/src/components/entries/SuitFinderEntries.jsx";
import useDesktop from "./hooks/useDesktop.js";

function money(amount) {
  return `$${Number(amount).toFixed(2)}`;
}

function suitIn(color) {
  return PRODUCTS
    .filter((product) => product.colors?.includes(color))
    .sort((a, b) => a.price - b.price)[0];
}

export default function SalePage({
  view = "sale",
  onNavigate,
  onTakeQuiz,
  onBackToQuiz,
  initialFilters,
  quizMatchIds,
  title = "Men's Clothing Sale",
  crumb = "Sale",
}) {
  const desktop = useDesktop();
  const variant = priceVariant();
  const [search, setSearch] = useState("");
  const [sort, setSort] = useState("featured");
  const [applied, setApplied] = useState(initialFilters ?? emptyFilters);
  const [draft, setDraft] = useState(emptyFilters);
  const [sheetOpen, setSheetOpen] = useState(false);
  const [openFacet, setOpenFacet] = useState(null);

  const visible = useMemo(() => {
    const matched = sortProducts(matchingProducts(PRODUCTS, applied, search), sort);
    if (!quizMatchIds?.length) return matched;
    const pinned = quizMatchIds
      .map((id) => PRODUCTS.find((product) => product.id === id))
      .filter(Boolean);
    const rest = matched.filter((product) => !quizMatchIds.includes(product.id));
    return [...pinned, ...rest];
  }, [applied, quizMatchIds, search, sort]);

  function openSheet(facetId) {
    setDraft(cloneFilters(applied));
    setOpenFacet(facetId);
    setSheetOpen(true);
  }

  const closeSheet = useCallback(() => {
    setSheetOpen(false);
  }, []);

  function applySheet(next) {
    setApplied(cloneFilters(next));
    setSheetOpen(false);
  }

  function clearDraft() {
    setDraft(emptyFilters());
    if (desktop) setApplied(emptyFilters());
  }

  function clearApplied() {
    setApplied(emptyFilters());
    setSearch("");
  }

  return (
    <div className="page">
      <SiteHeader
        search={search}
        onSearch={setSearch}
        onNavigate={onNavigate}
        onFindSuit={onTakeQuiz}
        current={view === "home" ? undefined : view === "look" ? "Rental" : crumb === "Sale" ? "Sale" : "Suits"}
      />
      {view === "home" ? (
        <HomeScreen onTakeQuiz={onTakeQuiz} onNavigate={onNavigate} />
      ) : view === "look" ? (
        <RentalShop onTakeQuiz={onTakeQuiz} />
      ) : (
      <main id="sale">
        <div className="listing-head">
          <nav className="crumbs" aria-label="Breadcrumb">
            <ol>
              <li>Home</li>
              <li>Men&apos;s Clothing</li>
              <li className="here">{crumb}</li>
            </ol>
          </nav>
          <h1>
            {title}
            <span className="count" data-testid="result-count">
              ({visible.length})
            </span>
          </h1>
        </div>
        {onBackToQuiz && (
          <div className="quiz-matches-bar">
            <p>Showing suits that match your quiz. Your matches are marked.</p>
            <button type="button" onClick={onBackToQuiz}>Back to your results</button>
          </div>
        )}
        <FilterBar
          applied={applied}
          sheetOpen={sheetOpen}
          openFacet={openFacet}
          onOpen={openSheet}
          onRemove={(token) => setApplied((current) => removeAppliedToken(current, token))}
          onClear={() => setApplied(emptyFilters())}
          onFindSuit={crumb === "Suits" || onBackToQuiz ? () => onTakeQuiz?.("pgp-filter-chip") : undefined}
          sort={sort}
          onSort={setSort}
        />
        <ProductGrid
          products={visible}
          quizMatchIds={quizMatchIds}
          onClear={clearApplied}
          entry={crumb === "Suits" ? <CompactCard entrypoint="pgp-suits" onActivate={onTakeQuiz} /> : null}
        />
      </main>
      )}
      <SiteFooter />
      {sheetOpen && (
        <FilterSheet
          key={openFacet ?? "all"}
          initialFacet={openFacet}
          draft={draft}
          products={PRODUCTS}
          search={search}
          desktop={desktop}
          variant={variant}
          onChange={setDraft}
          onApply={applySheet}
          onClear={clearDraft}
          onClose={closeSheet}
        />
      )}
    </div>
  );
}

const MW_IMG = "https://image.menswearhouse.com/is/image";

// Homepage modeled on menswearhouse.com: category hotspots, hero, promo rails,
// clearance band, product carousel, everyday deals, and the SEO block.
const HOTSPOTS = [
  ["Clearance", "marketing/26-5896199MWHPCATHOTSPOTclearance70off2x.jpg"],
  ["Shop Now", "marketing/hotspot_CM_deals2x.jpg"],
  ["Suits", "marketing/20261102-5911013-hotspot-base-suits-2x.jpg"],
  ["Sport Coats", "marketing/20261102-5911013-hotspot-base-sport-coats-2x.jpg"],
  ["Sweaters", "marketing/20261102-5911013-hotspot-base-sweaters-2x.jpg"],
  ["Dress Shirts", "marketing/20261102-5911013-hotspot-base-dress-shirts-2x.jpg"],
  ["Jackets", "marketing/20261102-5911013-hotspot-base-jackets-2x.jpg"],
  ["Casual Shirts", "marketing/20261102-5911013-hotspot-base-casual-shirts-2x.jpg"],
  ["Pants", "marketing/20261102-5911013-hotspot-base-pants-2x.jpg"],
  ["Shoes", "marketing/20261102-5911013-hotspot-base-shoes-2x.jpg"],
  ["Top Gifts", "marketing/20261102-5911013-hotspot-base-top-gifts-2x.jpg"],
];

const RAIL_ONE = [
  ["Outerwear", "marketing/26-5974052MWCM11301202_CMRail_outerwear2x.jpg", "Reg. $100.00-$595.00"],
  ["Suits", "marketing/26-5974052MWCM11301202_CMRail_60offsuits2x.jpg", "Reg. $199.99-$689.99"],
  ["Dress Shirts", "marketing/26-5974052MWCM11301202_CMRail_dressshirts2x.jpg", "Reg. $39.99-$84.99"],
  ["Sweaters", "marketing/26-5974052MWCM11301202_CMRail_sweaters2x.jpg", "Reg. $39.99-$125.00"],
  ["Shoes", "marketing/26-5974052MWCM11301202_CMRail_shoes2x.jpg", "Reg. $19.99-$399.99"],
];

const RAIL_TWO = [
  ["Sport Coats", "marketing/26-5974052MWCM11301202_CMRail_sportscoats2x.jpg", "Reg. $129.99-$329.99"],
  ["Pants", "marketing/26-5974052MWCM11301202_CMRail_pants2x.jpg", "Reg. $49.99-$129.50"],
  ["Casualwear", "marketing/26-5974052MWCM11301202_CMRail_casualwear2x.jpg", "Reg. $19.99-$139.50"],
  ["Accessories", "marketing/26-5974052MWCM11301202_CMRail_accessories2x.jpg", "Reg. $24.99-$79.99"],
];

const CLEARANCE_RAIL = [
  ["Clearance Suits", "marketing/26-5969785MWBF11251129_Hero_ClearanceSuits2x.jpg", "Starting at $49.99"],
  ["Dress Shirts", "marketing/26-5969785MWBF11251129_Hero_Clearancedressshirts2x.jpg", "Starting at $14.99"],
  ["Casual Wear", "marketing/26-5969785MWBF11251129_Hero_Clearancecasualwear2x.jpg", "Starting at $14.99"],
  ["Clearance Sport Coats", "marketing/26-5969785MWBF11251129_Hero_Clearancesportscoats2x.jpg", "Starting at $39.99"],
];

const CLEARANCE_DEALS = [
  {
    badge: "Going fast",
    price: 14.99,
    was: 69.99,
    brand: "Joseph Abboud",
    name: "Slim Fit Comfort Stretch Jeans",
    image: "TMW/TMW_234W_53_JOSEPH_ABBOUD_JEANS_DARK_WASH_MAIN",
    swatches: ["#26324a", "#4f6d8f", "#1d2230", "#111", "#f4f4f4"],
    rating: "4.7",
    reviews: 1429,
  },
  {
    badge: "Best seller",
    price: 49.99,
    was: 89.99,
    brand: "Awearness Kenneth Cole",
    name: "Modern Fit Essential Dress Pants",
    image: "TMW/TMW_22NA_02_AWEARNESS_KENNETH_COLE_DRESS_PANTS_BLACK_SOLID_MAIN",
    swatches: ["#111", "#1f2a44", "#3d3d3d", "#6b5a4b", "#8b8f94"],
    more: 1,
    rating: "4.6",
    reviews: 1465,
  },
  {
    price: 24.99,
    was: 69.99,
    brand: "Joseph Abboud",
    name: "Slim Fit Comfort Stretch 5-Pocket Pants",
    image: "TMW/TMW_20BK_27_JOSEPH_ABBOUD_CASUAL_PANTS_NAVY_MAIN",
    swatches: ["#1f2a44", "#3d3d3d", "#111", "#c3a27a"],
    rating: "4.7",
    reviews: 614,
  },
  {
    price: 19.99,
    was: 79.99,
    brand: "Awearness Kenneth Cole",
    name: "CHILLFLEX Slim Fit Performance Tech Chinos",
    image: "TMW/TMW_22WC_18_AWEARNESS_KENNETH_COLE_CASUAL_PANTS_PEYOTE_MAIN",
    swatches: ["#d9c9a8", "#3d3d3d", "#111", "#1f2a44", "#c3a27a"],
    rating: "4.5",
    reviews: 504,
  },
];

const EVERYDAY_DEALS = [
  ["Suits & Tuxedos", "$149.99"],
  ["Sport Coats", "$99.99"],
  ["Dress Shirts", "$19.99"],
  ["Shoes", "$59.99"],
];

function PromoRail({ items, dark = false, columns, onShop }) {
  return (
    <section className={`hp-rail${dark ? " hp-rail--dark" : ""}`} style={{ "--hp-cols": columns }}>
      <div className="hp-rail-grid">
        {items.map(([label, src, caption]) => (
          <button key={label} type="button" className="hp-tile" onClick={onShop}>
            <img src={`${MW_IMG}/${src}`} alt={label} loading="lazy" />
            <span>{caption}</span>
          </button>
        ))}
      </div>
      <button type="button" className="hp-terms">See terms.</button>
    </section>
  );
}

function HomeScreen({ onTakeQuiz, onNavigate }) {
  const shop = () => onNavigate?.("sale");

  return (
    <main id="home" className="hp">
      <nav className="hp-hotspots" aria-label="Shop by category">
        {HOTSPOTS.map(([label, src]) => (
          <button key={label} type="button" className="hp-hotspot" onClick={shop}>
            <img src={`${MW_IMG}/${src}`} alt="" />
            <span>{label}</span>
          </button>
        ))}
      </nav>

      <section className="hp-hero">
        <button type="button" className="hp-hero-link" onClick={shop} aria-label="Cyber Monday up to 50% off. Go to featured page">
          <img
            src={`${MW_IMG}/marketing/26-5974052MWCM11301202_CMHero_2x.jpg`}
            alt="Cyber Monday Up To 50% Off"
            style={{ aspectRatio: "1425 / 279" }}
          />
        </button>
        <button type="button" className="hp-terms hp-terms--light">See terms.</button>
      </section>

      <div className="hp-finder">
        <WideSlimBanner entrypoint="home-hero" onActivate={onTakeQuiz} />
      </div>

      <PromoRail items={RAIL_ONE} dark columns={5} onShop={shop} />
      <PromoRail items={RAIL_TWO} dark columns={4} onShop={shop} />

      <section className="hp-hero">
        <button type="button" className="hp-hero-link" onClick={shop} aria-label="Clearance up to 70% off. Go to featured page">
          <img
            src={`${MW_IMG}/marketing/26-5974052MWCM11301202_CMHero_ClearanceV2_2x.jpg`}
            alt="Cyber Monday. Clearance Up To 70% Off Original Prices"
            style={{ aspectRatio: "1425 / 176" }}
            loading="lazy"
          />
        </button>
      </section>

      <PromoRail items={CLEARANCE_RAIL} columns={4} onShop={shop} />

      <section className="hp-deals" aria-labelledby="hp-deals-title">
        <h2 id="hp-deals-title">Great Clearance Deals</h2>
        <div className="hp-deals-track">
          {CLEARANCE_DEALS.map((item) => (
            <button key={item.name} type="button" className="hp-product" onClick={shop}>
              <span className="hp-product-photo">
                <img src={`${MW_IMG}/${item.image}?imPolicy=pgp-sm`} alt={`${item.brand} ${item.name}`} loading="lazy" />
                {item.badge && (
                  <span className={`hp-product-badge${item.badge === "Best seller" ? " is-green" : ""}`}>{item.badge}</span>
                )}
              </span>
              <span className="hp-product-price">
                <strong>{money(item.price)}</strong>
                <s>{money(item.was)}</s>
                Clearance
              </span>
              <span className="hp-product-brand">{item.brand}</span>
              <span className="hp-product-name">{item.name}</span>
              <span className="hp-product-swatches" aria-hidden="true">
                {item.swatches.map((color, index) => (
                  <i key={color + index} style={{ background: color }} className={index === 0 ? "is-on" : undefined} />
                ))}
                {item.more && <em>+{item.more}</em>}
              </span>
              <span className="hp-product-rating">
                <span aria-hidden="true">★</span> {item.rating} ({item.reviews})
              </span>
            </button>
          ))}
        </div>
      </section>

      <section className="hp-everyday" aria-labelledby="hp-everyday-title">
        <div className="hp-everyday-inner">
          <div className="hp-everyday-title">
            <h2 id="hp-everyday-title">
              Everyday <b>Deals</b>
            </h2>
            <p>Online Only</p>
          </div>
          <div className="hp-everyday-boxes">
            {EVERYDAY_DEALS.map(([label, price]) => (
              <button key={label} type="button" onClick={shop}>
                <span>{label}</span>
                <strong>{price}</strong>
              </button>
            ))}
          </div>
        </div>
      </section>

      <section className="hp-seo">
        <h2>Men’s Wearhouse</h2>
        <p className="hp-seo-sub">Your Destination for Men's Style, Suits &amp; Wardrobe Essentials</p>
        <p>
          Welcome to Men's Wearhouse—the go-to destination for expertly tailored men’s suits, premium dresswear, and
          versatile casual clothing. Whether you're shopping for deals on prom suits and tuxedos, a wedding, a job
          interview, or everyday style upgrades, our collection includes everything from classic tuxedos and modern suits
          to polished white dress shirts, black dress shoes, and everyday essentials. We make it easy to look sharp with
          quality craftsmanship and size options for every build.
        </p>
      </section>
    </main>
  );
}

function RentalShop({ onTakeQuiz }) {
  const lineup = ["black", "navy", "gray", "blue"].map(suitIn).filter(Boolean);

  return (
    <main className="rental-shop" id="rental-shop">
      <section className="rental-hero" aria-labelledby="rental-hero-title">
        <div className="rental-hero-copy">
          <p className="sale-kicker">Suit &amp; tux rentals</p>
          <h1 id="rental-hero-title">RSVP? We heard VIP.</h1>
          <p>Whether it&apos;s a wedding, work, or black-tie event, our rentals put you center stage.</p>
        </div>
        <div className="rental-hero-photo">
          <img src={suitIn("black")?.imageUrl || "/suits/suit-black.jpg"} alt="" />
        </div>
      </section>

      <div className="sf-hero-slot">
        <LargeHeroBanner entrypoint="lp-wedding" priority onActivate={onTakeQuiz} />
      </div>

      <section className="rental-match" aria-labelledby="rental-match-title">
        <div className="rental-match-copy">
          <h2 id="rental-match-title">Your wedding, our rentals—it&apos;s a match.</h2>
          <p>Welcome to the easiest part of your wedding plan. We&apos;ll outfit the whole party.</p>
        </div>
        <img src={suitIn("navy")?.imageUrl || "/suits/suit-navy.jpg"} alt="" />
      </section>

      <section className="home-rail rental-lineup" aria-labelledby="rental-lineup-title">
        <h2 id="rental-lineup-title">Our most-loved lineup</h2>
        <p className="rental-lineup-lede">Unforgettable entrances start here.</p>
        <div className="home-rail-track">
          {lineup.map((product) => (
            <article key={product.id} className="home-card">
              <img src={product.imageUrl} alt="" />
              <p className="home-card-brand">{product.brandName}</p>
              <p className="home-card-name">{product.name}</p>
              <p className="home-card-price">{money(product.price)}</p>
            </article>
          ))}
        </div>
      </section>
    </main>
  );
}
