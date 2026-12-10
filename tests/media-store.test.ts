import { afterEach, expect, it, vi } from "vitest";
import type { SupabaseClient } from "@supabase/supabase-js";
import {
  createMediaStorage,
  mediaConfiguration,
} from "../src/server/media-store";
const env = {
  MEDIA_STORAGE_PROVIDER: "r2",
  R2_MEDIA_ORIGIN: "https://media.example.test",
  R2_MEDIA_TOKEN: "a".repeat(64),
  R2_AUTHORIZATION_SECRET: "b".repeat(64),
};
const path =
  "11111111-1111-4111-8111-111111111111/22222222-2222-4222-8222-222222222222.webp";
const client = {} as SupabaseClient;
afterEach(() => vi.unstubAllGlobals());
it("defaults explicitly to local-compatible Supabase and rejects incomplete or unsafe R2 configuration", () => {
  expect(mediaConfiguration({}).provider).toBe("supabase");
  for (const patch of [
    { MEDIA_STORAGE_PROVIDER: "other" },
    { R2_MEDIA_TOKEN: "" },
    { R2_MEDIA_ORIGIN: "http://media.example.test" },
    { R2_MEDIA_ORIGIN: "https://user:secret@media.example.test" },
    { R2_MEDIA_ORIGIN: "https://media.example.test/path" },
    { R2_AUTHORIZATION_SECRET: env.R2_MEDIA_TOKEN },
  ])
    expect(() => mediaConfiguration({ ...env, ...patch })).toThrow();
  expect(
    mediaConfiguration({
      ...env,
      R2_MEDIA_ORIGIN: "http://127.0.0.1:8791",
      TEST_DATABASE_IS_DISPOSABLE: "1",
      NEXT_PUBLIC_SUPABASE_URL: "http://127.0.0.1:54321",
    }).provider,
  ).toBe("r2");
});
it("never sends credentials to redirects and refuses path traversal before fetching", async () => {
  const fetcher = vi
    .fn()
    .mockResolvedValue(new Response(null, { status: 201 }));
  vi.stubGlobal("fetch", fetcher);
  const bucket = createMediaStorage(client, env).from("free-wishlist-media");
  expect(
    (
      await bucket.upload(path, new Uint8Array([1]), {
        contentType: "image/webp",
        upsert: false,
      })
    ).error,
  ).toBeNull();
  expect(fetcher.mock.calls[0][1]).toMatchObject({
    redirect: "error",
    cache: "no-store",
    headers: { Authorization: "Bearer " + env.R2_MEDIA_TOKEN },
  });
  expect(fetcher.mock.calls[0][0]).not.toContain(env.R2_MEDIA_TOKEN);
  await expect(bucket.download("../../secrets")).rejects.toThrow();
  await expect(
    bucket.remove([path, "https://attacker.test/"]),
  ).rejects.toThrow();
  expect(fetcher).toHaveBeenCalledOnce();
});
it("preserves conflict and not-found responses and never silently falls back to Supabase", async () => {
  const fetcher = vi
    .fn()
    .mockResolvedValueOnce(new Response(null, { status: 409 }))
    .mockResolvedValueOnce(new Response(null, { status: 404 }))
    .mockRejectedValueOnce(new Error("private network details"));
  vi.stubGlobal("fetch", fetcher);
  const bucket = createMediaStorage(client, env).from("free-wishlist-media");
  expect(
    (
      await bucket.upload(path, new Uint8Array([1]), {
        contentType: "image/webp",
        upsert: false,
      })
    ).error?.statusCode,
  ).toBe("409");
  expect((await bucket.download(path)).error?.message).toBe("Object not found");
  expect((await bucket.remove([path])).error?.message).toBe(
    "Media storage request failed",
  );
});
it("bounds downloaded objects and preserves their exact bytes", async () => {
  vi.stubGlobal(
    "fetch",
    vi
      .fn()
      .mockResolvedValueOnce(new Response(new Uint8Array([3, 1, 4])))
      .mockResolvedValueOnce(new Response(new Uint8Array(524289))),
  );
  const bucket = createMediaStorage(client, env).from("free-wishlist-media");
  const result = await bucket.download(path);
  expect(new Uint8Array(await result.data!.arrayBuffer())).toEqual(
    new Uint8Array([3, 1, 4]),
  );
  expect((await bucket.download(path)).error?.statusCode).toBe("503");
  await expect(
    bucket.upload(path, new Uint8Array(524289), {
      contentType: "image/webp",
      upsert: false,
    }),
  ).rejects.toThrow();
  await expect(
    bucket.upload(path, new Uint8Array([1]), {
      contentType: "image/webp",
      upsert: true,
    }),
  ).rejects.toThrow();
});
