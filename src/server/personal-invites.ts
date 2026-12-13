import "server-only";
import { cookies } from "next/headers";
import { z } from "zod";
import { encrypt, decrypt } from "./credentials";
import { service } from "./service";

const inviteCode = z.string().regex(/^[a-f0-9]{36}$/);
export const inviteIntent = z.object({
  code: inviteCode,
  visited: z.number().int(),
});
const cookieName =
  process.env.NODE_ENV === "production"
    ? "__Host-wishfully_invite"
    : "wishfully_invite";
export async function pendingPersonalInvite() {
  const raw = (await cookies()).get(cookieName)?.value;
  if (!raw) return null;
  try {
    const value = inviteIntent.parse(JSON.parse(decrypt(raw)));
    return value.visited <= Date.now() &&
      value.visited > Date.now() - 30 * 86400000
      ? value
      : null;
  } catch {
    return null;
  }
}
export async function validPersonalInvite(code: string) {
  if (!inviteCode.safeParse(code).success) return false;
  const { data, error } = await service()
    .from("wishlist_invite_links")
    .select("account_owner")
    .eq("code", code)
    .maybeSingle();
  if (error) throw new Error("Invites unavailable");
  if (!data) return false;
  const { data: active, error: accountError } = await service().rpc(
    "active_wishlist_account",
    { account_owner: data.account_owner },
  );
  if (accountError) throw new Error("Invites unavailable");
  return active === true;
}
export async function rememberPersonalInvite(code: string) {
  if (await pendingPersonalInvite()) return;
  (await cookies()).set(
    cookieName,
    encrypt(JSON.stringify({ code, visited: Date.now() })),
    {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
      path: "/",
      maxAge: 30 * 86400,
    },
  );
}
export async function acceptPersonalInvite(
  accountId: string,
  invite: z.infer<typeof inviteIntent> | null | undefined,
) {
  if (!invite) return;
  const { error } = await service().rpc("accept_wishlist_invite", {
    invited_account: accountId,
    invite_code: invite.code,
    first_visit: new Date(invite.visited).toISOString(),
  });
  if (error) throw new Error("Invite could not be saved");
  (await cookies()).set(cookieName, "", {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: 0,
  });
}
export async function personalInviteLink(accountId: string) {
  const { data, error } = await service().rpc("personal_wishlist_invite", {
    account_owner: accountId,
  });
  if (error || !inviteCode.safeParse(data).success)
    throw new Error("Invite link unavailable");
  return "/invite/" + data;
}
