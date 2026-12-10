"use client";

import { useEffect, useSyncExternalStore, type RefObject } from "react";
import { followScroll, heroTimeline } from "./motion-timeline";
import { observeReveals } from "./reveals";
import { observeLoops } from "./loops";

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
    if (!element || !hero || !pin || !copy || !stack || !caption) return;
    if (reduced) {
      // The mobile action bar follows the static hero when motion is disabled.
      const observer = new IntersectionObserver(
        ([entry]) => {
          element.dataset.copyHidden = String(
            entry.boundingClientRect.bottom <= 80,
          );
        },
        { rootMargin: "-80px 0px 0px" },
      );
      observer.observe(copy);
      return () => {
        observer.disconnect();
        element.removeAttribute("data-copy-hidden");
      };
    }

    let frame = 0;
    let previousTime = 0;
    let current = 0;
    let top = 0;
    let distance = 1;
    let pinHeight = 1;
    let stackStart = 0;
    let headerHeight = 0;
    let logoTop = 0;
    let logoHeight = 0;
    let disposed = false;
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
      // Blend before the artwork reaches the header, independently of caption timing.
      const artworkTop = stackStart * (1 - pose.expand);
      const entry = Math.max(
        0,
        Math.min(1, (headerHeight + 140 - artworkTop) / 120),
      );
      const exit = Math.max(
        0,
        Math.min(
          1,
          (top + distance + pinHeight - headerHeight - window.scrollY) / 100,
        ),
      );
      element!.style.setProperty("--header-art", String(entry * exit));
      // Two text layers meet exactly at the artwork edge, avoiding an unreadable colour blend.
      const stageExit = Math.max(0, window.scrollY - top - distance);
      element!.style.setProperty(
        "--logo-clip-top",
        `${Math.max(0, Math.min(logoHeight, artworkTop - stageExit - logoTop))}px`,
      );
      element!.style.setProperty(
        "--logo-clip-bottom",
        `${Math.max(0, Math.min(logoHeight, logoTop + logoHeight - pinHeight + stageExit))}px`,
      );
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
      stackStart = stack!.offsetTop;
      headerHeight =
        element!.querySelector<HTMLElement>(".site-header")?.offsetHeight ?? 0;
      const logo = element!.querySelector<HTMLElement>(
        ".site-header .wordmark",
      );
      logoTop = logo?.offsetTop ?? 0;
      logoHeight = logo?.offsetHeight ?? 0;
      pin!.style.setProperty("--stack-start", `${stackStart}px`);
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
    const stopReveals = observeReveals(element);
    const stopLoops = observeLoops(element);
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
      stopReveals();
      stopLoops();
      artObserver.disconnect();
      resizeObserver.disconnect();
      cancelAnimationFrame(frame);
      element
        .querySelectorAll<HTMLElement>("[data-art-visible]")
        .forEach((art) => art.removeAttribute("data-art-visible"));
      window.removeEventListener("scroll", schedule);
      window.removeEventListener("resize", measure);
      document.removeEventListener("visibilitychange", visibility);
      for (const name of [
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
      element.style.removeProperty("--header-art");
      element.style.removeProperty("--logo-clip-top");
      element.style.removeProperty("--logo-clip-bottom");
    };
  }, [root, stage, reduced]);
}
