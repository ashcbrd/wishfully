import "server-only";
import { cookies } from "next/headers";
import { service } from "./service";
import { digest, token, validToken } from "./credentials";
export const guestCookieName = () =>
  process.env.NODE_ENV === "production"
    ? "__Host-guest_session"
    : "guest_session";
export async function guestSession() {
  const jar = await cookies();
  const prior = jar.get(guestCookieName())?.value;

  if (prior && validToken(prior)) {
    const { data, error } = await service().rpc("open_guest_session", {
      session_digest: digest(prior),
    });
    if (error) throw error;
    if (data) return prior;
  }
  const value = token();
  const { error } = await service().rpc("open_guest_session", {
    session_digest: digest(value),
  });
  if (error) throw error;
  jar.set(guestCookieName(), value, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: 60 * 86400,
  });
  return value;
}
