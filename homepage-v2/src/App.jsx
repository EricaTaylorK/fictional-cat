import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import lottie from "lottie-web/build/player/lottie_light";

// Static assets exported from Figma ("MW Homepage — Refined (Holiday)", frame 5:51).
// They live in public/v2 and are listed in scripts/figma-assets.txt.
const A = (path) => `/v2/${path}`;

function stop(event) {
  event.preventDefault();
}

/* ---------- Global navigation ---------- */

const navLinks = [
  "Suits",
  "Sport Coats & Blazers",
  "Dress Shirts",
  "Pants",
  "Shoes",
  "Outerwear",
  "Accessories",
  "Casual",
  "Brands",
  "Wedding",
  "Featured",
  "Rental",
];

function GlobalNav() {
  const [menuOpen, setMenuOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);

  return (
    <header className="nav">
      {/* Mobile + tablet bar, below 1024 (Replatform "Global Navigation / Mobile") */}
      <div className="nav-mobile">
        <div className="nav-mobile-start">
          <button
            type="button"
            className="nav-icon-btn"
            aria-label={menuOpen ? "Close menu" : "Open menu"}
            aria-expanded={menuOpen}
            aria-controls="nav-drawer"
            onClick={() => {
              setMenuOpen((open) => !open);
              setSearchOpen(false);
            }}
          >
            <img src={A("nav/menu.svg")} alt="" width="32" height="32" />
          </button>
          <a className="nav-mobile-logo" href="#" onClick={stop} aria-label="Men's Wearhouse home">
            <img src={A("nav/logo-mobile.svg")} alt="" width="168" height="9" />
          </a>
        </div>
        <div className="nav-mobile-end">
          <button
            type="button"
            className="nav-icon-btn"
            aria-label="Search"
            aria-expanded={searchOpen}
            aria-controls="nav-mobile-search"
            onClick={() => {
              setSearchOpen((open) => !open);
              setMenuOpen(false);
            }}
          >
            <img src={A("nav/search-mobile.svg")} alt="" width="32" height="32" />
          </button>
          <a className="nav-icon-btn" href="#" onClick={stop} aria-label="Bag">
            <img src={A("nav/bag-mobile.svg")} alt="" width="32" height="32" />
          </a>
        </div>
      </div>
      {searchOpen ? (
        <form id="nav-mobile-search" className="nav-mobile-search" role="search" onSubmit={stop}>
          <input type="search" placeholder="What are you looking for?" aria-label="Search" autoFocus />
        </form>
      ) : null}
      {menuOpen ? (
        <nav id="nav-drawer" className="nav-drawer" aria-label="Main">
          {navLinks.map((label) => (
            <a key={label} href="#" onClick={stop}>
              {label}
            </a>
          ))}
          <a className="nav-sale" href="#" onClick={stop}>
            Sale
          </a>
        </nav>
      ) : null}

      {/* Desktop bar, 1024 and up */}
      <div className="nav-utility">
        <a className="nav-logo" href="#" onClick={stop} aria-label="Men's Wearhouse home">
          <img src={A("nav/logo.svg")} alt="" width="256" height="14" />
        </a>
        <form className="nav-search" role="search" onSubmit={stop}>
          <input type="search" placeholder="What are you looking for?" aria-label="Search" />
          <button type="submit" aria-label="Search">
            <img src={A("nav/search.svg")} alt="" width="24" height="24" />
          </button>
        </form>
        <div className="nav-utility-items">
          <a className="nav-store" href="#" onClick={stop}>
            <img src={A("nav/pin.svg")} alt="" width="24" height="24" />
            Find a Store
          </a>
          <button type="button" className="nav-account">
            <span className="nav-account-label">
              <img src={A("nav/profile.svg")} alt="" width="24" height="24" />
              Sign in
            </span>
            <img src={A("nav/chevron-down.svg")} alt="" width="24" height="24" />
          </button>
          <a className="nav-bag" href="#" onClick={stop} aria-label="Bag">
            <img src={A("nav/bag.svg")} alt="" width="24" height="24" />
          </a>
        </div>
      </div>
      <nav className="nav-links" aria-label="Main">
        {navLinks.map((label) => (
          <a key={label} href="#" onClick={stop}>
            {label}
          </a>
        ))}
        <a className="nav-sale" href="#" onClick={stop}>
          <img src={A("nav/sale.svg")} alt="" width="24" height="24" />
          Sale
        </a>
      </nav>
    </header>
  );
}

/* ---------- Shared bits ---------- */

// Buttons: 16px corners (--radius-btn), 1px, black and white. Copy uses the same .t-cta token as text links.
// tone: "solid" (white fill, black text: on dark surfaces) | "outline" (white hairline: on photos)
function TextureButton({ children, tone = "solid", href = "#" }) {
  return (
    <a className={`btn btn--${tone} t-cta`} href={href} onClick={stop}>
      {children}
    </a>
  );
}

function ShopTheLook({ look, onOpen, expanded = false }) {
  return (
    <button
      type="button"
      className="btn btn--outline t-cta"
      aria-haspopup="dialog"
      aria-expanded={expanded}
      aria-label={`Shop the look: ${look.title}`}
      onClick={(event) => onOpen(look.id, event.currentTarget)}
    >
      Shop the Look
      <span className="btn-plus" aria-hidden="true">+</span>
    </button>
  );
}

/* ---------- Shop the look ---------- */

// Pieces visible on the model in each photo.
// Both looks use real menswearhouse.com products (prices as of Nov 2026).
// image: a path under /v2/ for local files, or a full URL.
const MW_IMG = (id) => `https://image.menswearhouse.com/is/image/TMW/${id}?wid=544&fmt=jpg&qlt=85`;
const looks = {
  clubcar: {
    id: "clubcar",
    title: "The Club Car",
    photo: "realworld/club-car.jpg",
    items: [
      {
        sku: "TMW_72N0",
        brand: "Tommy Hilfiger",
        name: "Freeman Car Coat",
        price: "$395.00",
        // Recolored locally from the Burgundy photo to match the navy coat in the look
        // (the Freeman only comes in burgundy). Swap back to MW_IMG(...) for the real color.
        image: "realworld/car-coat-navy.jpg",
        photo: true,
        href: "https://www.menswearhouse.com/p/freeman-car-coat-tmw-72n0?color=burgundy",
      },
      {
        sku: "TMW_6UXH",
        brand: "Weatherproof Vintage",
        name: "Cotton & Cashmere Roll Neck Crew Sweater",
        price: "$90.00",
        image: MW_IMG("TMW_6UXH_19_WEATHERPROOF_VINTAGE_SWEATERS_CAMEL_MAIN"),
        href: "https://www.menswearhouse.com/p/cotton-cashmere-roll-neck-crew-sweater-tmw-6uxh?color=camel",
      },
      {
        sku: "TMW_202B",
        brand: "Joseph Abboud",
        name: "Modern Fit Comfort Stretch Chinos",
        price: "$69.99",
        rating: 4.6,
        reviews: 1135,
        image: MW_IMG("TMW_202B_23_JOSEPH_ABBOUD_CASUAL_PANTS_TAN_MAIN"),
        href: "https://www.menswearhouse.com/p/joseph-abboud-modern-fit-comfort-stretch-chinos-tmw-202b?color=tan",
      },
    ],
  },
  cabin: {
    id: "cabin",
    title: "The Cabin Getaway",
    photo: "realworld/cabin-getaway.jpg",
    items: [
      {
        sku: "TMW_6MEX",
        brand: "Weatherproof Vintage",
        name: "Berber-Lined Corduroy Trucker",
        price: "$125.00",
        // Recolored locally from the Spanish Brown photo to match the navy jacket in the look
        // (the trucker only comes in brown). Swap back to MW_IMG(...) for the real color.
        image: "realworld/trucker-navy.jpg",
        photo: true,
        href: "https://www.menswearhouse.com/p/berber-lined-corduroy-trucker-tmw-6mex?color=spanish-brown",
      },
      {
        sku: "TMW_6GKM",
        brand: "Weatherproof Vintage",
        name: "Regular Fit Brushed Flannel Button Up Shirt",
        price: "$65.00",
        image: MW_IMG("TMW_6GKM_03_WEATHERPROOF_VINTAGE_LONG_SLEEVE_BUTTON_UP_SHIRTS_BROWN_WILLOW_MAIN"),
        href: "https://www.menswearhouse.com/p/regular-fit-brushed-flannel-button-up-shirt-tmw-6gkm?color=brown-willow",
      },
      {
        sku: "TMW_234W",
        brand: "Joseph Abboud",
        name: "Slim Fit Comfort Stretch Jeans",
        price: "$14.99",
        was: "$69.99",
        rating: 4.7,
        reviews: 1425,
        image: MW_IMG("TMW_234W_51_JOSEPH_ABBOUD_JEANS_MEDIUM_WASH_MAIN"),
        href: "https://www.menswearhouse.com/p/joseph-abboud-slim-fit-cleankore-comfort-stretch-jeans-tmw-234w?color=medium-wash",
      },
    ],
  },
};

const STAR_PATH = "M8 1.5 9.85 5.95l4.81.39-3.66 3.13 1.12 4.69L8 11.65l-4.12 2.51 1.12-4.69-3.66-3.13 4.81-.39L8 1.5Z";

function Stars({ rating, reviews }) {
  return (
    <span className="pcard-rating">
      <span className="pcard-stars" role="img" aria-label={`Rated ${rating} out of 5`}>
        {[0, 1, 2, 3, 4].map((i) => {
          const fill = Math.max(0, Math.min(1, rating - i));
          const id = `star-${String(rating).replace(".", "-")}-${i}`;
          return (
            <svg key={i} viewBox="0 0 16 16" width="16" height="16" aria-hidden="true">
              {fill > 0 && fill < 1 ? (
                <defs>
                  <linearGradient id={id}>
                    <stop offset={fill} stopColor="var(--ui-muted)" />
                    <stop offset={fill} stopColor="var(--ui-border)" />
                  </linearGradient>
                </defs>
              ) : null}
              <path d={STAR_PATH} fill={fill >= 1 ? "var(--ui-muted)" : fill > 0 ? `url(#${id})` : "var(--ui-border)"} />
            </svg>
          );
        })}
      </span>
      <span className="pcard-reviews">({reviews})<span className="visually-hidden"> reviews</span></span>
    </span>
  );
}

// Product card: image on a warm tile, brand, name, price, optional rating.
function ProductCard({ item }) {
  const isRemote = /^https?:/.test(item.image);
  const isPhoto = item.photo || isRemote; // on-model photo: fill the tile; local cutouts sit inside it
  return (
    <a className="pcard" href={item.href || "#"} onClick={item.href ? undefined : stop}>
      <span className={`pcard-media${isPhoto ? " pcard-media--photo" : ""}`}>
        <img src={isRemote ? item.image : A(item.image)} alt="" loading="lazy" />
      </span>
      <span className="pcard-copy">
        {item.brand ? <span className="pcard-brand">{item.brand}</span> : null}
        <span className="pcard-name">{item.name}</span>
        <span className="pcard-price">
          {item.was ? <span className="visually-hidden">Sale price </span> : null}
          {item.price}
          {item.was ? (
            <>
              <span className="visually-hidden">, was </span>
              <s className="pcard-was">{item.was}</s>
            </>
          ) : null}
        </span>
        {item.rating ? <Stars rating={item.rating} reviews={item.reviews} /> : null}
      </span>
    </a>
  );
}

function LookDrawer({ look, onClose, returnFocusTo }) {
  const panelRef = useRef(null);
  const closeRef = useRef(null);
  const [closing, setClosing] = useState(false);
  const reduced = usePrefersReducedMotion();

  const close = () => {
    if (reduced) onClose();
    else setClosing(true);
  };

  // Finish closing even if the exit animation never reports back (e.g. background tab)
  useEffect(() => {
    if (!closing) return undefined;
    const timer = setTimeout(onClose, 320);
    return () => clearTimeout(timer);
  }, [closing, onClose]);

  useEffect(() => {
    closeRef.current?.focus();
    const { overflow } = document.body.style;
    document.body.style.overflow = "hidden";
    const onKey = (event) => {
      if (event.key === "Escape") close();
      if (event.key === "Tab") {
        // keep focus inside the dialog
        const focusable = panelRef.current.querySelectorAll("a[href], button:not([disabled])");
        const first = focusable[0];
        const last = focusable[focusable.length - 1];
        if (event.shiftKey && document.activeElement === first) {
          event.preventDefault();
          last.focus();
        } else if (!event.shiftKey && document.activeElement === last) {
          event.preventDefault();
          first.focus();
        }
      }
    };
    document.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = overflow;
      document.removeEventListener("keydown", onKey);
      returnFocusTo?.focus();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return createPortal(
    <div className={`look-layer${closing ? " is-closing" : ""}`} onAnimationEnd={(e) => closing && e.target === panelRef.current && onClose()}>
      <div className="look-scrim" onClick={close} aria-hidden="true" />
      <div
        ref={panelRef}
        className="look-panel"
        role="dialog"
        aria-modal="true"
        aria-labelledby="look-title"
      >
        <div className="look-head">
          <div>
            <p className="t-eyebrow look-kicker">Shop the Look</p>
            <h2 id="look-title" className="t-h4">{look.title}</h2>
          </div>
          <button ref={closeRef} type="button" className="look-close" onClick={close} aria-label="Close">
            <svg viewBox="0 0 24 24" width="24" height="24" aria-hidden="true">
              <path d="M6 6 18 18M18 6 6 18" fill="none" stroke="currentColor" strokeWidth="1.5" />
            </svg>
          </button>
        </div>
        <div className="look-hero">
          <img src={A(look.photo)} alt={`${look.title} look`} />
        </div>
        <p className="t-small look-count">
          {look.items.length} pieces in this look
        </p>
        <ul className="look-items">
          {look.items.map((item) => (
            <li key={item.sku}>
              <ProductCard item={item} />
            </li>
          ))}
        </ul>
      </div>
    </div>,
    document.body
  );
}

/* ---------- Hero ---------- */

function usePrefersReducedMotion() {
  const [reduced, setReduced] = useState(
    () => typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches
  );
  useEffect(() => {
    const query = window.matchMedia("(prefers-reduced-motion: reduce)");
    const update = () => setReduced(query.matches);
    query.addEventListener("change", update);
    return () => query.removeEventListener("change", update);
  }, []);
  return reduced;
}

// Hero video: muted + playsInline so browsers allow autoplay. The still (Figma's
// video poster) shows until it plays, if playback fails, and under reduced motion.
function HeroVideo() {
  const videoRef = useRef(null);
  const reduced = usePrefersReducedMotion();
  const [failed, setFailed] = useState(false);
  const [playing, setPlaying] = useState(false);
  const userPaused = useRef(false);

  useEffect(() => {
    const video = videoRef.current;
    if (!video || failed) return;
    if (reduced) {
      video.pause();
      return;
    }
    const start = () => {
      const attempt = video.play();
      if (attempt) attempt.catch(() => setPlaying(false)); // autoplay blocked: poster stays
    };
    start();
    // browsers pause background-tab video; pick back up when the page is visible again
    const onVisible = () => document.visibilityState === "visible" && !userPaused.current && start();
    document.addEventListener("visibilitychange", onVisible);
    return () => document.removeEventListener("visibilitychange", onVisible);
  }, [reduced, failed]);

  function toggle() {
    const video = videoRef.current;
    if (!video) return;
    if (video.paused) {
      userPaused.current = false;
      video.play().catch(() => {});
    } else {
      userPaused.current = true;
      video.pause();
    }
  }

  return (
    <>
      <img className="hero-photo" src={A("hero/hero.png")} alt="" />
      {failed ? null : (
        <video
          ref={videoRef}
          className={`hero-photo hero-video${playing ? " is-playing" : ""}`}
          src={A("hero/holiday-party.mp4")}
          poster={A("hero/hero.png")}
          muted
          loop
          playsInline
          autoPlay={!reduced}
          preload="auto"
          aria-hidden="true"
          tabIndex={-1}
          onPlay={() => setPlaying(true)}
          onPause={() => setPlaying(false)}
          onError={() => setFailed(true)}
        />
      )}
      {failed ? null : (
        <button
          type="button"
          className="hero-pause"
          onClick={toggle}
          aria-label={playing ? "Pause background video" : "Play background video"}
        >
          {playing ? (
            <svg viewBox="0 0 16 16" width="16" height="16" aria-hidden="true">
              <path d="M4 3h3v10H4zM9 3h3v10H9z" fill="currentColor" />
            </svg>
          ) : (
            <svg viewBox="0 0 16 16" width="16" height="16" aria-hidden="true">
              <path d="M5 3l8 5-8 5z" fill="currentColor" />
            </svg>
          )}
        </button>
      )}
    </>
  );
}

function Hero() {
  return (
    <section className="hero">
      <HeroVideo />
      <div className="hero-grain" aria-hidden="true" />
      <div className="hero-scrim" aria-hidden="true" />
      <div className="hero-lockup">
        <p className="hero-eyebrow t-eyebrow">Holiday Party, Handled</p>
        <h1 className="hero-title t-display">Show Up Ready for Every Holiday Party.</h1>
        <TextureButton>Shop Holiday Outfits</TextureButton>
      </div>
    </section>
  );
}

/* ---------- Category tags ---------- */

// swing: "right" = rotate 3deg, "still" = none, "left" = rotate -3deg (Figma variants).
// Icons: the first six are from the homepage Figma; Vests, Hats, Scarves & Gloves and
// Wedding come from the Clothes Icon Pack (Figma Community), recolored to the tag umber.
// Tags avoid categories already pictured in Just In (Dress Shirts, Pants, Ties...),
// and the pack has no footwear, so there is no Shoes tag.
const tags = [
  { label: "Gifts", icon: "gifts", swing: "right" },
  { label: "Accessories", icon: "accessories", swing: "still" },
  { label: "Casual Shirts", icon: "casual-shirts", swing: "left" },
  { label: "Suits", icon: "suits", swing: "right" },
  { label: "Jeans & Chinos", icon: "jeans-chinos", swing: "still" },
  { label: "Outerwear", icon: "outerwear", swing: "left" },
  { label: "Vests", icon: "vests", swing: "right" },
  { label: "Hats", icon: "hats", swing: "still" },
  { label: "Scarves & Gloves", icon: "scarves-gloves", swing: "left" },
  { label: "Wedding", icon: "wedding", swing: "right" },
];

// Shared rail behaviour: arrow buttons, edge state, mouse drag, and a callback
// when scrolling comes to rest (used for the tag wiggle).
function useRail({ onSettle } = {}) {
  const railRef = useRef(null);
  const [edges, setEdges] = useState({ start: true, end: false });
  const reduced = usePrefersReducedMotion();
  const drag = useRef(null);
  const moved = useRef(false);

  const measure = () => {
    const el = railRef.current;
    if (!el) return;
    const max = el.scrollWidth - el.clientWidth;
    setEdges({ start: el.scrollLeft <= 2, end: el.scrollLeft >= max - 2 });
  };

  // Desktop: the rack stays inside the grid. Space the tags so a whole number fits
  // the content column (no tag sliced at the gutter); the arrows reveal the rest.
  const fitGap = () => {
    const el = railRef.current;
    const slot = el?.firstElementChild;
    if (!slot) return;
    if (!window.matchMedia("(min-width: 1024px)").matches) {
      el.style.columnGap = "";
      return;
    }
    const minGap = 32;
    const w = slot.getBoundingClientRect().width;
    const n = Math.max(2, Math.floor((el.clientWidth + minGap) / (w + minGap)));
    el.style.columnGap = n >= el.children.length ? `${minGap}px` : `${(el.clientWidth - n * w) / (n - 1)}px`;
  };

  useEffect(() => {
    const el = railRef.current;
    if (!el) return undefined;
    fitGap();
    measure();
    const onResize = () => {
      fitGap();
      measure();
    };
    let timer;
    const settle = () => onSettle && onSettle();
    const onScroll = () => {
      measure();
      // Safari has no scrollend yet: settle after scrolling pauses
      if (!("onscrollend" in window)) {
        clearTimeout(timer);
        timer = setTimeout(settle, 140);
      }
    };
    el.addEventListener("scroll", onScroll, { passive: true });
    el.addEventListener("scrollend", settle);
    window.addEventListener("resize", onResize);
    return () => {
      clearTimeout(timer);
      el.removeEventListener("scroll", onScroll);
      el.removeEventListener("scrollend", settle);
      window.removeEventListener("resize", onResize);
    };
  }, [onSettle]);

  function step(direction) {
    const el = railRef.current;
    if (!el) return;
    // desktop pages by exactly one view of whole tags; touch sizes keep a partial step
    const gap = parseFloat(getComputedStyle(el).columnGap) || 0;
    const amount = window.matchMedia("(min-width: 1024px)").matches ? el.clientWidth + gap : el.clientWidth * 0.8;
    el.scrollBy({ left: direction * amount, behavior: reduced ? "auto" : "smooth" });
  }

  // Mouse drag to scroll (touch and trackpads scroll natively)
  const dragHandlers = {
    onPointerDown(event) {
      if (event.pointerType !== "mouse" || event.button !== 0) return;
      drag.current = { x: event.clientX, left: railRef.current.scrollLeft };
      moved.current = false;
    },
    onPointerMove(event) {
      if (!drag.current) return;
      const dx = event.clientX - drag.current.x;
      if (Math.abs(dx) > 4) {
        moved.current = true;
        railRef.current.classList.add("is-dragging");
        railRef.current.setPointerCapture?.(event.pointerId);
      }
      railRef.current.scrollLeft = drag.current.left - dx;
    },
    onPointerUp() {
      if (!drag.current) return;
      drag.current = null;
      railRef.current.classList.remove("is-dragging");
      if (moved.current && onSettle) onSettle();
    },
    onClickCapture(event) {
      // a drag shouldn't also follow the link under the pointer
      if (moved.current) {
        event.preventDefault();
        event.stopPropagation();
        moved.current = false;
      }
    },
  };

  return { railRef, edges, step, dragHandlers };
}

// Prev / next buttons drawn from Figma's brush-arrow artwork (tags/arrows.svg)
function BrushArrows({ edges, step, controls, label }) {
  return (
    <div className="brush-arrows" role="group" aria-label={`${label} navigation`}>
      <button
        type="button"
        className="brush-arrow brush-arrow--prev"
        onClick={() => step(-1)}
        disabled={edges.start}
        aria-controls={controls}
        aria-label={`Previous ${label}`}
      >
        <span aria-hidden="true" />
      </button>
      <span className="brush-arrows-rule" aria-hidden="true" />
      <button
        type="button"
        className="brush-arrow brush-arrow--next"
        onClick={() => step(1)}
        disabled={edges.end}
        aria-controls={controls}
        aria-label={`More ${label}`}
      >
        <span aria-hidden="true" />
      </button>
    </div>
  );
}

// The twine is a photographed jute cord (tags/twine.webp: a seamless strip,
// 416 x 24 at 3x), laid along the sagging path in short straight pieces. Each
// piece is drawn in the cord's own along-the-length coordinates, so the strip
// runs on unbroken from piece to piece, counted from the first eyelet.
const TWINE_TILE_W = 416 / 3;
const TWINE_TILE_H = 24 / 3;

function twineSegments(pts, extra) {
  const poly = [{ x: pts[0].x, y: pts[0].y }];
  let originIndex = 0;
  for (let i = 1; i < pts.length; i += 1) {
    const a = pts[i - 1];
    const b = pts[i];
    const sag = Math.min(16, Math.abs(b.x - a.x) * 0.06) + (extra ? extra[i - 1] || 0 : 0);
    const cx = (a.x + b.x) / 2;
    const cy = (a.y + b.y) / 2 + sag * 2;
    const n = Math.max(2, Math.ceil(Math.abs(b.x - a.x) / 10));
    for (let j = 1; j <= n; j += 1) {
      const t = j / n;
      const u = 1 - t;
      poly.push({ x: u * u * a.x + 2 * u * t * cx + t * t * b.x, y: u * u * a.y + 2 * u * t * cy + t * t * b.y });
    }
    if (i === 1) originIndex = poly.length - 1; // the first eyelet
  }
  let at = 0;
  const segs = [];
  for (let i = 1; i < poly.length; i += 1) {
    const p = poly[i - 1];
    const q = poly[i];
    const len = Math.hypot(q.x - p.x, q.y - p.y);
    segs.push({ x: p.x, y: p.y, len, s: at, deg: (Math.atan2(q.y - p.y, q.x - p.x) * 180) / Math.PI });
    at += len;
  }
  const origin = segs[originIndex] ? segs[originIndex].s : 0;
  return segs.map((g) => ({ ...g, s: g.s - origin }));
}

// Twine: one cord runs edge to edge across the tag rail and threads through
// every eyelet. It is drawn twice from the same path: the back copy sits behind
// the tags (hidden by the paper), the front copy is clipped to each tag's
// left side, so the cord enters the eyelet from the front and leaves behind.
function TagTwine({ sectionRef, railRef, motionRef }) {
  const [geo, setGeo] = useState(null);

  useEffect(() => {
    const section = sectionRef.current;
    const rail = railRef.current;
    if (!section || !rail) return undefined;
    let frame = 0;
    const measure = () => {
      frame = 0;
      const box = section.getBoundingClientRect();
      const holes = [...rail.querySelectorAll(".tag-washer")].map((washer) => {
        const r = washer.getBoundingClientRect();
        const tag = washer.closest(".tag").getBoundingClientRect();
        return {
          x: r.left + r.width / 2 - box.left,
          y: r.top + r.height / 2 - box.top,
          left: tag.left - box.left - 4,
          top: tag.top - box.top - 12,
          bottom: tag.bottom - box.top,
        };
      });
      setGeo({ w: box.width, h: box.height, holes });
    };
    const queue = () => {
      if (!frame) frame = requestAnimationFrame(measure);
    };
    // follow scrolling, resizing and the hover / settle swings
    let until = 0;
    const follow = (now) => {
      measure();
      if (now < until) frame = requestAnimationFrame(follow);
    };
    const followFor = (ms) => {
      until = performance.now() + ms;
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(follow);
    };
    const onRail = () => followFor(1200);
    const ro = new ResizeObserver(queue);
    ro.observe(section);
    rail.addEventListener("scroll", onRail, { passive: true });
    rail.addEventListener("pointerover", onRail);
    rail.addEventListener("pointerout", onRail);
    section.addEventListener("tagswing", queue);
    window.addEventListener("load", queue);
    queue();
    return () => {
      cancelAnimationFrame(frame);
      ro.disconnect();
      rail.removeEventListener("scroll", onRail);
      rail.removeEventListener("pointerover", onRail);
      rail.removeEventListener("pointerout", onRail);
      section.removeEventListener("tagswing", queue);
      window.removeEventListener("load", queue);
    };
  }, [sectionRef, railRef]);

  if (!geo || !geo.holes.length) return null;
  const { w, h, holes } = geo;
  // a gentle sag between eyelets, deeper over wider spans
  const first = holes[0];
  const last = holes[holes.length - 1];
  // the ends run past the outermost tags and off both edges of the band
  const pts = [
    { x: Math.min(-20, first.x - 160), y: first.y - 18 },
    ...holes,
    { x: Math.max(w + 20, last.x + 160), y: last.y - 18 },
  ];
  const bounce = motionRef.current ? motionRef.current.bounce : null;
  let d = `M${pts[0].x.toFixed(1)} ${pts[0].y.toFixed(1)}`;
  for (let i = 1; i < pts.length; i += 1) {
    const a = pts[i - 1];
    const b = pts[i];
    const sag = Math.min(16, Math.abs(b.x - a.x) * 0.06) + (bounce ? bounce[i - 1] || 0 : 0);
    const mx = (a.x + b.x) / 2;
    const my = (a.y + b.y) / 2 + sag * 2;
    d += ` Q${mx.toFixed(1)} ${my.toFixed(1)} ${b.x.toFixed(1)} ${b.y.toFixed(1)}`;
  }
  const segs = twineSegments(pts, bounce);
  const cord = (
    <>
      <path className="twine-shadow" d={d} />
      {segs.map((g, i) => (
        <rect
          key={i}
          x={g.s}
          y={-TWINE_TILE_H / 2}
          width={g.len + 0.35}
          height={TWINE_TILE_H}
          fill="url(#twine-photo)"
          transform={`translate(${g.x.toFixed(2)} ${g.y.toFixed(2)}) rotate(${g.deg.toFixed(2)}) translate(${(-g.s).toFixed(2)} 0)`}
        />
      ))}
    </>
  );
  return (
    <>
      <svg className="twine twine--back" viewBox={`0 0 ${w} ${h}`} width={w} height={h} aria-hidden="true">
        <defs>
          <pattern
            id="twine-photo"
            patternUnits="userSpaceOnUse"
            x="0"
            y={-TWINE_TILE_H / 2}
            width={TWINE_TILE_W}
            height={TWINE_TILE_H}
          >
            <image href={A("tags/twine.webp")} width={TWINE_TILE_W} height={TWINE_TILE_H} preserveAspectRatio="none" />
          </pattern>
        </defs>
        {cord}
      </svg>
      <svg className="twine twine--front" viewBox={`0 0 ${w} ${h}`} width={w} height={h} aria-hidden="true">
        <defs>
          <clipPath id="twine-front-clip">
            {holes.map((o, i) => (
              <rect key={i} x={o.left} y={o.top} width={Math.max(0, o.x - o.left)} height={o.bottom - o.top} />
            ))}
          </clipPath>
        </defs>
        <g clipPath="url(#twine-front-clip)">{cord}</g>
      </svg>
    </>
  );
}

// Tags hang from the twine like small pendulums. Each has a slightly different
// natural swing (about 1.1 to 1.3 per second) and light damping, so after a
// push they sway back and forth a few times and settle out of step with one
// another. When the rail scrolls, its acceleration pushes them: the bottoms lag
// behind as it starts and carry on as it stops. A passing cursor nudges the tag
// it brushes in the direction it was moving. The twine dips a little under the
// tags that are swinging, on a spring of its own, so it bobs as they settle.
function useTagSwing(railRef, motionRef, reduced) {
  useEffect(() => {
    const rail = railRef.current;
    if (!rail || reduced) return undefined;
    const section = rail.closest(".tags");
    const slots = [...rail.querySelectorAll(".tag-slot")];
    const n = slots.length;
    const ang = new Float64Array(n); // degrees
    const vel = new Float64Array(n); // degrees per second
    const omega = slots.map((_, i) => 2 * Math.PI * (1.08 + (((i * 7) % 5) / 5) * 0.2));
    const ZETA = 0.11;
    const bounce = new Float64Array(n + 1); // px of extra sag per span
    const bvel = new Float64Array(n + 1);
    const BW = 2 * Math.PI * 1.6;
    const BZ = 0.2;
    motionRef.current = { bounce };

    let frame = 0;
    let last = 0;
    let lastX = rail.scrollLeft;
    let lastV = 0;
    let quiet = 0;
    let pointerVX = 0;
    let lastPX = null;
    let lastPT = 0;

    const tick = (now) => {
      const dt = last ? Math.min(1 / 30, Math.max(1 / 240, (now - last) / 1000)) : 1 / 60;
      last = now;
      const x = rail.scrollLeft;
      const v = (x - lastX) / dt;
      lastX = x;
      const vs = lastV + (v - lastV) * 0.3; // smoothed rail speed
      const accel = Math.max(-9000, Math.min(9000, (vs - lastV) / dt));
      lastV = vs;
      let energy = Math.abs(vs) * 0.01;
      for (let i = 0; i < n; i += 1) {
        const w = omega[i];
        const a = -w * w * ang[i] - 2 * ZETA * w * vel[i] - 0.034 * accel;
        vel[i] += a * dt;
        ang[i] = Math.max(-16, Math.min(16, ang[i] + vel[i] * dt));
        slots[i].style.rotate = `${ang[i].toFixed(3)}deg`;
        energy += Math.abs(ang[i]) + Math.abs(vel[i]) * 0.05;
      }
      for (let j = 0; j <= n; j += 1) {
        const l = j > 0 ? ang[j - 1] : 0;
        const r = j < n ? ang[j] : 0;
        const target = 0.03 * (l * l + r * r);
        const a = BW * BW * (target - bounce[j]) - 2 * BZ * BW * bvel[j];
        bvel[j] += a * dt;
        bounce[j] += bvel[j] * dt;
        energy += Math.abs(bounce[j]) + Math.abs(bvel[j]) * 0.05;
      }
      section.dispatchEvent(new Event("tagswing"));
      quiet = energy < 0.04 ? quiet + 1 : 0;
    };

    const loop = (now) => {
      tick(now);
      if (quiet > 12) {
        frame = 0;
        for (let i = 0; i < n; i += 1) {
          ang[i] = 0;
          vel[i] = 0;
          slots[i].style.rotate = "";
        }
        bounce.fill(0);
        bvel.fill(0);
        section.dispatchEvent(new Event("tagswing"));
        return;
      }
      frame = requestAnimationFrame(loop);
    };
    const wake = () => {
      quiet = 0;
      if (frame) return;
      last = 0;
      lastX = rail.scrollLeft;
      lastV = 0;
      frame = requestAnimationFrame(loop);
    };

    const onPointerMove = (event) => {
      if (lastPX !== null && event.timeStamp > lastPT) {
        pointerVX = pointerVX * 0.5 + ((event.clientX - lastPX) / (event.timeStamp - lastPT)) * 0.5;
      }
      lastPX = event.clientX;
      lastPT = event.timeStamp;
    };
    const nudges = slots.map((slot, i) => {
      const onEnter = (event) => {
        if (event.pointerType !== "mouse") return;
        // brushing past pushes the bottom the way the cursor travels
        const push = Math.max(-1, Math.min(1, pointerVX * 1.4));
        const kick = 34 * (Math.abs(push) < 0.25 ? Math.sign(push || 1) * 0.6 : push);
        vel[i] -= kick;
        wake();
      };
      slot.addEventListener("pointerenter", onEnter);
      return () => slot.removeEventListener("pointerenter", onEnter);
    });

    rail.addEventListener("scroll", wake, { passive: true });
    rail.addEventListener("pointermove", onPointerMove, { passive: true });
    return () => {
      cancelAnimationFrame(frame);
      rail.removeEventListener("scroll", wake);
      rail.removeEventListener("pointermove", onPointerMove);
      nudges.forEach((off) => off());
      slots.forEach((slot) => {
        slot.style.rotate = "";
      });
      motionRef.current = null;
    };
  }, [railRef, motionRef, reduced]);
}

const NO_SETTLE = () => {};

function CategoryTags() {
  const sectionRef = useRef(null);
  const motionRef = useRef(null);
  const reduced = usePrefersReducedMotion();
  const { railRef, edges, step, dragHandlers } = useRail({ onSettle: NO_SETTLE });
  useTagSwing(railRef, motionRef, reduced);

  return (
    <section className="tags" ref={sectionRef} aria-label="Shop by category">
      <TagTwine sectionRef={sectionRef} railRef={railRef} motionRef={motionRef} />
      <div className="tags-head">
        <h2 className="tags-title t-h4">
          Oh What Fun It Is to Buy... <em>(or Something Like That)</em>
        </h2>
        <div className="tags-actions">
          <a className="link-caps t-cta" href="#" onClick={stop}>
            Shop All
          </a>
          <BrushArrows edges={edges} step={step} controls="tag-rail" label="categories" />
        </div>
      </div>
      <div id="tag-rail" ref={railRef} className="tags-row" {...dragHandlers}>
        {tags.map((tag, index) => (
          <a key={tag.label} className="tag-slot" href="#" onClick={stop} draggable={false}>
            <span className={`tag tag--${tag.swing}${tag.icon ? "" : " tag--plain"}`}>
              {/* three kraft sheets, so neighbouring tags never match exactly */}
              <img className="tag-body" src={A(`tags/kraft-${(index % 3) + 1}.webp`)} alt="" width="132" height="184" draggable={false} />
              <img className="tag-washer" src={A("tags/washer.svg")} alt="" width="21" height="21" draggable={false} />
              {tag.icon ? (
                <img className="tag-icon" src={A(`tags/${tag.icon}.svg`)} alt="" width="72" height="72" draggable={false} />
              ) : null}
              <span className="tag-label t-label">{tag.label}</span>
            </span>
          </a>
        ))}
      </div>
    </section>
  );
}

/* ---------- Gifts ---------- */

// Gift guide: a cream parcel tied with red-and-white baker's twine, drawn in
// CSS, with the MW wax seal pressed where the twine crosses and a loose tail of
// twine curling away, laid on the gift-guide wax red. The copy sits beside it.
const giftLinks = ["Sweaters", "Under $50", "Under $100", "Stocking Stuffers"];

function GiftsParcel() {
  return (
    <section className="gparcel" aria-labelledby="gparcel-title">
      <div className="gparcel-scene" aria-hidden="true">
        <svg className="gparcel-tail" viewBox="0 0 400 300" preserveAspectRatio="none">
          <path d="M8 40 C 90 60, 120 150, 210 150 S 330 90, 360 170 S 300 290, 392 292" />
          <path className="gparcel-tail-red" d="M8 40 C 90 60, 120 150, 210 150 S 330 90, 360 170 S 300 290, 392 292" />
        </svg>
        <div className="gparcel-box">
          <span className="gparcel-twine gparcel-twine--v" />
          <span className="gparcel-twine gparcel-twine--h" />
          <img className="gparcel-seal" src={A("gifts/wax-seal-360.png")} alt="" width="180" height="180" />
        </div>
      </div>
      <div className="gparcel-copy">
        <p className="gparcel-kicker t-eyebrow">The Gift Guide</p>
        <h2 id="gparcel-title" className="gparcel-title t-h2">Gifts That Feel Like Him</h2>
        <p className="gparcel-deck t-lead">
          From everyday favorites to party-ready finishing touches, find a gift he’ll reach for long after the holidays.
        </p>
        <TextureButton>Shop Gifts for Him</TextureButton>
        <ul className="gparcel-links">
          {giftLinks.map((label) => (
            <li key={label}>
              <a className="gparcel-link t-cta" href="#" onClick={stop}>
                {label}
                <span className="gparcel-arrow" aria-hidden="true" />
              </a>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}

// Gift guide, from the Figma frames "Gifts He'll Love" (11:352 at 1440, 73:5230
// on phones), on the page's burgundy: copy on the left with every pathway as
// the same element, the design system's brushed text link (link-caps), stacked as an equal set; the
// gift suitcase photo as a fixed 40% column on the right; and the taped
// still-life print straddling the seam, pinned by the olive-and-gold MW seal.
// On phones the seam turns horizontal: the photo drops to the bottom and the
// print bridges it.
const giftPaths = ["Shop All Gifts", "Under $50", "Under $100", "Stocking Stuffers"];

function GiftsOriginal() {
  return (
    <section className="gorig" aria-labelledby="gorig-title">
      <div className="gorig-copy">
        <h2 id="gorig-title" className="gorig-title t-h2">Gifts He’ll Love</h2>
        <p className="gorig-deck t-lead">Find a thoughtful gift that fits his style—and every occasion.</p>
        <ul className="gorig-paths">
          {giftPaths.map((label, index) => (
            <li key={label} className={index === 0 ? "gorig-path--all" : undefined}>
              <a className="link-caps t-cta" href="#" onClick={stop}>{label}</a>
            </li>
          ))}
        </ul>
      </div>
      <div className="gorig-art" aria-hidden="true">
        <img
          className="gorig-photo"
          src={A("gifts/suitcase.png")}
          alt=""
          loading="lazy"
        />
        <div className="gorig-print">
          <img className="gorig-still" src={A("gifts/still.png")} alt="" loading="lazy" />
          <img className="gorig-tape gorig-tape--top" src={A("gifts/tape-top.png")} alt="" />
          <img className="gorig-tape gorig-tape--bottom" src={A("gifts/tape-bottom.png")} alt="" />
          <span className="gorig-seal" style={{ "--seal": `url(${A("gifts/wax-seal-olive.webp")})` }}>
            <img src={A("gifts/wax-seal-olive.webp")} alt="" />
          </span>
        </div>
      </div>
    </section>
  );
}

// Two takes on the gift section while the design settles. A small switcher bar,
// pinned to the bottom of the window, flips between them in place (and keeps
// the choice in the URL as ?gifts=). Remove it and the take not chosen once
// one is picked.
// The gift section. The red parcel take stays in the code for reference only
// (?gifts=parcel in local dev); there is no on-page switcher anywhere.
function Gifts() {
  if (import.meta.env.DEV && new URLSearchParams(window.location.search).get("gifts") === "parcel") {
    return <GiftsParcel />;
  }
  return <GiftsOriginal />;
}

/* ---------- Holiday, in the real world ---------- */

// Brand story / Threadworthy blog: a full-width 50/50 split. The photo (the
// "Love, Men's Wearhouse" label stitched into a green paisley jacket lining) runs
// edge to edge on the left half; the story sits on cream on the right half.
function Moments() {
  return (
    <section className="story" aria-labelledby="story-title">
      <div className="story-media">
        <img
          src={A("realworld/lining-label.jpg")}
          alt="A “Love, Men’s Wearhouse” label stitched into the green paisley lining of a navy jacket"
          width="1024"
          height="1536"
          loading="lazy"
        />
      </div>
      <div className="story-copy">
        <p className="story-eyebrow t-eyebrow">A Little Know-How Goes a Long Way</p>
        <h2 id="story-title" className="story-title t-h2">Ready for the Moments That Matter</h2>
        <p className="story-deck t-lead">
          For generations, we’ve helped men get dressed for life’s big moments—and all the ones in between.
        </p>
        {/* Blog CTA: the MW blog from the footer; href pending the real post URL */}
        <a className="link-caps link-caps--dark t-cta" href="#" onClick={stop}>
          Read on Threadworthy
        </a>
      </div>
    </section>
  );
}

// Shop the Look: the two full-bleed looks, each opening the look drawer
function LookBook() {
  const [open, setOpen] = useState(null);
  const trigger = useRef(null);
  const lookRail = useCardRail(); // on phones the two looks become a swipeable lookbook
  const lookIndex = Math.round(lookRail.progress) + 1;
  const openLook = (id, element) => {
    trigger.current = element;
    setOpen(id);
  };

  return (
    <section className="lookbook" aria-label="Shop the look">
      <div className="real-row" ref={lookRail.railRef} onScroll={lookRail.onScroll}>
        <article className="real-tile real-tile--office">
          <img className="real-office-photo" src={A("realworld/club-car.jpg")} alt="" />
          <h3 className="real-office-title t-h4">The Club Car</h3>
          <div className="real-office-cta">
            <ShopTheLook look={looks.clubcar} onOpen={openLook} expanded={open === "clubcar"} />
          </div>
        </article>
        <article className="real-tile real-tile--family">
          <img className="real-family-photo" src={A("realworld/cabin-getaway.jpg")} alt="" />
          <div className="real-family-scrim" aria-hidden="true" />
          <div className="real-family-copy">
            <h3 className="real-family-title t-h4">The Cabin Getaway</h3>
            <ShopTheLook look={looks.cabin} onOpen={openLook} expanded={open === "cabin"} />
          </div>
        </article>
      </div>
      <p className="real-pager t-eyebrow" aria-hidden="true">
        {String(lookIndex).padStart(2, "0")} / 02
      </p>
      {open ? <LookDrawer look={looks[open]} onClose={() => setOpen(null)} returnFocusTo={trigger.current} /> : null}
    </section>
  );
}

/* ---------- The Sale Edit ---------- */

function SaleEdit() {
  return (
    <section className="sale">
      <div className="sale-head">
        <h2 className="h-section t-h2">The Holiday Sale</h2>
        <a className="link-caps link-caps--dark t-cta" href="#" onClick={stop}>
          Shop All Sale Styles
        </a>
      </div>
      <div className="sale-grid">
        <a className="sale-suits" href="#" onClick={stop}>
          <img className="sale-suits-photo" src={A("sale/suits-holiday.webp")} alt="" width="1122" height="1402" />
          <span className="sale-shade" aria-hidden="true" />
          <span className="sale-shade" aria-hidden="true" />
          <span className="sale-label t-eyebrow-lg">
            Suits
            <img src={A("sale/arrow.svg")} alt="" width="40" height="9" />
          </span>
        </a>
        <div className="sale-pair">
          {/* Holiday party photography: green sport coat, blue dress shirt */}
          {[
            { label: "Sport Coats", photo: "sale/sport-coat-holiday.webp" },
            { label: "Dress Shirts", photo: "sale/dress-shirt-holiday.webp" },
          ].map((tile) => (
            <a key={tile.label} className="sale-tile" href="#" onClick={stop}>
              <img className="sale-tile-photo" src={A(tile.photo)} alt="" />
              <span className="sale-shade" aria-hidden="true" />
              <span className="sale-label t-eyebrow-lg">
                {tile.label}
                <img src={A("sale/arrow.svg")} alt="" width="40" height="9" />
              </span>
            </a>
          ))}
        </div>
      </div>
    </section>
  );
}

/* ---------- Shipping banner ---------- */

function ShippingBanner() {
  return (
    <section className="ship" aria-label="Holiday shipping">
      <p className="ship-msg t-body">
        <span className="ship-icon ship-icon--van" aria-hidden="true" />
        <span>
          Order by <strong className="ship-date">Dec. 15</strong> for delivery by Christmas.
        </span>{" "}
        <span className="ship-rule" aria-hidden="true" />{" "}
        <span className="ship-note">Plus, free shipping</span>
        <span className="ship-icon ship-icon--gift" aria-hidden="true" />
      </p>
    </section>
  );
}

/* ---------- New Arrivals ---------- */

// Card rail used by New Arrivals and Recently Viewed: native scroll (swipe / trackpad),
// arrows that step one card and disable at the ends, and a progress bar that follows.
function useCardRail() {
  const railRef = useRef(null);
  const [progress, setProgress] = useState(0);
  const [edges, setEdges] = useState({ start: true, end: false });
  const reduced = usePrefersReducedMotion();

  const measure = () => {
    const el = railRef.current;
    if (!el) return;
    const max = el.scrollWidth - el.clientWidth;
    setProgress(max > 0 ? el.scrollLeft / max : 0);
    setEdges({ start: el.scrollLeft <= 2, end: el.scrollLeft >= max - 2 });
  };

  // Pad the end of the rail so the last scroll stop lands on a card start.
  // Without it the final snap leaves the first visible card cut off at the left edge.
  const fitTail = () => {
    const el = railRef.current;
    const first = el?.firstElementChild;
    const last = el?.lastElementChild;
    if (!first || !last) return;
    last.style.marginRight = "0px";
    const gap = parseFloat(getComputedStyle(el).columnGap) || 0;
    const pitch = first.getBoundingClientRect().width + gap;
    const max = el.scrollWidth - el.clientWidth;
    const rem = max > 0 ? max % pitch : 0;
    last.style.marginRight = rem > 1 && pitch - rem > 1 ? `${pitch - rem}px` : "0px";
  };

  useEffect(() => {
    const update = () => {
      fitTail();
      measure();
    };
    update();
    window.addEventListener("resize", update);
    return () => window.removeEventListener("resize", update);
  }, []);

  const step = (direction) => {
    const el = railRef.current;
    const card = el.firstElementChild;
    const gap = parseFloat(getComputedStyle(el).columnGap) || 0;
    const amount = card ? card.getBoundingClientRect().width + gap : el.clientWidth;
    el.scrollBy({ left: direction * amount, behavior: reduced ? "auto" : "smooth" });
  };

  return { railRef, progress, edges, step, onScroll: measure };
}

// Section actions, same as the category band: a "shop all" link + brush arrows
function RailActions({ rail, controls, label, linkText }) {
  return (
    <div className="rail-actions">
      {linkText ? (
        <a className="link-caps link-caps--dark t-cta" href="#" onClick={stop}>
          {linkText}
        </a>
      ) : null}
      <BrushArrows edges={rail.edges} step={rail.step} controls={controls} label={label} />
    </div>
  );
}

// Thin progress track under the cards
function RailProgress({ rail }) {
  return (
    <span className="rail-track" aria-hidden="true">
      <span className="rail-progress" style={{ "--progress": rail.progress }} />
    </span>
  );
}

// Figma "Image assets" new-arrival fills, labelled with the matching nav categories
// Holiday '26 studio stills (MW_MO_HOL26 / FL26), labeled by category. The gray
// seamless was lifted out (Apple Vision subject mask) so every product sits on
// the same warm studio sweep as the Recently Viewed cards.
const arrivals = [
  { label: "Coats", photo: "arrivals/cutout-coats.png" },
  { label: "Sweaters", photo: "arrivals/cutout-sweaters.png" },
  { label: "Dress Shirts", photo: "arrivals/cutout-dress-shirts.png" },
  { label: "Ties", photo: "arrivals/cutout-ties.png" },
  { label: "Quarter-Zips", photo: "arrivals/cutout-quarter-zip.png" },
  { label: "Casual Shirts", photo: "arrivals/cutout-casual-shirts.png" },
  { label: "Pants", photo: "arrivals/cutout-pants.png" },
];

function NewArrivals() {
  const rail = useCardRail();
  return (
    <section className="arrivals">
      <div className="arrivals-head">
        <h2 className="arrivals-title t-h2">Just In: New-Season Styles</h2>
        <RailActions rail={rail} controls="arrivals-rail" label="new-season styles" linkText="Shop All" />
      </div>
      <div className="arrivals-carousel">
        <div
          id="arrivals-rail"
          ref={rail.railRef}
          onScroll={rail.onScroll}
          className="arrivals-row"
          role="region"
          aria-label="New-season styles"
        >
          {arrivals.map((item) => (
            <a key={item.label} className="arrival" href="#" onClick={stop}>
              <img className="arrival-photo" src={A(item.photo)} alt="" loading="lazy" />
              <span className="arrival-label t-eyebrow-lg">
                {item.label}
                <span className="arrival-arrow" aria-hidden="true" />
              </span>
            </a>
          ))}
        </div>
        <RailProgress rail={rail} />
      </div>
    </section>
  );
}

/* ---------- Reassurance ---------- */

const reassurance = [
  { icon: "truck", title: "Free Shipping", body: "On orders over $99." },
  { icon: "inbox", title: "Easy Returns", body: "Return in store or by mail, free." },
  { icon: "shopping-bag", title: "Free Store Pickup", body: "Pick up in store or have your order shipped there." },
];

// Animated line icon (Lottie). Plays once when it scrolls into view and again on
// hover / focus of its item; holds the first frame under reduced motion.
function LottieIcon({ name, playKey }) {
  const ref = useRef(null);
  const anim = useRef(null);
  const reduced = usePrefersReducedMotion();

  useEffect(() => {
    const animation = lottie.loadAnimation({
      container: ref.current,
      renderer: "svg",
      loop: false,
      autoplay: false,
      path: A(`reassure/${name}.json`),
    });
    anim.current = animation;
    let observer;
    animation.addEventListener("DOMLoaded", () => {
      animation.goToAndStop(0, true);
      if (reduced) return;
      observer = new IntersectionObserver(
        ([entry]) => {
          if (entry.isIntersecting) {
            animation.goToAndPlay(0, true);
            observer.disconnect();
          }
        },
        { threshold: 0.6 }
      );
      observer.observe(ref.current);
    });
    return () => {
      observer?.disconnect();
      animation.destroy();
    };
  }, [name, reduced]);

  useEffect(() => {
    if (playKey && !reduced) anim.current?.goToAndPlay(0, true);
  }, [playKey, reduced]);

  return <span ref={ref} className="reassure-icon" aria-hidden="true" />;
}

function ReassureItem({ item }) {
  const [playKey, setPlayKey] = useState(0);
  const replay = () => setPlayKey((n) => n + 1);
  return (
    <div className="reassure-item" onMouseEnter={replay} onFocus={replay}>
      <LottieIcon name={item.icon} playKey={playKey} />
      <p className="reassure-title t-h4">{item.title}</p>
      <p className="reassure-body t-body">{item.body}</p>
    </div>
  );
}

function Reassurance() {
  return (
    <section className="reassure">
      {reassurance.map((item) => (
        <ReassureItem key={item.title} item={item} />
      ))}
    </section>
  );
}

/* ---------- Recently viewed ---------- */

const recent = [
  // swatch: APPROXIMATE main color sampled from each product photo (no SKU color data)
  { name: "Egara Golden Santa Socks, 1-Pair, Gray", price: "$16", photo: "recent/sock-1.png", swatch: "#817c78" },
  { name: "Egara Snowmen Socks, 1-Pair, Gray", price: "$16", photo: "recent/sock-2.png", swatch: "#adc4db" },
  { name: "Egara Surfing Santa Socks, 1-Pair, Black", price: "$16", photo: "recent/sock-3.png", swatch: "#181616" },
  { name: "Joseph Abboud Golf Pattern Performance Socks, 1-Pair, Blue", price: "$18", photo: "recent/sock-4.png", swatch: "#a7caf7" },
  { name: "Egara Party Socks, 1-Pair, Gray", price: "$15", photo: "recent/sock-5.png", swatch: "#7f7e7c" },
];

// The card row scrolls natively (swipe on touch, the Next button on desktop);
// the progress bar follows the scroll position.
function RecentCard({ card }) {
  const [saved, setSaved] = useState(false);
  return (
    <div className="recent-card t-small">
      <a className="recent-link" href="#" onClick={stop}>
        <span className="recent-photo-wrap">
          <img className="recent-photo" src={A(card.photo)} alt="" />
        </span>
        <span className="recent-name">{card.name}</span>
        <span className="recent-price">{card.price}</span>
      </a>
      <span className="recent-swatch" style={{ "--swatch": card.swatch }} title="Color (approximate)" aria-hidden="true" />
      <button
        type="button"
        className={`recent-heart${saved ? " is-saved" : ""}`}
        aria-pressed={saved}
        aria-label={`Save ${card.name} to wishlist`}
        onClick={() => setSaved((value) => !value)}
      >
        <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true">
          <path d="M12 20.5s-7.5-4.6-7.5-10.2A4.3 4.3 0 0 1 12 7.6a4.3 4.3 0 0 1 7.5 2.7c0 5.6-7.5 10.2-7.5 10.2z" />
        </svg>
      </button>
    </div>
  );
}

function RecentlyViewed() {
  const rail = useCardRail();

  return (
    <section className="recent">
      {/* Header row: copy on the left, arrows on the right, one shared top edge */}
      <div className="recent-head">
        <div className="recent-copy">
          <h2 className="recent-title t-h2">Still Thinking It Over?</h2>
          <p className="recent-deck t-body">Your recently viewed styles are right here.</p>
          <a className="link-caps link-caps--dark t-cta" href="#" onClick={stop}>
            Recently Viewed
          </a>
        </div>
        <RailActions rail={rail} controls="recent-rail" label="recently viewed items" />
      </div>
      <div className="recent-carousel">
        <div
          id="recent-rail"
          className="recent-cards"
          ref={rail.railRef}
          onScroll={rail.onScroll}
          role="region"
          aria-label="Recently viewed products"
        >
          {recent.map((card) => (
            <RecentCard key={card.name} card={card} />
          ))}
        </div>
        <RailProgress rail={rail} />
      </div>
    </section>
  );
}

/* ---------- Brands ---------- */

// Descriptors from the V1 homepage data; photography supplied by the design team,
// cropped to 3:4. Each card is pinned with a strip of washi tape.
const brands = [
  { name: "Kenneth Cole", style: "kenneth", photo: "brands/kenneth.jpg", tilt: -3, descriptor: "Smart, comfortable suiting" },
  { name: "Calvin Klein", style: "calvin", photo: "brands/calvin.jpg", tilt: 2.5, descriptor: "Clean, modern essentials" },
  { name: "Cole Haan", style: "cole", sub: "Est. 1928", photo: "brands/cole.jpg", tilt: -2, descriptor: "Shoes that finish the look" },
  { name: "Tommy Hilfiger", style: "tommy", photo: "brands/tommy.jpg", tilt: 3, descriptor: "Classic American style" },
  { name: "Michael Kors", style: "kors", photo: "brands/kors.jpg", tilt: -2.5, descriptor: "Polished, modern looks" },
];

function Brands() {
  const rail = useCardRail();
  return (
    <section className="brands">
      <div className="brands-copy">
        <p className="t-eyebrow brands-kicker">Discover</p>
        <h2 className="brands-title t-h2">Holiday‑Ready Brands</h2>
        <p className="brands-deck t-body">Standout styles from the brands you wear, all in one place.</p>
        <a className="link-caps link-caps--white t-cta" href="#" onClick={stop}>
          Shop All Brands
        </a>
      </div>
      <div className="brands-carousel">
        <RailActions rail={rail} controls="brands-rail" label="brands" />
        <div
          id="brands-rail"
          ref={rail.railRef}
          onScroll={rail.onScroll}
          className="brands-rail"
          role="region"
          aria-label="Brands"
        >
          {brands.map((brand) => (
            <a
              key={brand.name}
              className="brand-card"
              style={{ "--tilt": `${brand.tilt}deg` }}
              href="#"
              onClick={stop}
            >
              <span className="brand-media" aria-hidden="true">
                <img src={A(brand.photo)} alt="" />
              </span>
              <img className="brand-tape" src={A("gifts/tape-top.png")} alt="" />
              <span className={`brand-mark brand-mark--${brand.style}`}>
                {brand.name}
                {brand.sub ? <span className="brand-mark-sub">{brand.sub}</span> : null}
              </span>
              <span className="brand-reveal">
                <span className="t-body brand-descriptor">{brand.descriptor}</span>
                <span className="brand-shop t-cta">Shop {brand.name}</span>
              </span>
            </a>
          ))}
        </div>
        <RailProgress rail={rail} />
      </div>
    </section>
  );
}

/* ---------- Footer ---------- */

const footerColumns = [
  { title: "Company", links: ["The MW Story", "Careers", "Investor Relations", "Store Locator"] },
  {
    title: "Customer Services",
    links: ["Help & FAQs", "Rental FAQs", "Shipping", "Returns & Exchanges", "Track My Order", "Contact Us", "Feedback"],
  },
  {
    title: "Quick Links",
    links: [
      "Site Map",
      "Gift Cards",
      "Perfect Fit Rewards",
      "Coupons and Deals",
      "Threadworthy Blog",
      "Prom Advice & Trends",
      "All Brands",
      "Jos.A.Bank Clothiers",
      "Gift List",
    ],
  },
];

const socials = [
  { label: "X", icon: "x" },
  { label: "Facebook", icon: "facebook" },
  { label: "Instagram", icon: "instagram" },
  { label: "YouTube", icon: "youtube" },
  { label: "Pinterest", icon: "pinterest" },
  { label: "TikTok", icon: "tiktok" },
];

// Link group: a plain column on desktop, an accordion row below 768 (Replatform "Footer / Mobile").
function FooterColumn({ title, children }) {
  const [open, setOpen] = useState(false);
  const id = `footer-${title.toLowerCase().replace(/[^a-z]+/g, "-")}`;
  return (
    <div className={`footer-col${open ? " is-open" : ""}`}>
      <button
        type="button"
        className="footer-col-title"
        aria-expanded={open}
        aria-controls={id}
        onClick={() => setOpen((value) => !value)}
      >
        {title}
        <img className="footer-col-chevron" src={A("footer/chevron-down.svg")} alt="" width="24" height="24" />
      </button>
      <ul id={id}>{children}</ul>
    </div>
  );
}

function Footer() {
  return (
    <footer className="footer">
      <div className="refer">
        <p className="refer-title">Give $20, Get $20!</p>
        <div className="refer-copy">
          <p>Give friends $20 off their first order,</p>
          <p>and you’ll get $20 when they make a purchase!</p>
        </div>
        <a className="refer-btn" href="#" onClick={stop}>
          Refer a friend
        </a>
      </div>
      <div className="footer-main">
        <div className="footer-links">
          {footerColumns.map((column) => (
            <FooterColumn key={column.title} title={column.title}>
              {column.links.map((link) => (
                <li key={link}>
                  <a href="#" onClick={stop}>
                    {link}
                  </a>
                </li>
              ))}
            </FooterColumn>
          ))}
          <FooterColumn title="Follow">
              {socials.map((social) => (
                <li key={social.label}>
                  <a className="footer-social" href="#" onClick={stop}>
                    <span className={`footer-social-icon footer-social-icon--${social.icon}`}>
                      <img src={A(`footer/${social.icon}.svg`)} alt="" />
                    </span>
                    {social.label}
                  </a>
                </li>
              ))}
          </FooterColumn>
          <form className="footer-optin" onSubmit={stop}>
            <div className="footer-optin-top">
            <p className="footer-optin-title">Be the first to know about new arrivals, promotions and more</p>
            <div className="footer-fields">
              <label className="footer-field">
                <img src={A("footer/mail.svg")} alt="" width="24" height="24" />
                <input type="email" placeholder="Email Address" aria-label="Email Address" />
              </label>
              <label className="footer-field">
                <img src={A("footer/phone.svg")} alt="" width="24" height="24" />
                <input type="tel" placeholder="Phone Number" aria-label="Phone Number" />
              </label>
            </div>
            </div>
            <p className="footer-texts">
              <img src={A("footer/curved-arrow.svg")} alt="" width="24" height="24" />
              <span>
                Sign up for texts and get $20 Off $100+ instantly! <a href="#" onClick={stop}>*Terms Apply</a>
              </span>
            </p>
          </form>
        </div>
        <div className="footer-secondary">
          <div className="footer-terms">
            <a href="#" onClick={stop}>Mobile Terms</a>
            <span className="dot">·</span>
            <a className="footer-privacy" href="#" onClick={stop}>Privacy &amp; Security Policy</a>
            <span className="dot">·</span>
            <a className="footer-dns" href="#" onClick={stop}>Do Not Sell Or Share My Personal Information</a>
            <span className="dot">·</span>
            <a href="#" onClick={stop}>Terms of Use</a>
            <span className="dot">·</span>
            <a href="#" onClick={stop}>CA Transparency in Supply Chains Act</a>
            <span className="dot">·</span>
            <a className="footer-a11y" href="#" onClick={stop}>
              Accessibility Standards
              <span className="footer-a11y-icons">
                <img src={A("footer/physical-access.svg")} alt="" width="24" height="24" />
                <img src={A("footer/control-access.svg")} alt="" width="24" height="24" />
                <span className="footer-a11y-digital">
                  <img src={A("footer/digital-access.svg")} alt="" />
                </span>
              </span>
            </a>
          </div>
          <img className="footer-divider" src={A("footer/divider.svg")} alt="" />
          <div className="footer-bottom">
            <p>© 2000-2026 The Men's Wearhouse, Inc. All Rights Reserved.</p>
            <img src={A("footer/norton.png")} alt="Secured" width="84" height="44" />
          </div>
        </div>
      </div>
    </footer>
  );
}

export default function App() {
  return (
    <div className="page">
      <GlobalNav />
      <main>
        {/* Strict 1:1 rhythm: every dark tweed band is separated by a cream one,
            then the burgundy trust strip leads into the referral bar and footer */}
        <Hero />
        <CategoryTags />
        <NewArrivals />
        <Moments />
        <ShippingBanner />
        <Gifts />
        <SaleEdit />
        <LookBook />
        <RecentlyViewed />
        <Brands />
        <Reassurance />
      </main>
      <Footer />
    </div>
  );
}
