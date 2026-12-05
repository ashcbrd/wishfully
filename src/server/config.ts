import "server-only";
export function required(name: string) {
  const value = process.env[name];
  if (!value) throw new Error(`Missing server configuration: ${name}`);
  return value;
}
export function origin() {
  const u = new URL(process.env.APP_ORIGIN ?? "http://127.0.0.1:3000");
  if (process.env.NODE_ENV === "production" && u.protocol !== "https:")
    throw new Error("APP_ORIGIN must use HTTPS");
  return u.origin;
}
export function emailEnabled() {
  return Boolean(
    process.env.RESEND_API_KEY &&
    process.env.EMAIL_FROM &&
    process.env.DATA_ENCRYPTION_KEY,
  );
}
