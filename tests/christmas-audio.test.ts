// @vitest-environment jsdom
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { act, createElement } from "react";
import { createRoot, type Root } from "react-dom/client";
import { ChristmasEffects } from "../src/components/free-wishlist/christmas-effects";
let root: Root;
let container: HTMLDivElement;
let play: ReturnType<typeof vi.spyOn>;
let pause: ReturnType<typeof vi.spyOn>;
beforeEach(() => {
  vi.useFakeTimers();
  vi.setSystemTime(new Date("2026-12-13T10:00:00+08:00"));
  Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true });
  vi.stubGlobal("matchMedia", () => ({
    matches: false,
    addEventListener: vi.fn(),
    removeEventListener: vi.fn(),
  }));
  Object.defineProperty(document, "hidden", {
    configurable: true,
    value: false,
  });
  play = vi
    .spyOn(HTMLMediaElement.prototype, "play")
    .mockImplementation(function (this: HTMLMediaElement) {
      this.dispatchEvent(new Event("play"));
      return Promise.resolve();
    });
  pause = vi
    .spyOn(HTMLMediaElement.prototype, "pause")
    .mockImplementation(function (this: HTMLMediaElement) {
      this.dispatchEvent(new Event("pause"));
    });
  container = document.createElement("div");
  document.body.append(container);
  root = createRoot(container);
});
afterEach(async () => {
  await act(() => root.unmount());
  container.remove();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
  vi.useRealTimers();
});
it("starts quiet Christmas audio on opening and stops it when leaving", async () => {
  await act(() => root.render(createElement(ChristmasEffects)));
  expect(play).toHaveBeenCalledTimes(1);
  expect(container.querySelector("audio")?.volume).toBe(0.25);
  expect(container.querySelector("button")?.textContent).toContain(
    "Pause Christmas music",
  );
  await act(() => root.unmount());
  expect(pause).toHaveBeenCalled();
});
it("keeps Play available when autoplay is blocked and supports manual playback and pause", async () => {
  play.mockRejectedValueOnce(new DOMException("Blocked", "NotAllowedError"));
  await act(() => root.render(createElement(ChristmasEffects)));
  const button = container.querySelector("button")!;
  expect(button.textContent).toContain("Play Christmas music");
  await act(() => button.click());
  expect(button.textContent).toContain("Pause Christmas music");
  await act(() => button.click());
  expect(button.textContent).toContain("Play Christmas music");
});
it("does not autoplay hidden or expired themes", async () => {
  Object.defineProperty(document, "hidden", {
    configurable: true,
    value: true,
  });
  await act(() => root.render(createElement(ChristmasEffects)));
  expect(play).not.toHaveBeenCalled();
  await act(() => root.unmount());
  root = createRoot(container);
  Object.defineProperty(document, "hidden", {
    configurable: true,
    value: false,
  });
  vi.setSystemTime(new Date("2027-01-08T10:00:00+08:00"));
  await act(() => root.render(createElement(ChristmasEffects)));
  expect(play).not.toHaveBeenCalled();
});
