import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { expect, it } from "vitest";
import { CustomLinkForm } from "../src/components/free-wishlist/custom-link-form";

it("prevents an unhydrated custom-link form from submitting a native GET", () => {
  const html = renderToStaticMarkup(
    createElement(CustomLinkForm, {
      host: "wishfully.me",
      action: async () => ({}),
    }),
  );
  expect(html).toMatch(
    /<input(?=[^>]*name="custom_slug")(?=[^>]*disabled="")[^>]*>/,
  );
  expect(html).toMatch(/<button[^>]*type="submit"[^>]*disabled=""/);
  expect(html).toContain("You can choose this link only once.");
});
