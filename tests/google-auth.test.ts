import { afterEach, beforeEach, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  jar: new Map<string, string>(),
  set: vi.fn(),
  oauth: vi.fn(),
  exchange: vi.fn(),
  limit: vi.fn(),
  pending: vi.fn(),
  setClaim: vi.fn(),
  claim: vi.fn(),
  account: vi.fn(),
  designReturn: vi.fn(),
  clearDesign: vi.fn(),
  invite: vi.fn(),
  acceptInvite: vi.fn(),
}));
vi.mock("server-only", () => ({}));
vi.mock("@/server/personal-invites", async (importOriginal) => {
  const original =
    await importOriginal<typeof import("@/server/personal-invites")>();
  return {
    ...original,
    pendingPersonalInvite: mocks.invite,
    acceptPersonalInvite: mocks.acceptInvite,
  };
});
vi.mock("next/headers", () => ({
  cookies: async () => ({
    get: (name: string) =>
      mocks.jar.has(name) ? { value: mocks.jar.get(name) } : undefined,
    set: mocks.set,
  }),
}));
vi.mock("@/lib/supabase", () => ({
  db: async () => ({
    auth: {
      signInWithOAuth: mocks.oauth,
      exchangeCodeForSession: mocks.exchange,
    },
  }),
}));
vi.mock("@/server/service", () => ({ limit: mocks.limit }));
vi.mock("@/server/free-wishlist-browser", () => ({
  pendingWishlistClaim: mocks.pending,
  setWishlistClaim: mocks.setClaim,
}));
vi.mock("@/server/wishlist-auth", () => ({ claimWishlist: mocks.claim }));
vi.mock("@/server/free-wishlists", () => ({ wishlistAccount: mocks.account }));
vi.mock("@/server/design-return", () => ({
  pendingDesignReturn: mocks.designReturn,
  setDesignReturn: mocks.clearDesign,
}));
vi.mock("@/domain/launch", () => ({ eventsEnabled: false }));

import {
  beginGoogleSignIn,
  completeGoogleSignIn,
  cancelGoogleSignIn,
} from "../src/server/google-auth";
import { decrypt, encrypt } from "../src/server/credentials";
import { GET } from "../src/app/auth/google/callback/route";
import { NextRequest } from "next/server";

const name = "__Host-wishfully_google";
const claim = "a".repeat(64);
const flowId = "test-pkce-flow-123";
const callback = "https://example.test/auth/google/callback";
const authorization =
  "https://auth.example.test/auth/v1/authorize?provider=google&redirect_to=" +
  encodeURIComponent(callback);
const params = () =>
  new URLSearchParams({ code: "provider-code", next: "https://attacker.test" });

beforeEach(() => {
  vi.resetAllMocks();
  mocks.jar.clear();
  vi.stubEnv("NODE_ENV", "production");
  vi.stubEnv("ENABLE_GOOGLE_AUTH", "true");
  vi.stubEnv("APP_ORIGIN", "https://example.test");
  vi.stubEnv("NEXT_PUBLIC_SUPABASE_URL", "https://auth.example.test");
  vi.stubEnv("DATA_ENCRYPTION_KEY", Buffer.alloc(32, 3).toString("base64"));
  mocks.set.mockImplementation((key: string, value: string) =>
    mocks.jar.set(key, value),
  );
  mocks.oauth.mockResolvedValue({
    data: { url: authorization, flowId },
    error: null,
  });
  mocks.exchange.mockResolvedValue({
    data: { user: { id: "user" } },
    error: null,
  });
  mocks.pending.mockResolvedValue(claim);
  mocks.designReturn.mockResolvedValue(null);
  mocks.claim.mockResolvedValue("/wishlists/mine/test-list");
  mocks.account.mockResolvedValue({ id: "user" });
});
afterEach(() => vi.unstubAllEnvs());

it("uses a canonical Google PKCE destination and a private ten-minute attempt cookie", async () => {
  const before = Date.now();
  expect(await beginGoogleSignIn()).toBe(authorization);
  expect(mocks.limit).toHaveBeenCalledWith("google-sign-in", 20, 600);
  expect(mocks.oauth).toHaveBeenCalledWith({
    provider: "google",
    options: {
      redirectTo: callback,
      skipBrowserRedirect: true,
      queryParams: { prompt: "select_account" },
    },
  });
  expect(mocks.set).toHaveBeenCalledWith(name, expect.any(String), {
    httpOnly: true,
    secure: true,
    sameSite: "lax",
    path: "/",
    maxAge: 600,
  });
  const encrypted = mocks.jar.get(name)!;
  expect(encrypted).not.toContain(claim);
  expect(authorization).not.toContain(claim);
  const intent = JSON.parse(decrypt(encrypted));
  expect(intent).toMatchObject({ flowId, claim });
  expect(intent.expires).toBeGreaterThanOrEqual(before + 600000);
  expect(intent.expires).toBeLessThanOrEqual(Date.now() + 600000);
});

it("does not start a disabled or throttled login", async () => {
  vi.stubEnv("ENABLE_GOOGLE_AUTH", "false");
  await expect(beginGoogleSignIn()).rejects.toThrow("temporarily unavailable");
  expect(mocks.oauth).not.toHaveBeenCalled();
  vi.stubEnv("ENABLE_GOOGLE_AUTH", "true");
  mocks.limit.mockRejectedValue(new Error("throttled"));
  await expect(beginGoogleSignIn()).rejects.toThrow("throttled");
  expect(mocks.oauth).not.toHaveBeenCalled();
});

it.each([
  "https://attacker.test/auth/v1/authorize?provider=google",
  authorization.replace("/authorize?", "/callback?"),
  authorization.replace("provider=google", "provider=github"),
  authorization.replace(
    encodeURIComponent(callback),
    encodeURIComponent("https://attacker.test"),
  ),
  authorization + "#fragment",
  authorization.replace("https://", "https://user:secret@"),
])("rejects an unexpected authorization endpoint: %s", async (url) => {
  mocks.oauth.mockResolvedValue({ data: { url, flowId }, error: null });
  await expect(beginGoogleSignIn()).rejects.toThrow(
    "Unexpected authentication destination",
  );
  expect(mocks.set).not.toHaveBeenCalled();
});

it("exchanges only the attempt's flow and claims the selected list once", async () => {
  await beginGoogleSignIn();
  expect(await completeGoogleSignIn(params())).toBe(
    "/wishlists/mine/test-list",
  );
  expect(mocks.exchange).toHaveBeenCalledWith("provider-code", { flowId });
  expect(mocks.claim).toHaveBeenCalledExactlyOnceWith(claim);
  expect(mocks.setClaim).toHaveBeenCalledWith(null);
  expect(mocks.jar.get(name)).toBe("");
  expect(await completeGoogleSignIn(params())).toBe(
    "/login?error=google_expired",
  );
  expect(mocks.exchange).toHaveBeenCalledTimes(1);
});

it("does not claim a different list chosen in another tab", async () => {
  await beginGoogleSignIn();
  mocks.pending.mockResolvedValue("b".repeat(64));
  await completeGoogleSignIn(params());
  expect(mocks.claim).toHaveBeenCalledExactlyOnceWith(claim);
  expect(mocks.setClaim).not.toHaveBeenCalled();
});

it("returns verified accounts to My wishlists without accepting a next URL", async () => {
  mocks.pending.mockResolvedValue(null);
  await beginGoogleSignIn();
  expect(await completeGoogleSignIn(params())).toBe("/wishlists/mine");
  expect(mocks.claim).not.toHaveBeenCalled();
});

it("denies inactive accounts and does not reveal claim failure details", async () => {
  mocks.pending.mockResolvedValue(null);
  await beginGoogleSignIn();
  mocks.account.mockResolvedValue(null);
  expect(await completeGoogleSignIn(params())).toBe(
    "/login?error=google_failed",
  );
  mocks.pending.mockResolvedValue(claim);
  mocks.designReturn.mockResolvedValue(null);
  await beginGoogleSignIn();
  mocks.claim.mockRejectedValue(
    new Error("private database or provider detail"),
  );
  expect(await completeGoogleSignIn(params())).toBe("/login?error=google_save");
  expect(mocks.setClaim).not.toHaveBeenCalled();
});

it.each(["absent", "tampered", "expired"])(
  "rejects %s intent before any provider exchange",
  async (kind) => {
    if (kind === "tampered") mocks.jar.set(name, "invalid");
    if (kind === "expired")
      mocks.jar.set(
        name,
        encrypt(JSON.stringify({ flowId, claim, expires: Date.now() - 1 })),
      );
    expect(await completeGoogleSignIn(params())).toBe(
      "/login?error=google_expired",
    );
    expect(mocks.exchange).not.toHaveBeenCalled();
    expect(mocks.claim).not.toHaveBeenCalled();
  },
);

it.each(["", "a".repeat(4097)])(
  "rejects absent or oversized authorization codes",
  async (code) => {
    await beginGoogleSignIn();
    expect(await completeGoogleSignIn(new URLSearchParams({ code }))).toBe(
      "/login?error=google_failed",
    );
    expect(mocks.exchange).not.toHaveBeenCalled();
  },
);

it("keeps the pending list on provider denial and invalid code exchange", async () => {
  await beginGoogleSignIn();
  expect(
    await completeGoogleSignIn(
      new URLSearchParams({
        error: "access_denied",
        error_description: "private",
      }),
    ),
  ).toBe("/login?error=google_cancelled");
  expect(mocks.exchange).not.toHaveBeenCalled();
  await beginGoogleSignIn();
  mocks.exchange.mockResolvedValue({
    data: { user: null },
    error: new Error("private"),
  });
  expect(await completeGoogleSignIn(params())).toBe(
    "/login?error=google_expired",
  );
  expect(mocks.claim).not.toHaveBeenCalled();
  expect(mocks.setClaim).not.toHaveBeenCalled();
});

it("cancellation prevents a later callback from completing", async () => {
  await beginGoogleSignIn();
  await cancelGoogleSignIn();
  expect(await completeGoogleSignIn(params())).toBe(
    "/login?error=google_expired",
  );
  expect(mocks.exchange).not.toHaveBeenCalled();
});

it("redirects callback errors to the configured origin with no cache or referrer", async () => {
  await beginGoogleSignIn();
  mocks.exchange.mockRejectedValue(new Error("secret provider error"));
  const response = await GET(
    new NextRequest(
      "https://attacker.test/auth/google/callback?code=private&next=//attacker.test",
    ),
  );
  expect(response.status).toBe(303);
  expect(response.headers.get("location")).toBe(
    "https://example.test/login?error=google_failed",
  );
  expect(response.headers.get("cache-control")).toBe("private, no-store");
  expect(response.headers.get("referrer-policy")).toBe("no-referrer");
});

it("returns to a validated design choice after sign-in while still claiming the private list", async () => {
  const target = "/wishlists/mine/" + "a".repeat(36) + "?appearance=keepsake";
  mocks.designReturn.mockResolvedValue(target);
  await beginGoogleSignIn();
  expect(await completeGoogleSignIn(params())).toBe(target);
  expect(mocks.claim).toHaveBeenCalledWith(claim);
});
it("rejects an external design return destination before creating a sign-in intent", async () => {
  mocks.designReturn.mockResolvedValue("https://attacker.test");
  await expect(beginGoogleSignIn()).rejects.toThrow();
});

it("binds a personal invite through Google and accepts it before claiming a wishlist", async () => {
  const invite = { code: "b".repeat(36), visited: Date.now() - 1000 };
  mocks.invite.mockResolvedValue(invite);
  await beginGoogleSignIn();
  expect(JSON.parse(decrypt(mocks.jar.get(name)!)).invite).toEqual(invite);
  expect(await completeGoogleSignIn(params())).toBe(
    "/wishlists/mine/test-list",
  );
  expect(mocks.acceptInvite).toHaveBeenCalledWith("user", invite);
  expect(mocks.acceptInvite.mock.invocationCallOrder[0]).toBeLessThan(
    mocks.claim.mock.invocationCallOrder[0],
  );
});
it("sends invited new creators to creation when no draft needs claiming", async () => {
  mocks.pending.mockResolvedValue(null);
  mocks.invite.mockResolvedValue({
    code: "b".repeat(36),
    visited: Date.now() - 1000,
  });
  await beginGoogleSignIn();
  expect(await completeGoogleSignIn(params())).toBe("/wishlists/new");
});
