import type { R2Bucket } from "@cloudflare/workers-types";

export interface MediaEnvironment {
  MEDIA: R2Bucket;
  MEDIA_TOKEN: string;
  AUTHORIZATION_SECRET: string;
  APP_ORIGIN: string;
  LOCAL_TESTING?: string;
  AUTHORIZATION_ORIGIN?: string;
}
const objectPath =
  /^(free-wishlist-media|event-media)\/[a-f0-9-]{36}\/[a-f0-9-]{36}\.webp$/;
const wishlistId =
  /^\/wishlists\/([a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12})$/;
const encoder = new TextEncoder();
const privateHeaders = {
  "Cache-Control": "private, no-store",
  "X-Content-Type-Options": "nosniff",
  "Referrer-Policy": "no-referrer",
  "X-Robots-Tag": "noindex, nofollow",
};
function response(status: number) {
  return new Response(null, { status, headers: privateHeaders });
}
async function bearerMatches(request: Request, secret: string) {
  if (!/^[a-f0-9]{64}$/.test(secret)) return false;
  const token = request.headers.get("authorization") ?? "";
  if (token.length !== 71) return false;
  const [a, b] = await Promise.all(
    [token, "Bearer " + secret].map((value) =>
      crypto.subtle.digest("SHA-256", encoder.encode(value)),
    ),
  );
  const left = new Uint8Array(a),
    right = new Uint8Array(b);
  let different = 0;
  for (let i = 0; i < left.length; i++) different |= left[i] ^ right[i];
  return different === 0;
}
function appOrigin(env: MediaEnvironment) {
  const url = new URL(env.APP_ORIGIN);
  const local =
    env.LOCAL_TESTING === "true" &&
    url.hostname === "127.0.0.1" &&
    url.protocol === "http:";
  if (
    (!local && url.protocol !== "https:") ||
    url.username ||
    url.password ||
    url.pathname !== "/" ||
    url.search ||
    url.hash
  )
    throw new Error("Invalid authorization origin");
  return url.origin;
}
async function readBounded(request: Request | Response, limit: number) {
  const reader = request.body?.getReader();
  if (!reader) throw new Error("Missing body");
  const chunks: Uint8Array[] = [];
  let length = 0;
  try {
    for (;;) {
      const next = await reader.read();
      if (next.done) break;
      length += next.value.length;
      if (length > limit) {
        await reader.cancel();
        throw new Error("Body too large");
      }
      chunks.push(next.value);
    }
  } finally {
    reader.releaseLock();
  }
  const bytes = new Uint8Array(length);
  let offset = 0;
  for (const chunk of chunks) {
    bytes.set(chunk, offset);
    offset += chunk.length;
  }
  return bytes;
}
async function serve(
  env: MediaEnvironment,
  key: string,
  cors: boolean,
  head: boolean,
) {
  const object = await env.MEDIA.get(key);
  if (!object) return response(404);
  if (head) await object.body.cancel();
  return new Response(
    head ? null : (object.body as unknown as ReadableStream<Uint8Array>),
    {
      headers: {
        ...privateHeaders,
        "Content-Type": "image/webp",
        "Content-Length": String(object.size),
        ...(cors
          ? {
              "Access-Control-Allow-Origin": appOrigin(env),
              "Cross-Origin-Resource-Policy": "cross-origin",
            }
          : {}),
      },
    },
  );
}
const worker = {
  async fetch(request: Request, env: MediaEnvironment): Promise<Response> {
    try {
      const url = new URL(request.url);
      if (
        url.search ||
        url.hash ||
        !/^[a-f0-9]{64}$/.test(env.MEDIA_TOKEN ?? "") ||
        !/^[a-f0-9]{64}$/.test(env.AUTHORIZATION_SECRET ?? "") ||
        env.MEDIA_TOKEN === env.AUTHORIZATION_SECRET
      )
        return response(404);
      const match = url.pathname.match(wishlistId);
      if (match) {
        if (!["GET", "HEAD"].includes(request.method)) return response(405);
        return await serveWishlistImage(match[1], request, env);
      }
      if (
        !url.pathname.startsWith("/objects/") ||
        !(await bearerMatches(request, env.MEDIA_TOKEN))
      )
        return response(404);
      const key = url.pathname.slice("/objects/".length);
      if (!objectPath.test(key)) return response(404);
      if (request.method === "GET" || request.method === "HEAD")
        return await serve(env, key, false, request.method === "HEAD");
      if (request.method === "DELETE") {
        await env.MEDIA.delete(key);
        return response(204);
      }
      if (request.method !== "PUT") return response(405);
      return await storeImage(request, env, key);
    } catch {
      return response(503);
    }
  },
};
export default worker;

async function serveWishlistImage(
  imageId: string,
  request: Request,
  env: MediaEnvironment,
) {
  const allowed = await fetch(
    (env.AUTHORIZATION_ORIGIN
      ? appOrigin({ ...env, APP_ORIGIN: env.AUTHORIZATION_ORIGIN })
      : appOrigin(env)) + "/api/wishlist-image/authorize",
    {
      method: "POST",
      headers: {
        Authorization: "Bearer " + env.AUTHORIZATION_SECRET,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ id: imageId }),
      redirect: "manual",
      signal: AbortSignal.timeout(8000),
    },
  );
  if (!allowed.ok) {
    await allowed.body?.cancel();
    return response(allowed.status === 404 ? 404 : 503);
  }
  const data = JSON.parse(
    new TextDecoder().decode(await readBounded(allowed, 1024)),
  ) as { path?: unknown };
  if (
    typeof data.path !== "string" ||
    !objectPath.test("free-wishlist-media/" + data.path)
  )
    return response(503);
  // Reauthorize every view. Never cache pixels beyond deletion or expiry.
  return await serve(
    env,
    "free-wishlist-media/" + data.path,
    true,
    request.method === "HEAD",
  );
}

async function storeImage(
  request: Request,
  env: MediaEnvironment,
  key: string,
) {
  if (request.headers.get("content-type") !== "image/webp")
    return response(415);
  const limit = key.startsWith("free-wishlist-media/") ? 524288 : 5242880;
  let bytes: Uint8Array<ArrayBuffer>;
  try {
    bytes = await readBounded(request, limit);
  } catch {
    return response(413);
  }
  if (
    bytes.length < 12 ||
    new TextDecoder().decode(bytes.slice(0, 4)) !== "RIFF" ||
    new TextDecoder().decode(bytes.slice(8, 12)) !== "WEBP"
  )
    return response(415);
  const stored = await env.MEDIA.put(key, bytes, {
    httpMetadata: { contentType: "image/webp" },
    onlyIf: { etagDoesNotMatch: "*" },
  });
  return response(stored ? 201 : 409);
}
