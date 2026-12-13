import { afterEach, expect, it, vi } from "vitest";

const { host } = vi.hoisted(() => ({ host: vi.fn() }));
vi.mock("server-only", () => ({}));
vi.mock("@/lib/supabase", () => ({ host }));
import { admin } from "../src/server/admin";

afterEach(() => {
  vi.unstubAllEnvs();
  host.mockReset();
});
it("rejects unauthenticated administrator requests", async () => {
  host.mockRejectedValue(new Error("Sign in required"));
  await expect(admin()).rejects.toThrow("Sign in required");
});
it("rejects signed-in users outside the administrator allowlist", async () => {
  vi.stubEnv("ADMIN_USER_IDS", "administrator");
  host.mockResolvedValue({ user: { id: "ordinary-user" } });
  await expect(admin()).rejects.toThrow("Forbidden");
});
it("denies access when no administrators are configured", async () => {
  vi.stubEnv("ADMIN_USER_IDS", "");
  host.mockResolvedValue({ user: { id: "ordinary-user" } });
  await expect(admin()).rejects.toThrow("Forbidden");
});
it("allows an explicitly configured administrator without an app authenticator", async () => {
  vi.stubEnv("NODE_ENV", "production");
  vi.stubEnv("ADMIN_USER_IDS", "other-admin, administrator ");
  const session = { user: { id: "administrator" } };
  host.mockResolvedValue(session);
  await expect(admin()).resolves.toBe(session);
});
