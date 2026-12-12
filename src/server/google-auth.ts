import "server-only";
import {
  inviteIntent,
  pendingPersonalInvite,
  acceptPersonalInvite,
} from "./personal-invites";
import { cookies } from "next/headers";
import { z } from "zod";
import { db } from "@/lib/supabase";
import { eventsEnabled } from "@/domain/launch";
import { origin, required } from "./config";
import { encrypt, decrypt } from "./credentials";
import {
  pendingWishlistClaim,
  setWishlistClaim,
} from "./free-wishlist-browser";
import { claimWishlist } from "./wishlist-auth";
import { wishlistAccount } from "./free-wishlists";
import { limit } from "./service";
import { designReturnPath } from "@/domain/design-access";
import { pendingDesignReturn, setDesignReturn } from "./design-return";
import { ActionError } from "./result";

export const googleAuthEnabled = () =>
  process.env.ENABLE_GOOGLE_AUTH === "true";
const cookieName = () =>
  process.env.NODE_ENV === "production"
    ? "__Host-wishfully_google"
    : "wishfully_google";
const intentSchema = z.object({
  flowId: z.string().regex(/^[A-Za-z0-9_-]{8,64}$/),
  claim: z
    .string()
    .regex(/^[a-f0-9]{64}$/)
    .nullable(),
  expires: z.number().int(),
  designReturn: designReturnPath.nullish(),
  invite: inviteIntent.nullish(),
});
const callbackPath = "/auth/google/callback";
async function saveIntent(value: string | null) {
  (await cookies()).set(cookieName(), value ?? "", {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: value ? 600 : 0,
  });
}

export async function cancelGoogleSignIn() {
  await saveIntent(null);
}

export async function beginGoogleSignIn() {
  if (!googleAuthEnabled())
    throw new ActionError(
      "Google sign-in is temporarily unavailable. Please try again later.",
    );
  await limit("google-sign-in", 20, 600);
  const client = await db();
  const callback = origin() + callbackPath;
  const { data, error } = await client.auth.signInWithOAuth({
    provider: "google",
    options: {
      redirectTo: callback,
      skipBrowserRedirect: true,
      queryParams: { prompt: "select_account" },
    },
  });
  if (error || !data.url)
    throw new ActionError(
      "We couldn’t start Google sign-in. Please try again.",
    );
  // Only the configured Supabase authorization endpoint may leave this action.
  const target = new URL(data.url);
  const expected = new URL(
    "/auth/v1/authorize",
    required("NEXT_PUBLIC_SUPABASE_URL"),
  );
  if (
    target.origin !== expected.origin ||
    target.pathname !== expected.pathname ||
    target.username ||
    target.password ||
    target.hash ||
    target.searchParams.get("provider") !== "google" ||
    target.searchParams.get("redirect_to") !== callback
  )
    throw new Error("Unexpected authentication destination");
  const intent = intentSchema.parse({
    flowId: data.flowId,
    claim: await pendingWishlistClaim(),
    expires: Date.now() + 600000,
    designReturn: await pendingDesignReturn(),
    invite: await pendingPersonalInvite(),
  });
  // Bind this attempt to its PKCE verifier and selected wishlist, never a URL token.
  await saveIntent(encrypt(JSON.stringify(intent)));
  return target.href;
}

export async function completeGoogleSignIn(params: URLSearchParams) {
  const raw = (await cookies()).get(cookieName())?.value;
  await saveIntent(null);
  if (!googleAuthEnabled()) return "/login?error=google_unavailable";
  if (params.has("error"))
    return params.get("error") === "access_denied"
      ? "/login?error=google_cancelled"
      : "/login?error=google_failed";
  let intent: z.infer<typeof intentSchema>;
  try {
    intent = intentSchema.parse(JSON.parse(decrypt(raw ?? "")));
    if (intent.expires <= Date.now()) return "/login?error=google_expired";
  } catch {
    return "/login?error=google_expired";
  }
  const code = params.get("code");
  if (!code || code.length > 4096) return "/login?error=google_failed";
  const client = await db();
  const { data, error } = await client.auth.exchangeCodeForSession(code, {
    flowId: intent.flowId,
  });
  if (error || !data.user) return "/login?error=google_expired";
  try {
    await acceptPersonalInvite(data.user.id, intent.invite);
    if (intent.claim) {
      const destination = await claimWishlist(intent.claim);
      if ((await pendingWishlistClaim()) === intent.claim)
        await setWishlistClaim(null);
      await setDesignReturn(null);
      return intent.designReturn ?? destination;
    }
    if (!(await wishlistAccount())) return "/login?error=google_failed";
    await setDesignReturn(null);
    return (
      intent.designReturn ??
      (intent.invite
        ? "/wishlists/new"
        : eventsEnabled
          ? "/dashboard"
          : "/wishlists/mine")
    );
  } catch {
    return "/login?error=google_save";
  }
}
