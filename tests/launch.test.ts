import { afterEach, expect, it, vi } from "vitest";
import { isEventPath } from "../src/domain/launch";
vi.mock("server-only", () => ({}));
vi.mock("next/cache", () => ({ revalidatePath: vi.fn() }));
afterEach(() => {
  vi.unstubAllEnvs();
  vi.resetModules();
});

it("rejects deferred server actions before credentials, data or providers are touched", async () => {
  vi.stubEnv("NEXT_PUBLIC_ENABLE_EVENTS", "false");
  vi.resetModules();
  const modules = await Promise.all([
    import("../src/app/actions"),
    import("../src/app/guest-actions"),
    import("../src/app/recover/actions"),
    import("../src/app/events/actions"),
    import("../src/app/events/media-actions"),
    import("../src/app/events/premium-actions"),
  ]);
  for (const actions of modules) {
    for (const [name, action] of Object.entries(actions)) {
      if (name === "login" || name === "logout") continue;
      await expect((action as () => Promise<unknown>)(), name).rejects.toThrow(
        "wishlist launch",
      );
    }
  }
});

it("keeps every preserved event route out of the wishlist launch, including APIs", () => {
  for (const path of [
    "/new",
    "/dashboard",
    "/events/a/premium",
    "/events/a/seating",
    "/w/a",
    "/i/a",
    "/wishlist/a",
    "/manage/a",
    "/respond/a",
    "/reservations",
    "/recover",
    "/go/a",
    "/payments/result",
    "/api/payments/webhook",
    "/api/events/a/export",
    "/api/media/a",
    "/api/calendar/a",
    "/api/qr/a",
  ])
    expect(isEventPath(path), path).toBe(true);
  for (const path of [
    "/",
    "/wishlists/new",
    "/wishlists/a",
    "/wishlists/edit/a",
    "/api/wishlist-qr/a",
    "/api/wishlist-image/a",
    "/api/jobs",
    "/admin",
    "/account",
  ])
    expect(isEventPath(path), path).toBe(false);
});

it("fails closed at the action boundary unless events are explicitly enabled", async () => {
  for (const setting of [undefined, "false", "1", "TRUE", "true"]) {
    vi.stubEnv("NEXT_PUBLIC_ENABLE_EVENTS", setting);
    vi.resetModules();
    const { requireEvents } = await import("../src/server/launch");
    if (setting === "true") expect(() => requireEvents()).not.toThrow();
    else expect(() => requireEvents()).toThrow("wishlist launch");
  }
});
