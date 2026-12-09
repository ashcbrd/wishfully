import { afterEach, beforeEach, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  limit: vi.fn(),
  db: vi.fn(),
  login: vi.fn(),
  signup: vi.fn(),
  reset: vi.fn(),
  update: vi.fn(),
  getUser: vi.fn(),
  signOut: vi.fn(),
}));
vi.mock("@/server/google-auth", () => ({ cancelGoogleSignIn: vi.fn() }));
vi.mock("server-only", () => ({}));
vi.mock("@/lib/supabase", () => ({ db: mocks.db }));
vi.mock("@/server/service", () => ({ limit: mocks.limit }));
vi.mock("next/cache", () => ({ revalidatePath: vi.fn() }));
vi.mock("@/server/wishlist-auth", () => ({ finishWishlistSignIn: vi.fn() }));
vi.mock("@/server/free-wishlist-browser", () => ({
  pendingWishlistClaim: vi.fn(),
}));
vi.mock("@/server/launch", () => ({ requireEvents: vi.fn() }));

import { login, signup } from "../src/app/actions";
import { requestReset, changePassword } from "../src/app/auth/actions";
import { ActionError } from "../src/server/result";

function form(email = "person@example.test", password = "a".repeat(12)) {
  const value = new FormData();
  value.set("email", email);
  value.set("password", password);
  return value;
}
beforeEach(() => {
  vi.resetAllMocks();
  vi.stubEnv("APP_ORIGIN", "https://example.test");
  mocks.db.mockResolvedValue({
    auth: {
      signInWithPassword: mocks.login,
      signUp: mocks.signup,
      resetPasswordForEmail: mocks.reset,
      updateUser: mocks.update,
      getUser: mocks.getUser,
      signOut: mocks.signOut,
    },
  });
});
afterEach(() => vi.unstubAllEnvs());

it("blocks password login, signup, reset and changes before contacting Auth when throttled", async () => {
  mocks.limit.mockRejectedValue(new ActionError("Please wait."));
  for (const action of [login, signup, requestReset, changePassword]) {
    expect(await action({}, form())).toEqual({ error: "Please wait." });
  }
  expect(mocks.db).not.toHaveBeenCalled();
});

it("rejects malformed email and oversized passwords before provider calls", async () => {
  for (const action of [login, signup, requestReset])
    expect(await action({}, form("invalid"))).toHaveProperty("error");
  for (const action of [login, signup, changePassword])
    expect(await action({}, form(undefined, "x".repeat(1025)))).toHaveProperty(
      "error",
    );
  expect(mocks.db).not.toHaveBeenCalled();
});

it("normalizes email, preserves passwords and does not reveal account existence", async () => {
  mocks.login.mockResolvedValue({
    error: new Error("Private provider detail"),
  });
  const password = "  Exact password  ";
  expect(await login({}, form("  Person@Example.Test  ", password))).toEqual({
    error: "Unable to sign in with those credentials.",
  });
  expect(mocks.login).toHaveBeenCalledWith({
    email: "person@example.test",
    password,
  });
  mocks.reset.mockResolvedValue({ error: null });
  expect(await requestReset({}, form("  Person@Example.Test  "))).toEqual({
    success: "If this account exists, a reset link will be sent.",
  });
  expect(mocks.reset).toHaveBeenCalledWith("person@example.test", {
    redirectTo: "https://example.test/auth/callback?next=/auth/reset",
  });
});

it("requires a verified session to change passwords and signs out globally afterwards", async () => {
  mocks.getUser.mockResolvedValue({ data: { user: null } });
  expect(await changePassword({}, form())).toHaveProperty("error");
  expect(mocks.update).not.toHaveBeenCalled();
  mocks.getUser.mockResolvedValue({ data: { user: { id: "fixture" } } });
  mocks.update.mockResolvedValue({ error: null });
  expect(await changePassword({}, form())).toHaveProperty("success");
  expect(mocks.signOut).toHaveBeenCalledWith({ scope: "global" });
});
