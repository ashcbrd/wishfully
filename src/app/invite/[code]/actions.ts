"use server";
import { redirect } from "next/navigation";
import {
  validPersonalInvite,
  rememberPersonalInvite,
} from "@/server/personal-invites";
import { limit } from "@/server/service";
export async function acceptInvite(code: string) {
  await limit("personal-invite", 30, 600);
  if (!(await validPersonalInvite(code))) redirect("/wishlists/new");
  await rememberPersonalInvite(code);
  redirect("/wishlists/new");
}
