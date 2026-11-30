export function MatchBadge({ badge, className = "" }) {
  if (!badge) return null;
  return <span className={`match-score is-${badge.tier}${className ? ` ${className}` : ""}`}>{badge.label}</span>;
}

function GreenCheck() {
  return (
    <svg className="match-tick-icon" width="14" height="14" viewBox="0 0 16 16" aria-hidden="true" focusable="false">
      <path d="M3.5 8.5 6.5 11.5 12.5 5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

// compact: product cards list only what matched, as a green check plus the
// area it relates to (Fit, Color, Budget...). The full reason stays readable
// to screen readers and on hover.
export function MatchChecks({ badge, id, compact = false }) {
  if (!badge?.checks?.length) return null;
  if (compact) {
    const passed = badge.checks.filter((check) => check.pass);
    if (!passed.length) return null;
    return (
      <ul className="match-ticks" id={id}>
        {passed.map((check) => (
          <li key={check.id} title={check.line}>
            <GreenCheck />
            <span aria-hidden="true">{check.id === "price" ? "Budget" : check.label}</span>
            <span className="visually-hidden">{`Matches ${check.label.toLowerCase()}: ${check.line}`}</span>
          </li>
        ))}
      </ul>
    );
  }
  return (
    <ul className="match-checks" id={id}>
      {badge.checks.map((check) => (
        <li className={check.pass ? "is-pass" : "is-miss"} key={check.id}>
          <span className="match-check-mark" aria-hidden="true">{check.pass ? "✓" : "–"}</span>
          <span className="visually-hidden">{check.pass ? "Matches: " : "Differs: "}</span>
          {check.line}
        </li>
      ))}
    </ul>
  );
}
