/* MarketLatch progressive, accessible scroll-reveal motion.
 * Content remains visible when this file is unavailable, unsupported, or motion
 * is reduced. No checker/report behavior is changed.
 */
(() => {
  const prefersReducedMotion = window.matchMedia &&
    window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  if (prefersReducedMotion || !("IntersectionObserver" in window)) return;

  const targets = document.querySelectorAll(
    "main > .panel, main > .content-section, .check-item, " +
    ".comparison-card, .status-explainer article, .limit-card"
  );

  if (!targets.length) return;

  targets.forEach((element) => element.classList.add("motion-reveal"));
  document.documentElement.classList.add("motion-ready");

  const observer = new IntersectionObserver((entries, activeObserver) => {
    entries.forEach((entry) => {
      if (!entry.isIntersecting) return;
      entry.target.classList.add("is-visible");
      activeObserver.unobserve(entry.target);
    });
  }, {
    root: null,
    rootMargin: "0px 0px -36px 0px",
    threshold: 0.06
  });

  targets.forEach((element) => observer.observe(element));
})();
