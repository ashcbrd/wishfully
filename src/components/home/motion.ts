"use client";

import { useEffect, useSyncExternalStore, type RefObject } from "react";
import { followScroll, heroTimeline } from "./motion-timeline";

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

/** Native scrolling with a bounded visual follow-through. No wheel/touch interception. */
export function useLandingMotion(
  root: RefObject<HTMLDivElement | null>,
  stage: RefObject<HTMLElement | null>,
  reduced: boolean,
) {
  useEffect(() => {
    const element = root.current;
    const hero = stage.current;
    const pin = hero?.querySelector<HTMLElement>(".hero-pin");
    const copy = hero?.querySelector<HTMLElement>(".hero-copy");
    const stack = hero?.querySelector<HTMLElement>(".card-stack");
    const caption = hero?.querySelector<HTMLElement>(".art-caption");
    if (!element || !hero || !pin || !copy || !stack || !caption || reduced)
      return;

    let frame = 0;
    let previousTime = 0;
    let current = 0;
    let top = 0;
    let distance = 1;
    let pinHeight = 1;
    let disposed = false;
    const counters = new Set<number>();
    const setFlag = (name: string, value: boolean) => {
      if (element.getAttribute(name) !== String(value))
        element.setAttribute(name, String(value));
    };
    const targetProgress = () =>
      Math.max(0, Math.min(1, (window.scrollY - top) / distance));
    function render(progress: number) {
      const pose = heroTimeline(progress);
      pin!.style.setProperty("--expand", String(pose.expand));
      pin!.style.setProperty("--straighten", String(pose.straighten));
      pin!.style.setProperty("--copy-exit", String(pose.copyExit));
      pin!.style.setProperty("--scene", String(pose.scene));
      pin!.style.setProperty("--caption", String(pose.caption));
      const copyHidden = pose.copyExit > 0.995;
      const artworkVisible =
        pose.caption > 0.01 &&
        window.scrollY < top + distance + pinHeight - 160;
      setFlag("data-copy-hidden", copyHidden);
      setFlag("data-in-artwork", artworkVisible);
      copy!.inert = copyHidden;
      caption!.inert = !artworkVisible;
    }
    function tick(now: number) {
      frame = 0;
      const target = targetProgress();
      // Anchor jumps outside the stage should settle immediately, not animate offscreen.
      const outside =
        window.scrollY < top || window.scrollY > top + distance + pinHeight;
      current = outside
        ? target
        : followScroll(
            current,
            target,
            previousTime ? Math.min(64, now - previousTime) : 16.67,
          );
      previousTime = now;
      render(current);
      if (current !== target) frame = requestAnimationFrame(tick);
      else previousTime = 0;
    }
    const schedule = () => {
      if (!frame && !document.hidden) frame = requestAnimationFrame(tick);
    };
    function measure() {
      if (disposed) return;
      // Layout reads happen only on resize/content changes, never within the scroll loop.
      top = hero!.getBoundingClientRect().top + window.scrollY;
      pinHeight = pin!.offsetHeight;
      distance = Math.max(1, hero!.offsetHeight - pinHeight);
      pin!.style.setProperty("--stack-start", `${stack!.offsetTop}px`);
      current = targetProgress();
      render(current);
    }
    function visibility() {
      setFlag("data-document-hidden", document.hidden);
      if (document.hidden) {
        cancelAnimationFrame(frame);
        frame = 0;
        previousTime = 0;
      } else measure();
    }
    const revealObserver = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (!entry.isIntersecting) continue;
          const target = entry.target as HTMLElement;
          target.dataset.visible = "true";
          revealObserver.unobserve(target);
          const number = target.querySelector<HTMLElement>("[data-count]");
          if (!number) continue;
          const goal = Number(number.dataset.count);
          const start = performance.now();
          let counterFrame = 0;
          const count = (now: number) => {
            counters.delete(counterFrame);
            const progress = Math.min(1, (now - start) / 1100);
            number.textContent = String(
              Math.round(goal * (1 - (1 - progress) ** 3)),
            );
            if (progress < 1) {
              counterFrame = requestAnimationFrame(count);
              counters.add(counterFrame);
            }
          };
          counterFrame = requestAnimationFrame(count);
          counters.add(counterFrame);
        }
      },
      { threshold: 0.08, rootMargin: "0px 0px -4% 0px" },
    );
    const reveals = element.querySelectorAll<HTMLElement>("[data-reveal]");
    for (const item of reveals) {
      // Never flash already-visible server content to hidden during hydration/restoration.
      if (item.getBoundingClientRect().top < innerHeight)
        item.dataset.visible = "true";
      revealObserver.observe(item);
    }
    element.setAttribute("data-motion-ready", "true");
    const artObserver = new IntersectionObserver(
      (entries) => {
        for (const entry of entries)
          (entry.target as HTMLElement).dataset.artVisible = String(
            entry.isIntersecting,
          );
      },
      { rootMargin: "80px" },
    );
    element
      .querySelectorAll<HTMLElement>(".celebration-art")
      .forEach((art) => artObserver.observe(art));
    const resizeObserver = new ResizeObserver(measure);
    resizeObserver.observe(hero);
    resizeObserver.observe(copy);
    measure();
    visibility();
    void document.fonts.ready.then(measure);
    window.addEventListener("scroll", schedule, { passive: true });
    window.addEventListener("resize", measure);
    document.addEventListener("visibilitychange", visibility);
    return () => {
      disposed = true;
      revealObserver.disconnect();
      artObserver.disconnect();
      resizeObserver.disconnect();
      cancelAnimationFrame(frame);
      counters.forEach(cancelAnimationFrame);
      element
        .querySelectorAll<HTMLElement>("[data-count]")
        .forEach((number) => {
          number.textContent = number.dataset.count ?? "";
        });
      element
        .querySelectorAll<HTMLElement>("[data-art-visible]")
        .forEach((art) => art.removeAttribute("data-art-visible"));
      window.removeEventListener("scroll", schedule);
      window.removeEventListener("resize", measure);
      document.removeEventListener("visibilitychange", visibility);
      for (const name of [
        "data-motion-ready",
        "data-in-artwork",
        "data-copy-hidden",
        "data-document-hidden",
      ])
        element.removeAttribute(name);
      for (const name of [
        "--stack-start",
        "--expand",
        "--straighten",
        "--copy-exit",
        "--scene",
        "--caption",
      ])
        pin.style.removeProperty(name);
      copy.inert = false;
      caption.inert = false;
    };
  }, [root, stage, reduced]);
}
