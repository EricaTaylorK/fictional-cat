import { useEffect, useRef } from "react";
import { createRoot } from "react-dom/client";
import FilterSheet from "../../../src/components/FilterSheet.jsx";
import pgpCss from "../../../src/style.css?inline";

// The site's real filter sheet, rendered in a shadow root so the PGP styles
// (.option, .options, …) don't collide with the quiz's own class names.
// Same approach as ProductGridEntry.
export default function FilterSheetEntry(props) {
  const hostRef = useRef(null);
  const rootRef = useRef(null);

  useEffect(() => {
    const host = hostRef.current;
    const shadow = host.shadowRoot ?? host.attachShadow({ mode: "open" });
    const sheet = new CSSStyleSheet();
    // The sheet's fonts and colors come from the site's :root tokens.
    sheet.replaceSync(`${pgpCss.replaceAll(":root", ":host")}\n:host { font-family: var(--font-roboto, Roboto, sans-serif); color: #232323; }`);
    shadow.adoptedStyleSheets = [sheet];
    const mount = document.createElement("div");
    shadow.appendChild(mount);
    rootRef.current = createRoot(mount);
    return () => {
      const root = rootRef.current;
      rootRef.current = null;
      // Unmount after the current render finishes.
      queueMicrotask(() => {
        root.unmount();
        mount.remove();
      });
    };
  }, []);

  useEffect(() => {
    rootRef.current?.render(<FilterSheet {...props} />);
  });

  return <div className="rpgp-filter-host" ref={hostRef} />;
}
