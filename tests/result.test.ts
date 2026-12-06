import { expect, it, vi } from "vitest";
vi.mock("server-only", () => ({}));
import { ActionError, attempt } from "../src/server/result";
it("exposes only deliberate action messages while keeping infrastructure failures private", async () => {
  const logged = vi.spyOn(console, "error").mockImplementation(() => {});
  try {
    expect(
      await attempt(async () => {
        throw new ActionError("This wishlist is no longer available.");
      }),
    ).toEqual({ error: "This wishlist is no longer available." });
    const result = await attempt(async () => {
      throw new Error("secret database details");
    });
    expect(result.error).toContain("Please try again later");
    expect(result.error).not.toContain("secret database details");
    expect(logged).toHaveBeenCalledTimes(1);
  } finally {
    logged.mockRestore();
  }
});
