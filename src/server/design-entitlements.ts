import "server-only";
import { service } from "./service";
import {
  christmasAvailable,
  referralDesigns,
  referralGoal,
  type SpecialDesign,
} from "@/domain/special-designs";
export async function designEntitlements(accountId?: string) {
  if (!accountId) return { referrals: 0, unlocked: [] as SpecialDesign[] };
  const { data, error } = await service().rpc("wishlist_referral_count", {
    account_owner: accountId,
  });
  if (error) throw new Error("Design access unavailable");
  const referrals = Number(data ?? 0);
  return {
    referrals,
    unlocked: [
      ...(referrals >= referralGoal ? referralDesigns : []),
      ...(christmasAvailable() ? ["christmas" as const] : []),
    ],
  };
}
