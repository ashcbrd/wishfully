import { afterEach, expect, it, vi } from "vitest";
vi.mock("server-only", () => ({}));
import { pageMetadata, publicOrigin, searchEnabled } from "../src/server/seo";
import sitemap from "../src/app/sitemap";
import robots from "../src/app/robots";
afterEach(() => vi.unstubAllEnvs());

it("keeps indexing off without explicit approval and a valid HTTPS origin", () => {
  vi.stubEnv("SEARCH_INDEXING", "false");
  vi.stubEnv("APP_ORIGIN", "https://wishfully.example");
  expect(searchEnabled()).toBe(false);
  expect(sitemap()).toEqual([]);
  vi.stubEnv("SEARCH_INDEXING", "true");
  for (const origin of [
    "",
    "not a url",
    "http://example.com",
    "https://localhost",
    "https://127.0.0.1",
    "https://user:password@example.com",
    "https://example.com/path",
    "https://example.com?token=x",
  ]) {
    vi.stubEnv("APP_ORIGIN", origin);
    expect(publicOrigin()).toBeNull();
    expect(searchEnabled()).toBe(false);
  }
});

it("indexes only editorial pages and never personal or private routes", () => {
  vi.stubEnv("APP_ORIGIN", "https://wishfully.example");
  vi.stubEnv("SEARCH_INDEXING", "true");
  const pages = sitemap();
  expect(pages.length).toBeGreaterThan(1);
  for (const page of pages)
    expect(new URL(page.url).pathname).toMatch(/^\/$|^\/guides(?:\/[-a-z]+)?$/);
  expect(
    pageMetadata({
      title: "Home",
      description: "Wishlist",
      path: "/",
      marketing: true,
    }).robots,
  ).toEqual({ index: true, follow: true });
  for (const path of [
    "/wishlists/new",
    "/wishlists/" + "a".repeat(36),
    "/wishlists/edit/private-secret",
    "/account",
    "/admin",
    "//another.example/",
  ]) {
    const metadata = pageMetadata({
      title: "Page",
      description: "Description",
      path,
      marketing: true,
    });
    expect(metadata.robots).toEqual({ index: false, follow: false });
    if (!/^\/wishlists\/(?:new|[a-f0-9]{36})$/.test(path)) {
      expect(metadata.alternates).toBeUndefined();
      expect(metadata.openGraph).toBeUndefined();
    }
  }
  // Do not disallow crawling: a crawler must see the noindex response.
  expect(robots().rules).toEqual({ userAgent: "*", allow: "/" });
});

it("gives shareable wishlists social metadata without indexing their contents", () => {
  vi.stubEnv("APP_ORIGIN", "https://wishfully.example");
  vi.stubEnv("SEARCH_INDEXING", "true");
  const path = "/wishlists/" + "b".repeat(36);
  const metadata = pageMetadata({
    title: "Mia’s wishes",
    description: "Gift ideas",
    path,
    wishlistPreview: { title: "Mia’s wishes", theme: "ocean" },
  });
  expect(metadata.robots).toEqual({ index: false, follow: false });
  expect(metadata.openGraph).toMatchObject({
    title: "Mia’s wishes",
    url: "https://wishfully.example" + path,
    images: [
      {
        url: expect.stringMatching(
          new RegExp(
            `^https://wishfully\\.example${path}/share-image\\?v=[a-f0-9]{16}$`,
          ),
        ),
        alt: "Here’s my wishlist: Mia’s wishes",
      },
    ],
  });
  expect(metadata.alternates?.canonical).toBe(
    "https://wishfully.example" + path,
  );
});

it("versions personal images when the title or theme changes and preserves the homepage image", () => {
  vi.stubEnv("APP_ORIGIN", "https://wishfully.example");
  const options = {
    title: "Wishlist",
    description: "Gift ideas",
    path: "/wishlists/" + "c".repeat(36),
  };
  const original = { title: "José’s birthday 🎁", theme: "ocean" as const };
  const preview = (
    wishlistPreview: typeof original | { title: string; theme: "sage" },
  ) => JSON.stringify(pageMetadata({ ...options, wishlistPreview }).twitter);
  expect(preview(original)).toBe(preview({ ...original }));
  expect(preview(original)).not.toBe(
    preview({ ...original, title: "My new wishes" }),
  );
  expect(preview(original)).not.toBe(preview({ ...original, theme: "sage" }));
  expect(preview(original)).not.toContain(original.title);
  const homepage = pageMetadata({
    ...options,
    path: "/",
    wishlistPreview: original,
  });
  expect(homepage.openGraph).toMatchObject({
    images: [
      {
        url: "https://wishfully.example/share-image?v=20261210-unwrapped-v3",
        secureUrl:
          "https://wishfully.example/share-image?v=20261210-unwrapped-v3",
        type: "image/png",
        width: 1200,
        height: 630,
      },
    ],
  });
  expect(homepage.twitter).toMatchObject({
    images: ["https://wishfully.example/share-image?v=20261210-unwrapped-v3"],
  });
});

it("keeps custom links noindex with their own canonical URL and stable personalized image", () => {
  vi.stubEnv("APP_ORIGIN", "https://wishfully.example");
  const preview = {
    title: "Asther’s wishes",
    theme: "ocean" as const,
    slug: "a".repeat(36),
  };
  const meta = pageMetadata({
    title: preview.title,
    description: "Gift ideas",
    path: "/asther",
    wishlistPreview: preview,
  });
  expect(meta.alternates?.canonical).toBe("https://wishfully.example/asther");
  expect(meta.robots).toEqual({ index: false, follow: false });
  expect(meta.openGraph).toMatchObject({
    url: "https://wishfully.example/asther",
    images: [
      {
        url: expect.stringMatching(
          /^https:\/\/wishfully.example\/wishlists\/a{36}\/share-image\?v=/,
        ),
      },
    ],
  });
  for (const path of [
    "//evil.test",
    "/login",
    "/ast/her",
    "/Asther",
    "/asther ",
  ]) {
    expect(
      pageMetadata({
        title: "X",
        description: "X",
        path,
        wishlistPreview: preview,
      }).alternates,
    ).toBeUndefined();
  }
});
