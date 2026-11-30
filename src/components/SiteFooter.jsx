import { useState } from "react";
import "../site-footer.css";

const COLUMNS = [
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

const SOCIAL = [
  { label: "X", icon: "social-x" },
  { label: "Facebook", icon: "social-facebook" },
  { label: "Instagram", icon: "social-instagram" },
  { label: "YouTube", icon: "social-youtube" },
  { label: "Pinterest", icon: "social-pinterest" },
  { label: "TikTok", icon: "social-tiktok" },
];

const LEGAL = ["Mobile Terms", "Privacy & Security Policy", "Do Not Sell Or Share My Personal Information", "Terms of Use", "CA Transparency in Supply Chains Act"];

const ICON = "/icons/site";

export default function SiteFooter() {
  const [joined, setJoined] = useState(false);

  return (
    <footer className="site-footer">
      <div className="footer-referral">
        <div className="footer-referral-inner">
          <h2>Give $20, Get $20!</h2>
          <p>
            Give friends $20 off their first order,
            <br />
            and you’ll get $20 when they make a purchase!
          </p>
          <button type="button">Refer a friend</button>
        </div>
      </div>

      <div className="footer-main">
        <div className="footer-links">
          {COLUMNS.map((column) => (
            <div key={column.title} className="footer-col">
              <p className="footer-col-title">{column.title}</p>
              <ul>
                {column.links.map((link) => (
                  <li key={link}>
                    <a href="#footer">{link}</a>
                  </li>
                ))}
              </ul>
            </div>
          ))}
          <div className="footer-col">
            <p className="footer-col-title">Follow</p>
            <ul>
              {SOCIAL.map((item) => (
                <li key={item.label}>
                  <a href="#footer" className="footer-social">
                    <img
                      src={`${ICON}/${item.icon}.svg`}
                      alt=""
                      width="16"
                      height="16"
                      className={item.icon === "social-x" ? "is-x" : undefined}
                    />
                    {item.label}
                  </a>
                </li>
              ))}
            </ul>
          </div>
          <form
            className="footer-optin"
            onSubmit={(event) => {
              event.preventDefault();
              setJoined(true);
            }}
          >
            <p className="footer-col-title">Be the first to know about new arrivals, promotions and more</p>
            <label className="footer-field">
              <img src={`${ICON}/footer-email.svg`} alt="" width="24" height="24" />
              <span className="visually-hidden">Email address</span>
              <input type="email" placeholder="Email Address" />
            </label>
            <label className="footer-field">
              <img src={`${ICON}/footer-phone.svg`} alt="" width="24" height="24" />
              <span className="visually-hidden">Phone number</span>
              <input type="tel" placeholder="Phone Number" />
            </label>
            <p className="footer-texts">
              <img src={`${ICON}/footer-curved-arrow.svg`} alt="" width="24" height="24" />
              <span>
                {joined ? "You're on the list! " : "Sign up for texts and get $20 Off $100+ instantly! "}
                <a href="#footer">*Terms Apply</a>
              </span>
            </p>
            <button type="submit" className="visually-hidden">Sign up</button>
          </form>
        </div>

        <div className="footer-legal-row">
          {LEGAL.map((item) => (
            <span key={item} className="footer-legal-item">
              <a
                href="#footer"
                className={
                  item.startsWith("Privacy") ? "is-strong" : item.startsWith("Do Not Sell") ? "is-underlined" : undefined
                }
              >
                {item}
              </a>
              <span className="footer-dot" aria-hidden="true">·</span>
            </span>
          ))}
          <span className="footer-legal-item footer-a11y">
            <a href="#footer">Accessibility Standards</a>
            <span className="footer-a11y-icons" aria-hidden="true">
              <img src={`${ICON}/footer-physical-access.svg`} alt="" width="24" height="24" />
              <img src={`${ICON}/footer-control-access.svg`} alt="" width="24" height="24" />
              <span className="footer-a11y-digital">
                <img src={`${ICON}/footer-digital-access.svg`} alt="" width="12" height="16" />
              </span>
            </span>
          </span>
        </div>

        <div className="footer-bottom">
          <p>© 2000-2026 The Men's Wearhouse, LLC. All Rights Reserved.</p>
          <img src={`${ICON}/norton-secured.png`} alt="GeoTrust secured, powered by DigiCert" width="84" height="44" />
        </div>
      </div>
    </footer>
  );
}
