import { beforeEach, expect, it, vi } from "vitest";
const mocks = vi.hoisted(() => ({
  account: vi.fn(),
  finish: vi.fn(),
  limit: vi.fn(),
  redirect: vi.fn(),
  revalidate: vi.fn(),
}));
vi.mock("server-only", () => ({}));
vi.mock("@/server/free-wishlists", () => ({ wishlistAccount: mocks.account }));
vi.mock("@/server/wishlist-auth", () => ({
  finishWishlistSignIn: mocks.finish,
}));
vi.mock("@/server/service", () => ({ limit: mocks.limit }));
vi.mock("next/navigation", () => ({ redirect: mocks.redirect }));
vi.mock("next/cache", () => ({ revalidatePath: mocks.revalidate }));
import { continueWishlistSignIn } from "../src/app/wishlists/account-actions";
import { ActionError } from "../src/server/result";
beforeEach(() => {
  vi.resetAllMocks();
  mocks.account.mockResolvedValue({ id: "verified-user" });
  mocks.finish.mockResolvedValue("/wishlists/mine/fixture");
});
it("requires a verified account before resuming a pending wishlist claim", async () => {
  mocks.account.mockResolvedValue(null);
  expect(await continueWishlistSignIn()).toEqual({
    error: "Sign in with Google to continue.",
  });
  expect(mocks.finish).not.toHaveBeenCalled();
  expect(mocks.redirect).not.toHaveBeenCalled();
});
it("rate limits resuming sign-in before account or ownership changes", async () => {
  mocks.limit.mockRejectedValue(new ActionError("Please wait."));
  expect(await continueWishlistSignIn()).toEqual({ error: "Please wait." });
  expect(mocks.account).not.toHaveBeenCalled();
  expect(mocks.finish).not.toHaveBeenCalled();
});
it("uses the verified pending claim and design destination", async () => {
  await continueWishlistSignIn();
  expect(mocks.finish).toHaveBeenCalledOnce();
  expect(mocks.revalidate).toHaveBeenCalledWith("/", "layout");
  expect(mocks.redirect).toHaveBeenCalledWith("/wishlists/mine/fixture");
});
it("does not redirect when ownership validation rejects the claim", async () => {
  mocks.finish.mockRejectedValue(new ActionError("Wishlist unavailable."));
  expect(await continueWishlistSignIn()).toEqual({
    error: "Wishlist unavailable.",
  });
  expect(mocks.redirect).not.toHaveBeenCalled();
});
