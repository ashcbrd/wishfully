import { beforeEach, expect, it, vi } from "vitest";
const mocks = vi.hoisted(() => ({
  jar: new Map<string, string>(),
  rpc: vi.fn(),
}));
vi.mock("server-only", () => ({}));
vi.mock("next/headers", () => ({
  cookies: async () => ({
    get: (key: string) => ({ value: mocks.jar.get(key) }),
    set: (key: string, value: string) => mocks.jar.set(key, value),
  }),
}));
vi.mock("@/server/service", () => ({ service: () => ({ rpc: mocks.rpc }) }));
import {
  rememberPersonalInvite,
  pendingPersonalInvite,
  acceptPersonalInvite,
  personalInviteLink,
} from "../src/server/personal-invites";
import { encrypt } from "../src/server/credentials";
beforeEach(() => {
  mocks.jar.clear();
  mocks.rpc.mockReset();
  process.env.DATA_ENCRYPTION_KEY = Buffer.alloc(32, 4).toString("base64");
});
it("keeps the first invite encrypted and rejects tampered, expired and future cookies", async () => {
  await rememberPersonalInvite("a".repeat(36));
  await rememberPersonalInvite("b".repeat(36));
  expect((await pendingPersonalInvite())?.code).toBe("a".repeat(36));
  const key = [...mocks.jar.keys()][0];
  expect(mocks.jar.get(key)).not.toContain("a".repeat(36));
  for (const value of [
    "tampered",
    encrypt(
      JSON.stringify({
        code: "a".repeat(36),
        visited: Date.now() - 31 * 86400000,
      }),
    ),
    encrypt(
      JSON.stringify({ code: "a".repeat(36), visited: Date.now() + 86400000 }),
    ),
  ]) {
    mocks.jar.set(key, value);
    expect(await pendingPersonalInvite()).toBeNull();
  }
});
it("registers attribution using the verified account and clears only after success", async () => {
  await rememberPersonalInvite("a".repeat(36));
  const invite = await pendingPersonalInvite();
  mocks.rpc.mockResolvedValueOnce({ error: new Error("offline") });
  await expect(
    acceptPersonalInvite("verified-account", invite),
  ).rejects.toThrow();
  expect(await pendingPersonalInvite()).toEqual(invite);
  mocks.rpc.mockResolvedValueOnce({ error: null });
  await acceptPersonalInvite("verified-account", invite);
  expect(mocks.rpc).toHaveBeenLastCalledWith("accept_wishlist_invite", {
    invited_account: "verified-account",
    invite_code: invite!.code,
    first_visit: new Date(invite!.visited).toISOString(),
  });
  expect(await pendingPersonalInvite()).toBeNull();
});
it("never exposes an invalid invite identifier", async () => {
  mocks.rpc.mockResolvedValue({ data: "bad", error: null });
  await expect(personalInviteLink("verified-account")).rejects.toThrow();
  mocks.rpc.mockResolvedValue({ data: "c".repeat(36), error: null });
  expect(await personalInviteLink("verified-account")).toBe(
    "/invite/" + "c".repeat(36),
  );
});
