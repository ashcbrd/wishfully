import { afterEach, expect, it, vi } from "vitest";
vi.mock("server-only", () => ({}));
const jar = vi.hoisted(() => ({ getAll: vi.fn(), set: vi.fn() }));
vi.mock("next/headers", () => ({ cookies: async () => jar }));
afterEach(() => {
  vi.unstubAllEnvs();
  vi.resetModules();
  vi.clearAllMocks();
});
it("evicts excess production editing cookies with valid Secure host-prefix attributes", async () => {
  vi.stubEnv("NODE_ENV", "production");
  vi.resetModules();
  const old = Array.from({ length: 10 }, (_, i) => ({
    name: `__Host-free_wishlist_edit_00000000-0000-4000-8000-${String(i).padStart(12, "0")}`,
    value: "a".repeat(64),
  }));
  jar.getAll.mockReturnValue(old);
  const { rememberFreeWishlist } =
    await import("../src/server/free-wishlist-browser");
  await rememberFreeWishlist(
    "b".repeat(64),
    "00000000-0000-4000-8000-000000000010",
  );
  expect(jar.set).toHaveBeenCalledWith(old[0].name, "", {
    httpOnly: true,
    secure: true,
    sameSite: "lax",
    path: "/",
    maxAge: 0,
  });
  expect(jar.set).toHaveBeenCalledTimes(3);
});
