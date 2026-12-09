/** One-shot section entrances. The server-rendered page stays readable without this enhancement. */
export function observeReveals(root: HTMLElement) {
  const frames = new Set<number>();
  const observer = new IntersectionObserver(
    (entries) => {
      for (const entry of entries)
        if (entry.isIntersecting) reveal(entry.target as HTMLElement);
    },
    { threshold: 0.08, rootMargin: "0px 0px 4% 0px" },
  );

  function reveal(target: HTMLElement, instant = false) {
    const shown = target.dataset.visible === "true";
    target.dataset.visible = "true";
    if (instant && !shown) target.dataset.revealInstant = "true";
    observer.unobserve(target);
    if (shown || instant) return;
    const number = target.querySelector<HTMLElement>("[data-count]");
    if (!number) return;
    const goal = Number(number.dataset.count);
    const start = performance.now() + 180;
    let frame = 0;
    const count = (now: number) => {
      frames.delete(frame);
      const progress = Math.max(0, Math.min(1, (now - start) / 1100));
      number.textContent = String(Math.round(goal * (1 - (1 - progress) ** 3)));
      if (progress < 1) {
        frame = requestAnimationFrame(count);
        frames.add(frame);
      }
    };
    number.textContent = "0";
    frame = requestAnimationFrame(count);
    frames.add(frame);
  }

  for (const item of root.querySelectorAll<HTMLElement>("[data-reveal]")) {
    // Do not hide content that was already visible at hydration or scroll restoration.
    if (item.getBoundingClientRect().top < innerHeight) reveal(item, true);
    else observer.observe(item);
  }
  const focus = (event: FocusEvent) => {
    if (
      !(event.target instanceof HTMLElement) ||
      !event.target.matches(":focus-visible")
    )
      return;
    let target = event.target.closest<HTMLElement>("[data-reveal]");
    while (target && root.contains(target)) {
      reveal(target, true);
      target =
        target.parentElement?.closest<HTMLElement>("[data-reveal]") ?? null;
    }
  };
  root.addEventListener("focusin", focus);
  root.setAttribute("data-motion-ready", "true");

  return () => {
    observer.disconnect();
    frames.forEach(cancelAnimationFrame);
    root.removeEventListener("focusin", focus);
    root.removeAttribute("data-motion-ready");
    root.querySelectorAll<HTMLElement>("[data-count]").forEach((number) => {
      number.textContent = number.dataset.count ?? "";
    });
    root.querySelectorAll("[data-reveal-instant]").forEach((item) => {
      item.removeAttribute("data-reveal-instant");
    });
  };
}
