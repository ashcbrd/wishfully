import { describe, expect, it, vi, beforeEach } from "vitest";
import {
  designReturnPath,
  isFreeStoryDesign,
  isFreeWishlistDesign,
} from "../src/domain/design-access";
import { storyDesigns } from "../src/domain/story-designs";
import { freeStoryLayouts } from "../src/components/free-wishlist/story-free-layouts";
import { wishlistCoverIds } from "../src/domain/wishlist-appearance";
const mocks = vi.hoisted(() => ({
  account: vi.fn(),
  access: vi.fn(),
  read: vi.fn(),
  render: vi.fn(),
  preview: vi.fn(),
  limit: vi.fn(),
  consume: vi.fn(),
}));
vi.mock("server-only", () => ({}));
vi.mock("@/server/design-entitlements", () => ({
  designEntitlements: mocks.access,
}));
vi.mock("@/server/config", () => ({ origin: () => "https://example.test" }));
vi.mock("@/server/free-wishlists", () => ({
  wishlistAccount: mocks.account,
  readFreeWishlist: mocks.read,
}));
vi.mock("@/server/service", () => ({
  limit: mocks.limit,
  consumeLimit: mocks.consume,
}));
vi.mock("@/graphics/story-export", () => ({
  renderStoryExport: mocks.render,
  renderStoryPreview: mocks.preview,
}));
import { ActionError } from "../src/server/result";
import { POST } from "../src/app/api/wishlist-story/[slug]/route";
const slug = "a".repeat(36);
const valid = {
  design: "letter",
  theme: "ocean",
  text: { label: "For you", headline: "", note: "A little hint" },
};
const invoke = (
  body: unknown = valid,
  origin = "https://example.test",
  preview = false,
) =>
  POST(
    new Request(
      "https://example.test/api/wishlist-story/" +
        slug +
        (preview ? "?preview=1" : ""),
      {
        method: "POST",
        headers: { origin, "content-type": "application/json" },
        body: JSON.stringify(body),
      },
    ),
    { params: Promise.resolve({ slug }) },
  );
beforeEach(() => {
  vi.clearAllMocks();
  mocks.access.mockResolvedValue({ referrals: 0, unlocked: [] });
  mocks.account.mockResolvedValue({ id: "verified-user" });
  mocks.read.mockResolvedValue({ slug, title: "Saved wishlist title" });
  mocks.render.mockResolvedValue(Buffer.from("png"));
  mocks.preview.mockResolvedValue(Buffer.from("preview"));
});

describe("personalized guest Story previews", () => {
  it("renders the guest's text and colors without granting a full export", async () => {
    mocks.account.mockResolvedValue(null);
    const response = await invoke(
      { ...valid, text: { ...valid.text, headline: " My birthday wishes " } },
      undefined,
      true,
    );
    expect(response.status).toBe(200);
    expect(response.headers.get("cache-control")).toBe("private, no-store");
    expect(response.headers.get("content-disposition")).toContain(
      "preview.png",
    );
    expect(mocks.preview).toHaveBeenCalledWith(
      "letter",
      { ...valid.text, headline: "My birthday wishes" },
      "ocean",
    );
    expect(mocks.limit).toHaveBeenCalledWith("story-preview", 120, 300);
    expect(mocks.account).not.toHaveBeenCalled();
    expect(mocks.render).not.toHaveBeenCalled();
    expect((await invoke()).status).toBe(401);
  });
  it("uses the saved title when the guest leaves the headline blank", async () => {
    expect((await invoke(valid, undefined, true)).status).toBe(200);
    expect(mocks.preview).toHaveBeenCalledWith(
      "letter",
      { ...valid.text, headline: "Saved wishlist title" },
      "ocean",
    );
  });
  it.each([
    { ...valid, width: 1080 },
    { ...valid, watermark: false },
    { ...valid, qr: "https://attacker.test" },
    { ...valid, text: { ...valid.text, headline: "W".repeat(121) } },
  ])("rejects preview settings that could bypass its limits", async (body) => {
    expect((await invoke(body, undefined, true)).status).toBe(400);
    expect(mocks.preview).not.toHaveBeenCalled();
    expect(mocks.render).not.toHaveBeenCalled();
  });
  it("rejects cross-origin, oversized and unavailable previews before rendering", async () => {
    expect((await invoke(valid, "https://attacker.test", true)).status).toBe(
      403,
    );
    expect(
      (
        await invoke(
          { ...valid, text: { ...valid.text, note: "W".repeat(6000) } },
          undefined,
          true,
        )
      ).status,
    ).toBe(413);
    mocks.read.mockResolvedValue(null);
    expect((await invoke(valid, undefined, true)).status).toBe(404);
    expect(mocks.preview).not.toHaveBeenCalled();
  });
  it("does not render when the preview rate limit is reached", async () => {
    mocks.limit.mockRejectedValueOnce(new ActionError("Please wait"));
    expect((await invoke(valid, undefined, true)).status).toBe(429);
    expect(mocks.preview).not.toHaveBeenCalled();
  });
});
describe("free-account design policy", () => {
  it("offers exactly one minimal design per surface without an account", () => {
    expect(wishlistCoverIds.filter(isFreeWishlistDesign)).toEqual(["minimal"]);
    expect(storyDesigns.map((d) => d.id).filter(isFreeStoryDesign)).toEqual([
      "soft-arch",
    ]);
    expect(Object.keys(freeStoryLayouts)).toEqual(["soft-arch"]);
  });
  it.each([
    "https://attacker.test",
    "//attacker.test",
    "/wishlists/edit/" + "a".repeat(64),
    "/wishlists/" + slug + "?story=unknown",
    "/wishlists/" + slug + "?story=letter&next=https://attacker.test",
  ])("rejects unsafe return path %s", (path) => {
    expect(designReturnPath.safeParse(path).success).toBe(false);
  });
  it("allows only known designs on internal account paths", () => {
    expect(
      designReturnPath.safeParse("/wishlists/" + slug + "?story=letter")
        .success,
    ).toBe(false);
    expect(
      designReturnPath.safeParse(
        "/wishlists/mine/00000000-0000-4000-8000-000000000000?story=letter",
      ).success,
    ).toBe(true);
    expect(
      designReturnPath.safeParse(
        "/wishlists/mine/00000000-0000-4000-8000-000000000000?appearance=keepsake",
      ).success,
    ).toBe(true);
  });
});
describe("protected Story exports", () => {
  it("denies inactive or deletion-pending accounts", async () => {
    mocks.account.mockRejectedValue(new ActionError("Account unavailable"));
    expect((await invoke()).status).toBe(403);
    expect(mocks.render).not.toHaveBeenCalled();
  });
  it("denies forged logged-in flags without a verified session", async () => {
    mocks.account.mockResolvedValue(null);
    expect((await invoke({ ...valid, member: true })).status).toBe(401);
    expect(mocks.render).not.toHaveBeenCalled();
  });
  it("rejects cross-origin requests before rendering or reading a wishlist", async () => {
    expect((await invoke(valid, "https://attacker.test")).status).toBe(403);
    expect(mocks.read).not.toHaveBeenCalled();
  });
  it.each([
    { ...valid, design: "unknown" },
    { ...valid, theme: "url(https://attacker.test)" },
    { ...valid, text: { ...valid.text, headline: "W".repeat(121) } },
    { ...valid, qr: "https://attacker.test" },
  ])("rejects invalid or injected export settings", async (body) => {
    expect((await invoke(body)).status).toBe(400);
    expect(mocks.render).not.toHaveBeenCalled();
  });
  it("bounds streamed JSON before rendering", async () => {
    expect(
      (
        await invoke({
          ...valid,
          text: { ...valid.text, note: "a".repeat(6000) },
        })
      ).status,
    ).toBe(413);
    expect(mocks.render).not.toHaveBeenCalled();
  });
  it("rejects unpublished, deleted or expired wishlist data", async () => {
    mocks.read.mockResolvedValue(null);
    expect((await invoke()).status).toBe(404);
    expect(mocks.render).not.toHaveBeenCalled();
  });
  it("uses the saved title and canonical public QR and never caches a personal export", async () => {
    const response = await invoke();
    expect(response.status).toBe(200);
    expect(response.headers.get("cache-control")).toBe("private, no-store");
    expect(mocks.render).toHaveBeenCalledWith(
      "letter",
      { ...valid.text, headline: "Saved wishlist title" },
      "ocean",
      "https://example.test/wishlists/" + slug,
    );
    expect(mocks.consume).toHaveBeenCalledWith(
      "story-export-account:verified-user",
      180,
      300,
    );
  });
});

describe("illustrated collection export entitlement", () => {
  it.each(["velvet", "daydream", "conservatory", "christmas"])(
    "rejects locked %s even for signed-in callers",
    async (design) => {
      expect((await invoke({ ...valid, design })).status).toBe(403);
      expect(mocks.render).not.toHaveBeenCalled();
      expect((await invoke({ ...valid, design }, undefined, true)).status).toBe(
        200,
      );
    },
  );
  it("uses server eligibility for an unlocked design", async () => {
    mocks.access.mockResolvedValue({
      referrals: 3,
      unlocked: ["velvet", "daydream", "conservatory"],
    });
    expect((await invoke({ ...valid, design: "velvet" })).status).toBe(200);
    expect(mocks.access).toHaveBeenCalledWith("verified-user");
  });
});
