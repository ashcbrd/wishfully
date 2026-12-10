import type { SupabaseClient } from "@supabase/supabase-js";

// Also used by Node 24 backup/restore scripts. Keep this module independent of
// Next's server-only marker; application callers enter through media.ts.
type Environment = Record<string, string | undefined>;
export type MediaBucket = "free-wishlist-media" | "event-media";
const mediaPath = /^[a-f0-9-]{36}\/[a-f0-9-]{36}\.webp$/;
export function mediaConfiguration(env: Environment) {
  const provider = env.MEDIA_STORAGE_PROVIDER ?? "supabase";
  if (provider === "supabase") return { provider } as const;
  if (provider !== "r2") throw new Error("Unknown media storage provider");
  const endpoint = new URL(env.R2_MEDIA_ORIGIN ?? "");
  const local =
    env.TEST_DATABASE_IS_DISPOSABLE === "1" &&
    env.NEXT_PUBLIC_SUPABASE_URL === "http://127.0.0.1:54321" &&
    endpoint.protocol === "http:" &&
    endpoint.hostname === "127.0.0.1";
  if (
    (!local && endpoint.protocol !== "https:") ||
    endpoint.username ||
    endpoint.password ||
    endpoint.search ||
    endpoint.hash ||
    endpoint.pathname !== "/" ||
    !/^[a-f0-9]{64}$/.test(env.R2_MEDIA_TOKEN ?? "") ||
    !/^[a-f0-9]{64}$/.test(env.R2_AUTHORIZATION_SECRET ?? "") ||
    env.R2_MEDIA_TOKEN === env.R2_AUTHORIZATION_SECRET
  )
    throw new Error("Invalid R2 media configuration");
  return {
    provider,
    origin: endpoint.origin,
    token: env.R2_MEDIA_TOKEN!,
    authorizationSecret: env.R2_AUTHORIZATION_SECRET!,
  } as const;
}

class MediaError extends Error {
  readonly statusCode: string;
  constructor(statusCode: string) {
    super(
      statusCode === "404"
        ? "Object not found"
        : "Media storage request failed",
    );
    this.statusCode = statusCode;
  }
}
export function createMediaStorage(client: SupabaseClient, env: Environment) {
  const config = mediaConfiguration(env);
  return {
    from(bucket: MediaBucket) {
      if (!["free-wishlist-media", "event-media"].includes(bucket))
        throw new Error("Invalid media bucket");
      const maxBytes = bucket === "free-wishlist-media" ? 524288 : 5242880;
      function endpoint(path: string) {
        if (!mediaPath.test(path)) throw new Error("Invalid media path");
        if (config.provider !== "r2") throw new Error("R2 is unavailable");
        return config.origin + "/objects/" + bucket + "/" + path;
      }
      async function request(path: string, method: string, bytes?: Uint8Array) {
        if (config.provider !== "r2") throw new Error("R2 is unavailable");
        return fetch(endpoint(path), {
          method,
          headers: {
            Authorization: "Bearer " + config.token,
            ...(bytes ? { "Content-Type": "image/webp" } : {}),
          },
          body: bytes ? new Uint8Array(bytes) : undefined,
          redirect: "error",
          cache: "no-store",
          signal: AbortSignal.timeout(20000),
        });
      }
      return {
        async upload(
          path: string,
          bytes: Uint8Array,
          options: { contentType: string; upsert: boolean },
        ) {
          if (
            !mediaPath.test(path) ||
            !bytes.byteLength ||
            bytes.byteLength > maxBytes ||
            options.contentType !== "image/webp" ||
            options.upsert
          )
            throw new Error("Invalid media upload");
          if (config.provider === "supabase")
            return client.storage.from(bucket).upload(path, bytes, options);
          try {
            const response = await request(path, "PUT", bytes);
            await response.body?.cancel();
            return {
              error: response.ok
                ? null
                : new MediaError(String(response.status)),
            };
          } catch {
            return { error: new MediaError("503") };
          }
        },
        async download(path: string) {
          if (!mediaPath.test(path)) throw new Error("Invalid media path");
          if (config.provider === "supabase")
            return client.storage.from(bucket).download(path);
          try {
            const response = await request(path, "GET");
            if (!response.ok) {
              await response.body?.cancel();
              return {
                data: null,
                error: new MediaError(String(response.status)),
              };
            }
            const reader = response.body?.getReader();
            if (!reader) throw new Error("Empty media response");
            const chunks: Uint8Array<ArrayBuffer>[] = [];
            let length = 0;
            try {
              for (;;) {
                const next = await reader.read();
                if (next.done) break;
                length += next.value.length;
                if (length > maxBytes) {
                  await reader.cancel();
                  throw new Error("Oversized media response");
                }
                chunks.push(new Uint8Array(next.value));
              }
            } finally {
              reader.releaseLock();
            }
            if (!length) throw new Error("Empty media response");
            return {
              data: new Blob(chunks, { type: "image/webp" }),
              error: null,
            };
          } catch {
            return { data: null, error: new MediaError("503") };
          }
        },
        async remove(paths: string[]) {
          if (paths.some((path) => !mediaPath.test(path)))
            throw new Error("Invalid media path");
          if (config.provider === "supabase")
            return client.storage.from(bucket).remove(paths);
          try {
            for (const path of paths) {
              const response = await request(path, "DELETE");
              await response.body?.cancel();
              if (!response.ok)
                return { error: new MediaError(String(response.status)) };
            }
            return { error: null };
          } catch {
            return { error: new MediaError("503") };
          }
        },
      };
    },
  };
}
