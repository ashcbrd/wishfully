"use client";

import { useEffect, useSyncExternalStore, type RefObject } from "react";

const query = "(prefers-reduced-motion: reduce)";
function subscribe(update: () => void) {
  const media = matchMedia(query);
  media.addEventListener("change", update);
  return () => media.removeEventListener("change", update);
}
export function useReducedMotion() {
  return useSyncExternalStore(
    subscribe,
    () => matchMedia(query).matches,
    () => true,
  );
}

/** Presentation only: native scrolling, one scheduled frame, no scroll interception. */
export function useLandingMotion(
  root: RefObject<HTMLDivElement | null>,
  stage: RefObject<HTMLElement | null>,
  reduced: boolean,
) {
  useEffect(() => {
    const element = root.current;
    const hero = stage.current;
    if (!element || !hero || reduced) return;
    let frame = 0;
    const counters = new Set<number>();
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (!entry.isIntersecting) continue;
          const target = entry.target as HTMLElement;
          target.dataset.visible = "true";
          observer.unobserve(target);
          const number = target.querySelector<HTMLElement>("[data-count]");
          if (!number) continue;
          const goal = Number(number.dataset.count);
          const start = performance.now();
          let counterFrame = 0;
          const tick = (now: number) => {
            counters.delete(counterFrame);
            const progress = Math.min(1, (now - start) / 850);
            number.textContent = String(
              Math.round(goal * (1 - (1 - progress) ** 3)),
            );
            if (progress < 1) {
              counterFrame = requestAnimationFrame(tick);
              counters.add(counterFrame);
            }
          };
          counterFrame = requestAnimationFrame(tick);
          counters.add(counterFrame);
        }
      },
      { threshold: 0.12 },
    );
    element
      .querySelectorAll<HTMLElement>("[data-reveal]")
      .forEach((item) => observer.observe(item));
    element.setAttribute("data-motion-ready", "true");
    function update() {
      frame = 0;
      const bounds = hero!.getBoundingClientRect();
      const progress = Math.max(
        0,
        Math.min(1, -bounds.top / Math.max(1, bounds.height - innerHeight)),
      );
      element!.style.setProperty("--progress", progress.toFixed(4));
      element!.style.setProperty(
        "--expand",
        Math.min(1, progress / 0.48).toFixed(4),
      );
      element!.setAttribute("data-copy-hidden", String(progress > 0.19));
      element!.setAttribute(
        "data-in-artwork",
        String(progress > 0.43 && bounds.bottom > 90),
      );
    }
    const schedule = () => {
      if (!frame) frame = requestAnimationFrame(update);
    };
    update();
    window.addEventListener("scroll", schedule, { passive: true });
    window.addEventListener("resize", schedule);
    return () => {
      observer.disconnect();
      cancelAnimationFrame(frame);
      counters.forEach(cancelAnimationFrame);
      element
        .querySelectorAll<HTMLElement>("[data-count]")
        .forEach((number) => {
          number.textContent = number.dataset.count ?? "";
        });
      window.removeEventListener("scroll", schedule);
      window.removeEventListener("resize", schedule);
      element.removeAttribute("data-motion-ready");
      element.removeAttribute("data-in-artwork");
      element.removeAttribute("data-copy-hidden");
      element.style.removeProperty("--progress");
      element.style.removeProperty("--expand");
    };
  }, [root, stage, reduced]);
}
