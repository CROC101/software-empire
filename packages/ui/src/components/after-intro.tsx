/** Runs `start` now, or when the opening film (`em-intro` on <html>) is over: it needs every frame. */
export function afterIntro(start: () => void) {
  const html = document.documentElement;
  const run = () => {
    if (html.classList.contains("em-intro")) return;
    over.disconnect();
    start();
  };
  const over = new MutationObserver(run);
  over.observe(html, { attributes: true, attributeFilter: ["class"] });
  run();
  return () => over.disconnect();
}
