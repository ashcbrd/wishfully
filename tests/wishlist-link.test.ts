import { readdirSync, readFileSync } from "node:fs";
import { expect, it } from "vitest";
import {
  reservedWishlistLinks,
  wishlistLinkInput,
  wishlistPublicPath,
} from "@/domain/wishlist-link";

it("normalizes memorable names and rejects unsafe, ambiguous or reserved paths", () => {
  expect(wishlistLinkInput.parse("  Asther-Birthday23  ")).toBe(
    "asther-birthday23",
  );
  for (const name of [
    "ab",
    "a".repeat(31),
    "123-name",
    "-name",
    "name-",
    "a--b",
    "my name",
    "ast.her",
    "josé",
    "a/b",
    "%2F",
    "https://x.test",
    "_next",
    ...reservedWishlistLinks,
  ])
    expect(wishlistLinkInput.safeParse(name).success, name).toBe(false);
  expect(wishlistLinkInput.safeParse("a".repeat(30)).success).toBe(true);
});
it("reserves every existing top-level route in both application and database", () => {
  for (const entry of readdirSync("src/app", { withFileTypes: true })) {
    if (entry.isDirectory() && !entry.name.startsWith("["))
      expect(reservedWishlistLinks).toContain(entry.name);
  }
  const migration = readFileSync(
    "supabase/migrations/202612100006_custom_wishlist_links.sql",
    "utf8",
  );
  for (const name of reservedWishlistLinks)
    expect(migration).toContain("'" + name + "'");
});
it("uses the custom name for sharing and retains old paths without one", () => {
  expect(wishlistPublicPath({ slug: "old", custom_slug: "asther" })).toBe(
    "/asther",
  );
  expect(wishlistPublicPath({ slug: "old" })).toBe("/wishlists/old");
});
