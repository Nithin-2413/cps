(() => {
  const mark = document.querySelector(".flight-logo");
  const shine = mark.querySelector("#gleam");
  const fill = mark.querySelector("#silver");
  const motion = typeof reduced !== "undefined" ? reduced : matchMedia("(prefers-reduced-motion: reduce)");
  let frame, position, target;
  function paint() {
    const delta = target - position;
    position = Math.abs(delta) < .4 ? target : position + delta * .075;
    shine.setAttribute("cx", position);
    fill.setAttribute("cx", position);
    frame = position === target ? 0 : requestAnimationFrame(paint);
  }
  function measure() {
    const box = mark.getBoundingClientRect();
    // Begin before the first letter crosses the viewport edge.
    const start = box.top - Math.min(innerHeight * .1, 85);
    const distance = mark.closest("footer").getBoundingClientRect().bottom - start;
    const progress = Math.min(1, Math.max(0, (innerHeight - start) / distance));
    target = motion.matches ? 1050 : Math.min(1190, progress * 1350 - 160);
    if (position == null || motion.matches) position = target;
    if (!frame) paint();
  }
  const observer = new IntersectionObserver(([entry]) => {
    if (entry.isIntersecting) {
      measure();
      window.addEventListener("scroll", measure, { passive:true });
    } else {
      window.removeEventListener("scroll", measure);
      cancelAnimationFrame(frame);
      frame = 0;
      position = null;
    }
  }, {rootMargin:"150px"});
  observer.observe(mark);
  window.addEventListener("resize", measure);
  motion.addEventListener("change", measure);
})();
