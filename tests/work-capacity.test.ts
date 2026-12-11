import { expect, it, vi } from "vitest";
vi.mock("server-only", () => ({}));
import { workCapacity } from "../src/server/work-capacity";
it("rejects excess concurrent work and releases slots after completion or failure", async () => {
  const run = workCapacity(2);
  let release!: () => void;
  const wait = new Promise<void>((resolve) => {
    release = resolve;
  });
  const first = run(() => wait),
    second = run(() => wait);
  const operation = vi.fn();
  await expect(run(operation)).rejects.toThrow("busy");
  expect(operation).not.toHaveBeenCalled();
  release();
  await Promise.all([first, second]);
  await expect(
    run(async () => {
      throw new Error("failed");
    }),
  ).rejects.toThrow("failed");
  expect(await run(async () => "recovered")).toBe("recovered");
});
