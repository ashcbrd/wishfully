import { expect, it, vi } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
const mocks = vi.hoisted(() => ({ count: 0 }));
vi.mock("@/server/free-wishlists", () => ({
  wishlistAccount: async () => ({ id: "verified" }),
}));
vi.mock("@/server/design-entitlements", () => ({
  designEntitlements: async () => ({ referrals: mocks.count }),
}));
vi.mock("@/server/personal-invites", () => ({
  personalInviteLink: async () => "/invite/" + "a".repeat(36),
}));
import InviteFriends from "../src/app/account/invite/page";
it.each([0, 1, 2, 3, 5])(
  "shows accurate progress and reward states for %s qualifying friends",
  async (count) => {
    mocks.count = count;
    const html = renderToStaticMarkup(await InviteFriends());
    expect(html).toContain(`value="${Math.min(count, 3)}"`);
    expect(html).toContain("Velvet Invitation");
    expect(html).toContain("Daydream Club");
    expect(html).toContain("The Conservatory");
    if (count >= 3) {
      expect(html).toContain("Your designs are unlocked!");
      expect(html).not.toContain("Unlocks at 3 referrals");
    } else
      expect(html).toContain(`${3 - count} more to unlock every design below.`);
  },
);
