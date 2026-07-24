import { useEffect } from "react";
import { useLocation } from "react-router-dom";

// ─────────────────────────────────────────────────────────────
// React Router does not reset scroll position between route
// changes by default (unlike a traditional multi-page site).
// Without this, navigating to /courses from partway down the
// Home page keeps the previous scroll offset, which can make a
// freshly-loaded page look empty/broken (e.g. landing on just the
// footer) even once the route itself renders correctly.
// ─────────────────────────────────────────────────────────────
function ScrollToTop() {
  const { pathname } = useLocation();

  useEffect(() => {
    window.scrollTo(0, 0);
  }, [pathname]);

  return null;
}

export default ScrollToTop;