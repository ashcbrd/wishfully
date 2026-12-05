import { it, expect, vi, afterEach } from "vitest";
vi.mock("server-only", () => ({}));
import {
  encrypt,
  decrypt,
  emailDigest,
  validToken,
  token,
} from "../src/server/credentials";
afterEach(() => vi.unstubAllEnvs());
it("authenticates encrypted recovery data and rejects tampering or wrong keys", () => {
  vi.stubEnv("DATA_ENCRYPTION_KEY", Buffer.alloc(32, 1).toString("base64"));
  const clear = JSON.stringify({
    email: "guest@example.test",
    secret: token(),
  });
  const ciphertext = encrypt(clear);
  expect(ciphertext).not.toContain("guest");
  expect(decrypt(ciphertext)).toBe(clear);
  const bytes = Buffer.from(ciphertext, "base64");
  bytes[bytes.length - 1] ^= 1;
  expect(() => decrypt(bytes.toString("base64"))).toThrow();
  vi.stubEnv("DATA_ENCRYPTION_KEY", Buffer.alloc(32, 2).toString("base64"));
  expect(() => decrypt(ciphertext)).toThrow();
});
it("uses bounded random bearer credentials and keyed email lookup", () => {
  vi.stubEnv("DATA_ENCRYPTION_KEY", Buffer.alloc(32, 1).toString("base64"));
  const first = token();
  expect(validToken(first)).toBe(true);
  expect(token()).not.toBe(first);
  expect(validToken(first + "a")).toBe(false);
  const lookup = emailDigest("guest@example.test");
  vi.stubEnv("DATA_ENCRYPTION_KEY", Buffer.alloc(32, 2).toString("base64"));
  expect(emailDigest("guest@example.test")).not.toBe(lookup);
});
