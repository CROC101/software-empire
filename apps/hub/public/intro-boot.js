// First-visit film, decided before first paint: home page, first visit ever in this browser (or ?intro), motion
// allowed, a browser that can draw it, no data saving, and not on the way to a section of the page.
// OrbitIntro (@empire/ui) takes over from the class and remembers the visit.
try {
  const asked = location.search.includes("intro");
  if (
    location.pathname === "/" &&
    (asked ||
      (!localStorage.getItem("em-intro-seen") &&
        !location.hash &&
        !navigator.connection?.saveData)) &&
    window.WebGL2RenderingContext &&
    !matchMedia("(prefers-reduced-motion: reduce)").matches
  )
    document.documentElement.classList.add("em-intro");
} catch {
  // storage blocked: skip the intro rather than risk showing it on every page
}
