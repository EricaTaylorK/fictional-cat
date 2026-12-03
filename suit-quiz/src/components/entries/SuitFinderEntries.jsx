import { quizHref, trackEntryClick } from "./quizEntry.js";
import "./entries.css";

const COPY = {
  badge: "AI Style Expert",
  headline: "What’s the occasion? We’ll find the suit.",
  cta: "Find the suit",
};

function SuitFinderEntry({ variant, entrypoint, priority = false, onActivate }) {
  return (
    <a
      className={`sf-entry sf-entry--${variant}`}
      href={quizHref(entrypoint)}
      data-variant={variant}
      data-entrypoint={entrypoint}
      onClick={(event) => {
        trackEntryClick(entrypoint);
        if (!onActivate) return;
        event.preventDefault();
        onActivate(entrypoint);
      }}
    >
      <img
        className="sf-entry-art"
        src="/quiz/style-expert.svg"
        alt=""
        width="197"
        height="197"
        loading={priority ? "eager" : "lazy"}
        fetchPriority={priority ? "high" : "low"}
        decoding={priority ? "sync" : "async"}
      />
      <span className="sf-entry-copy">
        <span className="sf-entry-badge">
          <span className="sf-entry-mark" aria-hidden="true">
            M|W
          </span>
          {COPY.badge}
        </span>
        <span className="sf-entry-title">{COPY.headline}</span>
        <span className="sf-entry-lede">
          Answer a few quick questions and see your best matches. <strong>Under a minute.</strong>
        </span>
      </span>
      <span className="sf-entry-cta">
        {COPY.cta}
      </span>
    </a>
  );
}

export function CompactCard({ entrypoint, onActivate }) {
  return <SuitFinderEntry variant="card" entrypoint={entrypoint} onActivate={onActivate} />;
}

export function WideSlimBanner({ entrypoint, onActivate }) {
  return <SuitFinderEntry variant="slim" entrypoint={entrypoint} onActivate={onActivate} />;
}

export function LargeHeroBanner({ entrypoint, priority = false, onActivate }) {
  return <SuitFinderEntry variant="hero" entrypoint={entrypoint} priority={priority} onActivate={onActivate} />;
}
