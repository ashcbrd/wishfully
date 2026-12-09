import { beforeEach, expect, it, vi } from "vitest";
import { EventEmitter } from "node:events";
import { Readable } from "node:stream";
import { gzipSync } from "node:zlib";
import type { RequestOptions } from "node:https";
import type { IncomingMessage } from "node:http";
const mocks = vi.hoisted(() => ({ lookup: vi.fn(), request: vi.fn() }));
vi.mock("server-only", () => ({}));
vi.mock("node:dns/promises", () => ({ lookup: mocks.lookup }));
vi.mock("node:https", () => ({ request: mocks.request }));
import {
  fetchProductResource,
  isPublicAddress,
} from "../src/server/product-fetch";
const url = new URL("https://shopee.ph/product/1/2");
const allowed = (target: URL) => target.hostname === "shopee.ph";
function response(body: Buffer, status = 200, headers = {}) {
  return Object.assign(Readable.from([body]), {
    statusCode: status,
    headers: { "content-type": "text/html", ...headers },
  }) as IncomingMessage;
}
function serve(...responses: IncomingMessage[]) {
  mocks.request.mockImplementation(
    (
      _options: RequestOptions,
      callback: (response: IncomingMessage) => void,
    ) => {
      const req = Object.assign(new EventEmitter(), {
        end: () => queueMicrotask(() => callback(responses.shift()!)),
      });
      return req;
    },
  );
}
beforeEach(() => {
  vi.resetAllMocks();
  mocks.lookup.mockResolvedValue([{ address: "93.184.215.14", family: 4 }]);
});

it("rejects private, mapped, special-purpose and multicast IPs", () => {
  for (const ip of [
    "127.0.0.1",
    "0.0.0.0",
    "10.1.2.3",
    "172.16.0.1",
    "192.168.1.1",
    "169.254.169.254",
    "100.64.0.1",
    "224.0.0.1",
    "198.18.0.1",
    "::1",
    "fc00::1",
    "fe80::1",
    "ff02::1",
    "::ffff:127.0.0.1",
    "64:ff9b::a9fe:a9fe",
    "2001:db8::1",
  ])
    expect(isPublicAddress(ip), ip).toBe(false);
  expect(isPublicAddress("93.184.215.14")).toBe(true);
  expect(isPublicAddress("2606:4700:4700::1111")).toBe(true);
});

it("pins the connected IP while preserving the retailer Host and TLS identity", async () => {
  serve(response(Buffer.from("product")));
  expect(
    (
      await fetchProductResource(url, allowed, 1000, AbortSignal.timeout(1000))
    ).bytes.toString(),
  ).toBe("product");
  const options = mocks.request.mock.calls[0]![0];
  expect(options.hostname).toBe("93.184.215.14");
  expect(options.servername).toBe("shopee.ph");
  expect(options.headers.Host).toBe("shopee.ph");
  expect(options.headers.Cookie).toBeUndefined();
  expect(options.agent).toBe(false);
});

it("checks every DNS answer and rejects redirects outside the store before connecting", async () => {
  mocks.lookup.mockResolvedValueOnce([
    { address: "93.184.215.14", family: 4 },
    { address: "127.0.0.1", family: 4 },
  ]);
  await expect(
    fetchProductResource(url, allowed, 1000, AbortSignal.timeout(1000)),
  ).rejects.toThrow("Non-public");
  expect(mocks.request).not.toHaveBeenCalled();
  serve(
    response(Buffer.alloc(0), 302, {
      location: "https://169.254.169.254/latest",
    }),
  );
  await expect(
    fetchProductResource(url, allowed, 1000, AbortSignal.timeout(1000)),
  ).rejects.toThrow("Disallowed");
  expect(mocks.request).toHaveBeenCalledTimes(1);
});

it("bounds both raw and decompressed response sizes", async () => {
  serve(response(Buffer.alloc(1001)));
  await expect(
    fetchProductResource(url, allowed, 1000, AbortSignal.timeout(1000)),
  ).rejects.toThrow("too large");
  serve(
    response(gzipSync(Buffer.alloc(10001)), 200, {
      "content-encoding": "gzip",
    }),
  );
  await expect(
    fetchProductResource(url, allowed, 1000, AbortSignal.timeout(1000)),
  ).rejects.toThrow("too large");
});

it("stops DNS waits when the request is canceled", async () => {
  mocks.lookup.mockImplementation(() => new Promise(() => {}));
  const controller = new AbortController();
  const result = fetchProductResource(url, allowed, 1000, controller.signal);
  controller.abort();
  await expect(result).rejects.toThrow();
  expect(mocks.request).not.toHaveBeenCalled();
});
