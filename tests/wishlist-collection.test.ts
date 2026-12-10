// @vitest-environment jsdom
import { act, createElement } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { WishlistCollection } from "../src/components/free-wishlist/collection";
import type { PublicGift } from "../src/domain/free-wishlist";

let root: Root;
let container: HTMLDivElement;
const item = {
  name: "Headphones",
  kind: "item",
  price: null,
  quantity: 1,
  variant: "",
  url: "",
  description: "",
  notes: "",
  image_id: "photo",
  payment_methods: [],
} as const;
const items: PublicGift[] = [
  { ...item, id: "one", payment_methods: [] },
  {
    ...item,
    kind: "cash",
    id: "two",
    name: "Travel fund",
    payment_methods: [],
  },
];
async function render(gifts = items) {
  await act(async () =>
    root.render(
      createElement(WishlistCollection, {
        items: gifts,
        layout: "gallery",
        showPrices: false,
        showGoals: false,
        preview: false,
      }),
    ),
  );
}
beforeEach(() => {
  vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true);
  container = document.createElement("div");
  document.body.append(container);
  root = createRoot(container);
});
afterEach(async () => {
  await act(async () => root.unmount());
  container.remove();
  vi.unstubAllGlobals();
});

it("filters to cash gifts and back without rendering hidden amounts", async () => {
  await render();
  const tabs = container.querySelectorAll<HTMLButtonElement>('[role="tab"]');
  expect(tabs[0].textContent).toBe("All wishes (2)");
  await act(async () => tabs[2].click());
  expect(container.querySelectorAll("article")).toHaveLength(1);
  expect(container.querySelector("article")?.textContent).toContain(
    "Travel fund",
  );
  expect(container.textContent).not.toContain("₱");
  await act(async () => tabs[0].click());
  expect(container.querySelectorAll("article")).toHaveLength(2);
});
it("supports arrow-key navigation with a labeled panel and focused selected tab", async () => {
  await render();
  const tabs = container.querySelectorAll<HTMLButtonElement>('[role="tab"]');
  await act(async () =>
    tabs[0].dispatchEvent(
      new KeyboardEvent("keydown", { key: "ArrowRight", bubbles: true }),
    ),
  );
  expect(document.activeElement).toBe(tabs[1]);
  expect(tabs[1].getAttribute("aria-selected")).toBe("true");
  expect(
    container
      .querySelector('[role="tabpanel"]')
      ?.getAttribute("aria-labelledby"),
  ).toBe(tabs[1].id);
  expect(container.querySelector("article")?.textContent).toContain(
    "Headphones",
  );
});
it("avoids redundant filters for a single gift type and gives an empty list a clear state", async () => {
  await render([items[0]]);
  expect(container.querySelector('[role="tablist"]')).toBeNull();
  expect(container.querySelectorAll("article")).toHaveLength(1);
  await render([]);
  expect(container.textContent).toContain("A little room for wishes.");
  expect(container.querySelectorAll("article")).toHaveLength(0);
});

it("lets a visitor change the gift layout without changing the selected category", async () => {
  await render();
  const tabs = container.querySelectorAll<HTMLButtonElement>('[role="tab"]');
  await act(async () => tabs[2].click());
  const list = container.querySelector<HTMLButtonElement>(
    '[aria-label="List view"]',
  )!;
  await act(async () => list.click());
  expect(list.getAttribute("aria-pressed")).toBe("true");
  expect(
    container.querySelector("[data-design]")?.getAttribute("data-layout"),
  ).toBe("list");
  expect(container.querySelectorAll("article")).toHaveLength(1);
  expect(container.querySelector("article")?.textContent).toContain(
    "Travel fund",
  );
});
