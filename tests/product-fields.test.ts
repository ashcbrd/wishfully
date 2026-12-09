// @vitest-environment jsdom
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { act, createElement } from "react";
import { createRoot, type Root } from "react-dom/client";
import { WishlistProductFields } from "../src/components/free-wishlist/product-fields";
import { FormSurface } from "../src/components/controls/form-surface";

let root: Root;
let container: HTMLDivElement;
const requests: { resolve: (response: Response) => void }[] = [];
const access = { token: "a".repeat(64) };
const product = {
  provider: "Shopee",
  name: "Imported headphones",
  price: "1499.00",
  image: "data:image/webp;base64,dGVzdA==",
};
function input(name: string) {
  return container.querySelector<HTMLInputElement>(`input[name="${name}"]`)!;
}
async function fill(name: string, value: string) {
  await act(async () => {
    const field = input(name);
    Object.getOwnPropertyDescriptor(
      HTMLInputElement.prototype,
      "value",
    )!.set!.call(field, value);
    field.dispatchEvent(new Event("input", { bubbles: true }));
  });
}
async function importLink(link = "https://shopee.ph/product/1/2") {
  await fill("url", link);
  await act(async () => {
    await vi.advanceTimersByTimeAsync(650);
  });
}
async function respond(index: number, body: unknown) {
  await act(async () => {
    requests[index]!.resolve({ ok: true, json: async () => body } as Response);
  });
}
beforeEach(async () => {
  vi.useFakeTimers();
  vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true);
  vi.stubGlobal(
    "fetch",
    vi.fn(() => new Promise<Response>((resolve) => requests.push({ resolve }))),
  );
  requests.length = 0;
  container = document.createElement("div");
  document.body.append(container);
  root = createRoot(container);
  await act(async () => {
    root.render(
      createElement(
        "form",
        {},
        createElement(WishlistProductFields, { access, cash: false }),
      ),
    );
  });
});
afterEach(async () => {
  await act(async () => root.unmount());
  container.remove();
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

it("fills all three fields while allowing subsequent name, price and image changes", async () => {
  await importLink();
  await respond(0, { product });
  expect(input("name").value).toBe(product.name);
  expect(input("price").value).toBe(product.price);
  expect(input("imported_image").value).toBe(product.image);
  await fill("name", "My headphones");
  await fill("price", "1200");
  await act(async () =>
    container.querySelector<HTMLButtonElement>("figure button")!.click(),
  );
  expect(input("name").value).toBe("My headphones");
  expect(input("price").value).toBe("1200");
  expect(input("imported_image").value).toBe("");
});

it("keeps controlled text after recovering from an empty-form validation error", async () => {
  HTMLElement.prototype.scrollIntoView = vi.fn();
  await act(async () =>
    root.render(
      createElement(
        FormSurface,
        {},
        createElement(WishlistProductFields, { access, cash: false }),
      ),
    ),
  );
  await act(async () =>
    container
      .querySelector("form")!
      .dispatchEvent(new Event("submit", { bubbles: true, cancelable: true })),
  );
  await fill("name", "A thoughtful gift");
  await fill("url", "example.com/gift");
  await fill("price", "1299.50");
  expect(input("name").value).toBe("A thoughtful gift");
  expect(input("url").value).toBe("example.com/gift");
});

it("preserves manual input typed before and during a request", async () => {
  await fill("name", "My chosen name");
  await importLink();
  await fill("price", "99");
  await respond(0, { product });
  expect(input("name").value).toBe("My chosen name");
  expect(input("price").value).toBe("99");
});

it("allows a blank budget and preserves an intentionally cleared amount during autofill", async () => {
  expect(input("price").required).toBe(false);
  expect(input("price").value).toBe("");
  await fill("price", "1200");
  await importLink();
  await fill("price", "");
  await respond(0, { product });
  expect(input("price").value).toBe("");
  expect(input("name").value).toBe(product.name);
});

it("ignores an older response after the link changes", async () => {
  await importLink();
  await importLink("https://www.lazada.com.ph/products/gift-i123.html");
  await respond(1, { product: { ...product, name: "New product" } });
  await respond(0, { product });
  expect(input("name").value).toBe("New product");
});

it("manual mode cancels pending work and permits future links without fetching", async () => {
  await importLink();
  await act(async () =>
    container
      .querySelector<HTMLInputElement>('input[type="checkbox"]')!
      .click(),
  );
  await respond(0, { product });
  await importLink("https://vt.tiktok.com/example");
  expect(requests).toHaveLength(1);
  expect(input("name").value).toBe("");
});

it("failed imports keep fields editable and reset stops late autofill", async () => {
  await importLink();
  await respond(0, { message: "Enter details manually." });
  expect(container.textContent).toContain("Enter details manually.");
  await fill("name", "Manual gift");
  await fill("price", "400");
  expect(input("price").value).toBe("400");
  await importLink("https://vt.tiktok.com/example");
  await act(async () => container.querySelector("form")!.reset());
  await respond(1, { product });
  expect(input("name").value).toBe("");
  expect(input("imported_image").value).toBe("");
});

it("submission before the debounce expires cancels the queued fetch", async () => {
  await fill("url", "https://shopee.ph/product/1/2");
  await act(async () =>
    container
      .querySelector("form")!
      .dispatchEvent(new Event("submit", { bubbles: true, cancelable: true })),
  );
  await act(async () => {
    await vi.advanceTimersByTimeAsync(700);
  });
  expect(requests).toHaveLength(0);
  expect(container.textContent).not.toContain("Looking for product details");
});

it("restores imported photos and manual mode after a server-rejected form submission", async () => {
  await importLink();
  await respond(0, { product });
  await act(async () => input("product_autofill").click());
  const form = container.querySelector("form")!;
  const submitted = new FormData(form);
  await act(async () => form.reset());
  await act(async () => {
    for (const name of ["name", "price", "url", "imported_image"])
      input(name).value = String(submitted.get(name) ?? "");
    input("product_autofill").checked = submitted.has("product_autofill");
    form.dispatchEvent(new Event("wishfully:restore"));
  });
  await fill("price", "1100");
  expect(input("name").value).toBe(product.name);
  expect(input("imported_image").value).toBe(product.image);
  expect(input("product_autofill").checked).toBe(false);
});

it("restores a cash gift despite its separate empty store-link field", async () => {
  await act(async () =>
    root.render(
      createElement(
        "form",
        {},
        createElement(WishlistProductFields, { access, cash: true }),
      ),
    ),
  );
  await act(async () => {
    input("name").value = "Travel fund";
    input("price").value = "";
    container
      .querySelector("form")!
      .dispatchEvent(new Event("wishfully:restore"));
  });
  await fill("price", "2000");
  expect(input("name").value).toBe("Travel fund");
});
