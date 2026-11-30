import { useEffect, useLayoutEffect, useRef, useState } from "react";
import useDesktop from "../hooks/useDesktop.js";
import { CompactCard } from "../../suit-quiz/src/components/entries/SuitFinderEntries.jsx";
import { quizHref } from "../../suit-quiz/src/components/entries/quizEntry.js";

const HOVER_MS = 150;
const FADE_MS = 170;

const DEPARTMENTS = [
  { id: "suits", label: "Suits", shopAll: "Shop All Suits", destination: "sale" },
  { id: "sport-coats", label: "Sport Coats & Blazers", shopAll: "Shop all Sport Coats & Blazers", destination: "sale" },
  { id: "dress-shirts", label: "Dress Shirts", shopAll: "Shop all Dress Shirts", destination: "sale" },
  { id: "pants", label: "Pants", shopAll: "Shop all Pants", destination: "sale" },
  { id: "shoes", label: "Shoes", shopAll: "Shop all Shoes", destination: "sale" },
  { id: "outerwear", label: "Outerwear", shopAll: "Shop all Outerwear", destination: "sale" },
  { id: "accessories", label: "Accessories", shopAll: "Shop all Accessories", destination: "sale" },
  { id: "casual", label: "Casual", shopAll: "Shop all Casual", destination: "sale" },
  { id: "brands", label: "Brands", shopAll: "Shop all Brands", destination: "sale" },
  { id: "wedding", label: "Wedding", shopAll: "Shop the Wedding Shop", destination: "sale" },
  { id: "featured", label: "Featured", shopAll: "Shop all Featured", destination: "sale" },
  { id: "rental", label: "Rental", shopAll: "Shop all Rental", destination: "look" },
  { id: "sale", label: "Sale", shopAll: "Shop all Sale", destination: "sale" },
];

const SUITS_MENU = [
  {
    title: "Suiting",
    links: ["Suits", "Tuxedos", "Suit Jackets", "Suit Pants", "3 Piece Suits", "Vests", "Boys Clothing", "Big & Tall Suits", "Big & Tall Tuxedos"],
  },
  {
    title: "Occasions",
    links: ["Week of the Wedding", "Week of the Wedding Outfitting", "Wedding Shop", "Wedding Suits", "Formal Shop", "Work", "Homecoming Suits"],
  },
  {
    title: "Collections",
    links: ["Everyday Deals Suits", "Linen Suits", "American Bespoke", "CHILLFLEX Tailored", "Tailored Shop"],
  },
];

const MENU_MAX_WIDTH = 1280;
const COLUMN_PAD = 52;


function accountLabel(name) {
  const text = String(name).trim();
  if (text.length <= 20) return text;
  return `${text.slice(0, 20)}…`;
}

function departmentById(id) {
  return DEPARTMENTS.find((item) => item.id === id) ?? null;
}

function focusableIn(root) {
  if (!root) return [];
  return [...root.querySelectorAll("button, a[href]")].filter((element) => {
    if (element.disabled || element.closest("[hidden]")) return false;
    return element.getClientRects().length > 0;
  });
}

export default function SiteHeader({ search, onSearch, onNavigate, onFindSuit, current, accountName }) {
  const desktop = useDesktop();
  const [searchOpen, setSearchOpen] = useState(Boolean(search));
  const [menuOpen, setMenuOpen] = useState(false);
  const [openId, setOpenId] = useState(null);
  const [mobilePanel, setMobilePanel] = useState(null);
  const [shownId, setShownId] = useState(null);
  const [phase, setPhase] = useState("in");

  const menuRef = useRef(null);
  const drawerRef = useRef(null);
  const mobileNavRef = useRef(null);
  const menuButtonRef = useRef(null);
  const backRef = useRef(null);
  const buttonRefs = useRef({});
  const hoverTimer = useRef(null);
  const hoverTarget = useRef(null);
  const pendingFocus = useRef(false);
  const shownIdRef = useRef(null);
  const restoreMobileFocus = useRef(null);

  function clearHover() {
    clearTimeout(hoverTimer.current);
    hoverTimer.current = null;
    hoverTarget.current = null;
  }

  function closeMenus() {
    clearHover();
    setOpenId(null);
    setMenuOpen(false);
    setMobilePanel(null);
  }

  function go(destination) {
    closeMenus();
    onNavigate?.(destination);
  }

  function openQuiz() {
    closeMenus();
    if (onFindSuit) onFindSuit();
    else window.location.assign(quizHref("nav-mega"));
  }

  useEffect(() => () => clearTimeout(hoverTimer.current), []);

  useEffect(() => {
    setOpenId(null);
    setMenuOpen(false);
    setMobilePanel(null);
    clearHover();
  }, [desktop]);

  useEffect(() => {
    function onPopState() {
      clearHover();
      setOpenId(null);
      setMenuOpen(false);
      setMobilePanel(null);
    }
    window.addEventListener("popstate", onPopState);
    return () => window.removeEventListener("popstate", onPopState);
  }, []);

  useEffect(() => {
    if (!openId) {
      shownIdRef.current = null;
      setShownId(null);
      setPhase("in");
      return undefined;
    }
    if (shownIdRef.current == null || shownIdRef.current === openId) {
      shownIdRef.current = openId;
      setShownId(openId);
      setPhase("in");
      return undefined;
    }
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduce) {
      shownIdRef.current = openId;
      setShownId(openId);
      setPhase("in");
      return undefined;
    }
    setPhase("out");
    const timer = window.setTimeout(() => {
      shownIdRef.current = openId;
      setShownId(openId);
      setPhase("in");
    }, FADE_MS);
    return () => window.clearTimeout(timer);
  }, [openId]);

  useLayoutEffect(() => {
    if (!desktop || !openId || (shownId || openId) === "suits") return undefined;
    const drawer = drawerRef.current;
    function align() {
      const suits = buttonRefs.current.suits;
      const panel = drawerRef.current;
      const wrap = menuRef.current;
      if (!suits || !panel || !wrap) return;
      const wrapBox = wrap.getBoundingClientRect();
      const suitsBox = suits.getBoundingClientRect();
      const left = Math.max(0, Math.round(suitsBox.left - wrapBox.left - COLUMN_PAD));
      const available = Math.max(0, Math.round(wrapBox.width - left));
      panel.style.left = `${left}px`;
      panel.style.maxWidth = `${Math.min(MENU_MAX_WIDTH, available)}px`;
    }
    align();
    window.addEventListener("resize", align);
    return () => {
      window.removeEventListener("resize", align);
      if (drawer) {
        drawer.style.left = "";
        drawer.style.maxWidth = "";
      }
    };
  }, [desktop, openId, shownId]);

  useEffect(() => {
    if (!desktop || !openId || shownId !== openId || phase !== "in" || !pendingFocus.current) return;
    drawerRef.current?.querySelector(".dept-panel button, .dept-panel a")?.focus();
    pendingFocus.current = false;
  }, [desktop, openId, shownId, phase]);

  useEffect(() => {
    if (!openId && !menuOpen) return undefined;
    function onPointerDown(event) {
      const path = event.composedPath();
      if (menuRef.current && path.includes(menuRef.current)) return;
      if (mobileNavRef.current && path.includes(mobileNavRef.current)) return;
      if (menuButtonRef.current && path.includes(menuButtonRef.current)) return;
      clearHover();
      setOpenId(null);
      setMenuOpen(false);
      setMobilePanel(null);
    }
    document.addEventListener("pointerdown", onPointerDown);
    return () => document.removeEventListener("pointerdown", onPointerDown);
  }, [openId, menuOpen]);

  useEffect(() => {
    if (!desktop || !openId) return undefined;
    const drawer = drawerRef.current;
    if (!drawer) return undefined;
    function onKey(event) {
      if (event.key === "Escape") {
        event.preventDefault();
        const id = openId;
        clearHover();
        setOpenId(null);
        buttonRefs.current[id]?.focus();
        return;
      }
      if (event.key !== "Tab") return;
      const items = focusableIn(drawer);
      if (!items.length) return;
      const root = drawer.getRootNode();
      const active = root instanceof ShadowRoot ? root.activeElement : document.activeElement;
      const first = items[0];
      const last = items[items.length - 1];
      if (!drawer.contains(active)) {
        event.preventDefault();
        (event.shiftKey ? last : first).focus();
        return;
      }
      if (event.shiftKey && active === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && active === last) {
        event.preventDefault();
        first.focus();
      }
    }
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [desktop, openId, shownId]);

  useEffect(() => {
    if (desktop || !menuOpen) return undefined;
    const nav = mobileNavRef.current;
    if (!nav) return undefined;
    function onKey(event) {
      if (event.key === "Escape") {
        event.preventDefault();
        if (mobilePanel) {
          restoreMobileFocus.current = mobilePanel;
          setMobilePanel(null);
        } else {
          setMenuOpen(false);
          menuButtonRef.current?.focus();
        }
        return;
      }
      if (event.key !== "Tab") return;
      const items = focusableIn(nav);
      if (!items.length) return;
      const root = nav.getRootNode();
      const active = root instanceof ShadowRoot ? root.activeElement : document.activeElement;
      const first = items[0];
      const last = items[items.length - 1];
      if (!nav.contains(active)) {
        event.preventDefault();
        (event.shiftKey ? last : first).focus();
        return;
      }
      if (event.shiftKey && active === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && active === last) {
        event.preventDefault();
        first.focus();
      }
    }
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [desktop, menuOpen, mobilePanel]);

  useEffect(() => {
    if (desktop || !mobilePanel) return;
    backRef.current?.focus();
  }, [desktop, mobilePanel]);

  useEffect(() => {
    if (mobilePanel || !restoreMobileFocus.current) return;
    const id = restoreMobileFocus.current;
    restoreMobileFocus.current = null;
    buttonRefs.current[id]?.focus();
  }, [mobilePanel]);

  function setL1Ref(id) {
    return (node) => {
      buttonRefs.current[id] = node;
    };
  }

  function onDesktopL1Click(event, id) {
    if (openId === id) {
      clearHover();
      setOpenId(null);
      return;
    }
    clearHover();
    pendingFocus.current = event.detail === 0;
    setOpenId(id);
  }

  function onL1Enter(id) {
    if (!desktop || !openId || openId === id) {
      if (openId === id) clearHover();
      return;
    }
    clearTimeout(hoverTimer.current);
    hoverTarget.current = id;
    hoverTimer.current = window.setTimeout(() => {
      if (hoverTarget.current === id) setOpenId(id);
    }, HOVER_MS);
  }

  function onL1Leave(id) {
    if (hoverTarget.current === id) clearHover();
  }

  function l1Class(item, open) {
    return [
      item.label === current ? "is-current" : "",
      item.label === "Sale" ? "is-sale" : "",
      open ? "is-open" : "",
    ].filter(Boolean).join(" ") || undefined;
  }

  const active = departmentById(shownId || openId);
  const mobileDepartment = departmentById(mobilePanel);

  return (
    <header className="site-header">
      <div className="promo">
        <p>
          <button type="button" className="promo-link" onClick={() => go("sale")}>
            Clearance up to 70% Off Original Prices | Shop Now &gt;
          </button>
        </p>
      </div>

      {desktop ? (
        <div className="header-desktop">
          <div className="header-utility">
            <button className="logo" type="button" aria-label="Men's Wearhouse home" onClick={() => go("home")}>
              <img src="/mw-logo.svg" alt="" />
            </button>
            <form className="header-search" role="search" onSubmit={(event) => event.preventDefault()}>
              <input
                type="search"
                value={search}
                onChange={(event) => onSearch(event.target.value)}
                placeholder="What are you looking for?"
                aria-label="Search"
              />
              <button type="submit" aria-label="Search">
                <img src="/icons/site/nav-search.svg" alt="" width="24" height="24" />
              </button>
            </form>
            <div className="header-links">
              <button type="button" className="text-link">
                <img src="/icons/site/nav-pin.svg" alt="" width="24" height="24" />
                Find a Store
              </button>
              {accountName ? (
                <a className="account-btn account-name" href="/myAccount">
                  <img src="/icons/site/nav-profile.svg" alt="" width="24" height="24" />
                  <span className="account-name-text">{accountLabel(accountName)}</span>
                  <img src="/icons/site/nav-chevron-down.svg" alt="" width="24" height="24" />
                </a>
              ) : (
                <button type="button" className="account-btn">
                  <img src="/icons/site/nav-profile.svg" alt="" width="24" height="24" />
                  Sign in
                  <img src="/icons/site/nav-chevron-down.svg" alt="" width="24" height="24" />
                </button>
              )}
              <button type="button" className="icon-btn bag-btn" aria-label="Bag">
                <img src="/icons/site/nav-bag.svg" alt="" width="24" height="24" />
              </button>
            </div>
          </div>
          <div className="primary-nav-wrap" ref={menuRef}>
            <nav className="primary-nav" aria-label="Primary">
              {DEPARTMENTS.map((item) => (
                <button
                  key={item.id}
                  ref={setL1Ref(item.id)}
                  type="button"
                  className={l1Class(item, openId === item.id)}
                  aria-expanded={openId === item.id}
                  aria-controls="dept-drawer"
                  onClick={(event) => onDesktopL1Click(event, item.id)}
                  onMouseEnter={() => onL1Enter(item.id)}
                  onMouseLeave={() => onL1Leave(item.id)}
                >
                  {item.id === "sale" && <img src="/icons/site/nav-sale-tag.svg" alt="" width="24" height="24" />}
                  {item.label}
                </button>
              ))}
            </nav>
            {openId && active && (
              <div
                className={`dept-drawer${active.id === "suits" ? " dept-drawer--full" : ""}`}
                id="dept-drawer"
                role="region"
                aria-label={active.label}
                ref={drawerRef}
              >
                <div className={`dept-panel${phase === "out" ? " is-out" : ""}`}>
                  <div className="dept-main">
                    {active.id === "suits" && (
                      <div className="dept-columns">
                        {SUITS_MENU.map((column) => (
                          <div key={column.title}>
                            <p className="dept-kicker">{column.title}</p>
                            <ul>
                              {column.links.map((link) => (
                                <li key={link}>
                                  <button type="button" className="dept-link" onClick={() => go("sale")}>{link}</button>
                                </li>
                              ))}
                            </ul>
                          </div>
                        ))}
                      </div>
                    )}
                    <div className="dept-footer">
                      <button type="button" className="dept-shopall" onClick={() => go(active.destination)}>
                        <span>{active.shopAll}</span>
                        <ArrowIcon />
                      </button>
                    </div>
                  </div>
                  {active.id === "suits" && (
                    <div className="dept-promos">
                      <CompactCard entrypoint="nav-mega" onActivate={openQuiz} />
                    </div>
                  )}
                </div>
              </div>
            )}
          </div>
        </div>
      ) : (
        <>
          <div className="header-bar header-bar-mobile">
            <button
              ref={menuButtonRef}
              type="button"
              className="icon-btn"
              aria-label={menuOpen ? "Close menu" : "Open menu"}
              aria-expanded={menuOpen}
              aria-controls="site-menu"
              onClick={() => {
                setMenuOpen((open) => !open);
                setMobilePanel(null);
              }}
            >
              <MenuIcon />
            </button>
            <button className="logo" type="button" aria-label="Men's Wearhouse home" onClick={() => go("home")}>
              <img src="/mw-logo.svg" alt="" />
            </button>
            <div className="header-icons">
              {accountName && (
                <a className="account-name" href="/myAccount">
                  <span className="account-name-text">{accountLabel(accountName)}</span>
                </a>
              )}
              <button
                type="button"
                className="icon-btn icon-search"
                aria-label="Search"
                aria-expanded={searchOpen}
                onClick={() => setSearchOpen((open) => !open)}
              >
                <SearchIcon />
              </button>
              <button type="button" className="icon-btn" aria-label="Bag">
                <BagIcon />
              </button>
            </div>
          </div>

          {menuOpen && (
            <>
              <div className="mobile-backdrop" onPointerDown={closeMenus} />
              <nav className="mobile-nav" id="site-menu" aria-label="Departments" ref={mobileNavRef}>
                <div hidden={mobileDepartment ? true : undefined}>
                  {DEPARTMENTS.map((item) => (
                    <button
                      key={item.id}
                      ref={setL1Ref(item.id)}
                      type="button"
                      className={l1Class(item, mobilePanel === item.id) ? `mobile-l1 ${l1Class(item, mobilePanel === item.id)}` : "mobile-l1"}
                      aria-expanded={mobilePanel === item.id}
                      aria-controls="mobile-dept-panel"
                      onClick={() => setMobilePanel(item.id)}
                    >
                      <span>{item.label}</span>
                      <ChevronIcon />
                    </button>
                  ))}
                  <MobileUtilities accountName={accountName} />
                </div>
                {mobileDepartment && (
                  <MobilePanel
                    department={mobileDepartment}
                    backRef={backRef}
                    onBack={() => {
                      restoreMobileFocus.current = mobileDepartment.id;
                      setMobilePanel(null);
                    }}
                    onGo={go}
                    onFindSuit={openQuiz}
                    accountName={accountName}
                  />
                )}
              </nav>
            </>
          )}

          {searchOpen && (
            <form className="search-form" role="search" onSubmit={(event) => event.preventDefault()}>
              <label className="search-field">
                <SearchIcon />
                <input
                  type="search"
                  value={search}
                  onChange={(event) => onSearch(event.target.value)}
                  placeholder="What are you looking for?"
                  aria-label="Search"
                  autoFocus
                />
              </label>
            </form>
          )}
        </>
      )}
    </header>
  );
}

function MobilePanel({ department, backRef, onBack, onGo, onFindSuit, accountName }) {
  const suits = department.id === "suits";
  return (
    <div className="mobile-panel" id="mobile-dept-panel" role="region" aria-label={department.label}>
      <div className="mobile-panel-head">
        <button ref={backRef} type="button" className="mobile-back" aria-label="Back to departments" onClick={onBack}>
          <ChevronLeftIcon />
        </button>
        <p className="mobile-panel-title">{department.label}</p>
        <button type="button" className="mobile-shopall" onClick={() => onGo(department.destination)}>
          {department.shopAll}
        </button>
      </div>
      {suits && SUITS_MENU.map((column) => (
        <div key={column.title} className="mobile-group">
          <p className="mobile-group-title">{column.title}</p>
          {column.links.map((link) => (
            <button key={link} type="button" className="dept-link" onClick={() => onGo("sale")}>{link}</button>
          ))}
        </div>
      ))}
      {suits && (
        <div className="mobile-finder">
          <CompactCard entrypoint="nav-mega" onActivate={onFindSuit} />
        </div>
      )}
      <MobileUtilities accountName={accountName} />
    </div>
  );
}

const ACCOUNT_LINKS = [
  { id: "account", label: "Sign In or Create an Account", icon: <img src="/icons/site/nav-profile.svg" alt="" width="24" height="24" /> },
  { id: "rewards", label: "Perfect Fit® Rewards", note: "Join to get free standard shipping, no minimum!", icon: <GiftIcon /> },
  { id: "saved", label: "Saved Items", icon: <HeartIcon /> },
  { id: "track", label: "Track my Order", icon: <TruckIcon /> },
  { id: "contact", label: "Contact Us", icon: <MailIcon /> },
];

function MobileUtilities({ accountName }) {
  return (
    <div className="mobile-utilities">
      {ACCOUNT_LINKS.map((item) => {
        const label = item.id === "account" && accountName ? accountLabel(accountName) : item.label;
        const content = (
          <>
            <span className="mobile-utility-icon" aria-hidden="true">{item.icon}</span>
            <span className="mobile-utility-text">
              {label}
              {item.note && <small>{item.note}</small>}
            </span>
          </>
        );
        return item.id === "account" && accountName ? (
          <a key={item.id} className="mobile-utility" href="/myAccount">{content}</a>
        ) : (
          <button key={item.id} type="button" className="mobile-utility">{content}</button>
        );
      })}
    </div>
  );
}

function GiftIcon() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <path d="M4.5 9.5h15v3h-15zM5.5 12.5h13V20h-13zM12 9.5V20M12 9.5S10.8 5 8.6 5C7 5 6.6 7.3 8.2 8.3c1.1.8 3.8 1.2 3.8 1.2zm0 0s1.2-4.5 3.4-4.5c1.6 0 2 2.3.4 3.3-1.1.8-3.8 1.2-3.8 1.2z" fill="none" stroke="#3A3A3A" strokeWidth="1" strokeLinejoin="round" />
    </svg>
  );
}

function HeartIcon() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <path d="M12 19.5s-7.5-4.4-7.5-9.6C4.5 7.4 6.4 5.5 8.7 5.5c1.5 0 2.7.8 3.3 2 .6-1.2 1.8-2 3.3-2 2.3 0 4.2 1.9 4.2 4.4 0 5.2-7.5 9.6-7.5 9.6z" fill="none" stroke="#3A3A3A" strokeWidth="1" strokeLinejoin="round" />
    </svg>
  );
}

function TruckIcon() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <path d="M3.5 7.5h10v9h-10zM13.5 10.5h4l3 3v3h-7z" fill="none" stroke="#3A3A3A" strokeWidth="1" strokeLinejoin="round" />
      <circle cx="7" cy="17.5" r="1.5" fill="#fff" stroke="#3A3A3A" strokeWidth="1" />
      <circle cx="17" cy="17.5" r="1.5" fill="#fff" stroke="#3A3A3A" strokeWidth="1" />
    </svg>
  );
}

function MailIcon() {
  return <img src="/icons/site/footer-email.svg" alt="" width="24" height="24" />;
}

function ArrowIcon() {
  return (
    <svg className="dept-arrow" viewBox="0 0 16 16" aria-hidden="true">
      <path d="M3 8h9M8.5 4.5 12 8l-3.5 3.5" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

function ChevronIcon() {
  return (
    <svg className="dept-chevron" viewBox="0 0 16 16" aria-hidden="true">
      <path d="m6 3.5 4.5 4.5L6 12.5" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

function ChevronLeftIcon() {
  return (
    <svg className="dept-chevron" viewBox="0 0 16 16" aria-hidden="true">
      <path d="M10 3.5 5.5 8 10 12.5" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

function MenuIcon() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <path d="M4 6h16M4 12h16M4 18h16" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
    </svg>
  );
}

function SearchIcon() {
  return (
    <svg className="search-icon" viewBox="0 0 24 24" aria-hidden="true">
      <circle cx="11" cy="11" r="7" fill="none" stroke="currentColor" strokeWidth="1.75" />
      <path d="M16.5 16.5 L20.5 20.5" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" />
    </svg>
  );
}

function BagIcon() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <path d="M6.5 8h11l-.7 12H7.2L6.5 8z" fill="none" stroke="currentColor" strokeWidth="1.4" />
      <path d="M9 8V6.8a3 3 0 0 1 6 0V8" fill="none" stroke="currentColor" strokeWidth="1.4" />
    </svg>
  );
}
