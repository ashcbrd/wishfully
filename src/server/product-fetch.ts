import "server-only";
import { lookup } from "node:dns/promises";
import type { LookupAddress } from "node:dns";
import { request } from "node:https";
import { checkServerIdentity } from "node:tls";
import { createBrotliDecompress, createGunzip, createInflate } from "node:zlib";
import ipaddr from "ipaddr.js";

function addressesFor(hostname: string, signal: AbortSignal) {
  signal.throwIfAborted();
  return new Promise<LookupAddress[]>((resolve, reject) => {
    const abort = () => reject(new Error("Product lookup timed out"));
    signal.addEventListener("abort", abort, { once: true });
    lookup(hostname, { all: true, verbatim: true })
      .then(resolve, reject)
      .finally(() => signal.removeEventListener("abort", abort));
  });
}

export function isPublicAddress(address: string) {
  if (!ipaddr.isValid(address)) return false;
  const ip = ipaddr.parse(address);
  return (
    ip.range() === "unicast" &&
    (ip.kind() === "ipv4" || ip.match(ipaddr.parse("2000::"), 3))
  );
}

/** Pin the socket to a validated IP, retaining the original TLS identity.
 * No cookies, auth headers, automatic redirects, retries or unchecked DNS lookup. */
async function get(url: URL, maximum: number, signal: AbortSignal) {
  signal.throwIfAborted();
  const addresses = await addressesFor(url.hostname, signal);
  signal.throwIfAborted();
  if (
    !addresses.length ||
    addresses.some(({ address }) => !isPublicAddress(address))
  )
    throw new Error("Non-public destination");
  const address =
    addresses.find((entry) => entry.family === 4) ?? addresses[0]!;
  return new Promise<{
    bytes: Buffer;
    location?: string;
    status: number;
    type: string;
  }>((resolve, reject) => {
    const req = request(
      {
        hostname: address.address,
        family: address.family,
        port: 443,
        servername: url.hostname,
        checkServerIdentity: (_host, cert) =>
          checkServerIdentity(url.hostname, cert),
        path: url.pathname + url.search,
        method: "GET",
        agent: false,
        signal,
        headers: {
          Host: url.hostname,
          "User-Agent": "Wishfully/1.0 (product preview)",
          Accept: "text/html,image/webp,image/png,image/jpeg;q=0.9",
          "Accept-Encoding": "gzip, deflate, br",
        },
      },
      (response) => {
        const status = response.statusCode ?? 0;
        const type = String(response.headers["content-type"] ?? "")
          .split(";")[0]!
          .trim()
          .toLowerCase();
        const location = response.headers.location;
        if ([301, 302, 303, 307, 308].includes(status)) {
          response.destroy();
          resolve({ bytes: Buffer.alloc(0), location, status, type });
          return;
        }
        if (
          status !== 200 ||
          Number(response.headers["content-length"] ?? 0) > maximum
        ) {
          response.destroy();
          reject(new Error("Product response unavailable"));
          return;
        }
        const encoding = response.headers["content-encoding"];
        const decoder =
          encoding === "gzip"
            ? createGunzip()
            : encoding === "br"
              ? createBrotliDecompress()
              : encoding === "deflate"
                ? createInflate()
                : null;
        if (encoding && encoding !== "identity" && !decoder) {
          response.destroy();
          reject(new Error("Unsupported encoding"));
          return;
        }
        const stream = decoder ? response.pipe(decoder) : response;
        let received = 0;
        let expanded = 0;
        const chunks: Buffer[] = [];
        const fail = () => {
          response.destroy();
          decoder?.destroy();
          reject(new Error("Product response interrupted or too large"));
        };
        response.on("data", (chunk: Buffer) => {
          received += chunk.length;
          if (received > maximum) fail();
        });
        response.on("error", fail);
        response.on("aborted", fail);
        stream.on("error", fail);
        stream.on("data", (chunk: Buffer) => {
          expanded += chunk.length;
          if (expanded > maximum) fail();
          else chunks.push(chunk);
        });
        stream.on("end", () =>
          resolve({ bytes: Buffer.concat(chunks), status, type }),
        );
      },
    );
    req.on("error", reject);
    req.end();
  });
}

export async function fetchProductResource(
  initial: URL,
  allowed: (url: URL) => boolean,
  maximum: number,
  signal: AbortSignal,
) {
  let url = initial;
  const seen = new Set<string>();
  for (let redirects = 0; redirects <= 4; redirects++) {
    if (
      url.protocol !== "https:" ||
      url.port ||
      url.username ||
      url.password ||
      !allowed(url) ||
      seen.has(url.href)
    )
      throw new Error("Disallowed product destination");
    seen.add(url.href);
    const result = await get(url, maximum, signal);
    if (result.status === 200) return { ...result, url };
    if (!result.location) break;
    url = new URL(result.location, url);
  }
  throw new Error("Too many product redirects");
}
