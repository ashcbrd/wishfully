import { afterEach, beforeEach, expect, it, vi } from "vitest";
import type { R2Bucket } from "@cloudflare/workers-types";
import worker, { type MediaEnvironment } from "../deploy/media/worker";
const id = "22222222-2222-4222-8222-222222222222";
const path = "11111111-1111-4111-8111-111111111111/" + id + ".webp";
const bytes = new TextEncoder().encode("RIFFxxxxWEBPfixture");
const bucket = { get: vi.fn(), put: vi.fn(), delete: vi.fn() };
const env: MediaEnvironment = {
  MEDIA: bucket as unknown as R2Bucket,
  MEDIA_TOKEN: "a".repeat(64),
  AUTHORIZATION_SECRET: "b".repeat(64),
  APP_ORIGIN: "https://wishfully.example.test",
};
function admin(method: string, body?: Uint8Array, token = env.MEDIA_TOKEN) {
  return new Request(
    "https://media.example.test/objects/free-wishlist-media/" + path,
    {
      method,
      headers: {
        Authorization: "Bearer " + token,
        "Content-Type": "image/webp",
      },
      body: body ? new Uint8Array(body) : undefined,
    },
  );
}
beforeEach(() => {
  vi.resetAllMocks();
  bucket.get.mockImplementation(() =>
    Promise.resolve({ body: new Response(bytes).body, size: bytes.length }),
  );
  bucket.put.mockResolvedValue({});
});
afterEach(() => vi.unstubAllGlobals());
it("rejects anonymous object access and the read-authorization secret cannot mutate storage", async () => {
  for (const method of ["GET", "PUT", "DELETE"]) {
    expect(
      (
        await worker.fetch(
          admin(method, method === "PUT" ? bytes : undefined, ""),
          env,
        )
      ).status,
    ).toBe(404);
    expect(
      (
        await worker.fetch(
          admin(
            method,
            method === "PUT" ? bytes : undefined,
            env.AUTHORIZATION_SECRET,
          ),
          env,
        )
      ).status,
    ).toBe(404);
  }
  expect(bucket.get).not.toHaveBeenCalled();
  expect(bucket.put).not.toHaveBeenCalled();
  expect(bucket.delete).not.toHaveBeenCalled();
});
it("only accepts bounded WebP writes and refuses to overwrite an existing object", async () => {
  expect(
    (await worker.fetch(admin("PUT", new Uint8Array(524289)), env)).status,
  ).toBe(413);
  expect(
    (
      await worker.fetch(
        admin("PUT", new TextEncoder().encode("<svg>not-an-image</svg>")),
        env,
      )
    ).status,
  ).toBe(415);
  expect(bucket.put).not.toHaveBeenCalled();
  expect((await worker.fetch(admin("PUT", bytes), env)).status).toBe(201);
  bucket.put.mockResolvedValue(null);
  expect((await worker.fetch(admin("PUT", bytes), env)).status).toBe(409);
});
it("reauthorizes public pixels on every view so expiry or deletion revokes the same URL", async () => {
  const callback = vi
    .fn()
    .mockResolvedValueOnce(Response.json({ path }))
    .mockResolvedValueOnce(new Response(null, { status: 404 }));
  vi.stubGlobal("fetch", callback);
  const request = () =>
    new Request("https://media.example.test/wishlists/" + id);
  const first = await worker.fetch(request(), env);
  expect(first.status).toBe(200);
  expect(new Uint8Array(await first.arrayBuffer())).toEqual(bytes);
  expect(first.headers.get("cache-control")).toBe("private, no-store");
  expect(first.headers.get("access-control-allow-origin")).toBe(env.APP_ORIGIN);
  expect((await worker.fetch(request(), env)).status).toBe(404);
  expect(bucket.get).toHaveBeenCalledTimes(1);
  expect(callback.mock.calls[0][1]).toMatchObject({
    method: "POST",
    redirect: "manual",
    headers: { Authorization: "Bearer " + env.AUTHORIZATION_SECRET },
  });
});
it("fails closed when authorization fails or returns an unsafe path", async () => {
  const callback = vi
    .fn()
    .mockRejectedValueOnce(new Error("network detail"))
    .mockResolvedValueOnce(Response.json({ path: "../../another-object" }))
    .mockResolvedValueOnce(new Response("x".repeat(1025)));
  vi.stubGlobal("fetch", callback);
  for (let i = 0; i < 3; i++)
    expect(
      (
        await worker.fetch(
          new Request("https://media.example.test/wishlists/" + id),
          env,
        )
      ).status,
    ).toBe(503);
  expect(bucket.get).not.toHaveBeenCalled();
});
it("does not expose listing, arbitrary keys or configuration errors", async () => {
  for (const target of [
    "/",
    "/objects/",
    "/objects/free-wishlist-media/invalid.webp",
    "/wishlists/" + id + "?path=private",
    "/wishlists/not-a-uuid",
  ]) {
    expect(
      (
        await worker.fetch(
          new Request("https://media.example.test" + target, {
            headers: { Authorization: "Bearer " + env.MEDIA_TOKEN },
          }),
          env,
        )
      ).status,
    ).toBe(404);
  }
  expect(
    (await worker.fetch(admin("GET"), { ...env, MEDIA_TOKEN: "" })).status,
  ).toBe(404);
  expect(bucket.get).not.toHaveBeenCalled();
});
it("returns private full-resolution admin reads and retryable deletion failures", async () => {
  const result = await worker.fetch(admin("GET"), env);
  expect(new Uint8Array(await result.arrayBuffer())).toEqual(bytes);
  expect(result.headers.get("access-control-allow-origin")).toBeNull();
  expect((await worker.fetch(admin("DELETE"), env)).status).toBe(204);
  bucket.delete.mockRejectedValue(new Error("provider detail"));
  const failure = await worker.fetch(admin("DELETE"), env);
  expect(failure.status).toBe(503);
  expect(await failure.text()).toBe("");
});
