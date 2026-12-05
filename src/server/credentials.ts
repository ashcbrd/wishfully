import "server-only";
import {
  createHmac,
  createHash,
  randomBytes,
  createCipheriv,
  createDecipheriv,
} from "node:crypto";
import { required } from "./config";
export const digest = (value: string) =>
  createHash("sha256").update(value).digest("hex");
export const token = () => randomBytes(32).toString("hex");
export function validToken(value: string) {
  return /^[a-f0-9]{64}$/.test(value);
}
function key() {
  const k = Buffer.from(required("DATA_ENCRYPTION_KEY"), "base64");
  if (k.length !== 32) throw new Error("Encryption key must be 32 bytes");
  return k;
}
export function encrypt(value: string) {
  const iv = randomBytes(12);
  const c = createCipheriv("aes-256-gcm", key(), iv);
  const body = Buffer.concat([c.update(value, "utf8"), c.final()]);
  return Buffer.concat([iv, c.getAuthTag(), body]).toString("base64");
}
export function decrypt(value: string) {
  const raw = Buffer.from(value, "base64");
  if (raw.length < 28) throw new Error("Invalid ciphertext");
  const c = createDecipheriv("aes-256-gcm", key(), raw.subarray(0, 12));
  c.setAuthTag(raw.subarray(12, 28));
  return Buffer.concat([c.update(raw.subarray(28)), c.final()]).toString(
    "utf8",
  );
}

export const emailDigest = (email: string) =>
  createHmac("sha256", key())
    .update("recovery-email:" + email)
    .digest("hex");
