import { expect, it, vi, beforeEach } from "vitest";
import {
  christmasAvailable,
  designIsLocked,
} from "../src/domain/special-designs";
const rpc = vi.hoisted(() => vi.fn());
vi.mock("server-only", () => ({}));
vi.mock("@/server/service", () => ({ service: () => ({ rpc }) }));
import { designEntitlements } from "../src/server/design-entitlements";
beforeEach(() => {
  vi.useRealTimers();
  rpc.mockReset();
});
it("ends Christmas exactly at midnight January 7 Philippine time", () => {
  expect(christmasAvailable(Date.parse("2027-01-06T23:59:59+08:00"))).toBe(
    true,
  );
  expect(christmasAvailable(Date.parse("2027-01-07T00:00:00+08:00"))).toBe(
    false,
  );
});
it("unlocks all three together only from the server referral count", async () => {
  vi.useFakeTimers();
  vi.setSystemTime(new Date("2026-12-13T00:00:00+08:00"));
  rpc.mockResolvedValue({ data: 2, error: null });
  expect((await designEntitlements("account")).unlocked).toEqual(["christmas"]);
  rpc.mockResolvedValue({ data: 3, error: null });
  expect((await designEntitlements("account")).unlocked).toEqual([
    "velvet",
    "daydream",
    "conservatory",
    "christmas",
  ]);
  vi.setSystemTime(new Date("2027-01-07T00:00:00+08:00"));
  expect((await designEntitlements("account")).unlocked).toEqual([
    "velvet",
    "daydream",
    "conservatory",
  ]);
  vi.useRealTimers();
});
it("does not grant signed-out access or fail open on database errors", async () => {
  expect((await designEntitlements()).unlocked).toEqual([]);
  expect(rpc).not.toHaveBeenCalled();
  rpc.mockResolvedValue({ data: 3, error: new Error("Unavailable") });
  await expect(designEntitlements("account")).rejects.toThrow(
    "Design access unavailable",
  );
  expect(designIsLocked("velvet", true, [], () => false)).toBe(true);
});
