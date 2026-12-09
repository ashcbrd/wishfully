"use server";
import { beginGoogleSignIn } from "@/server/google-auth";
import { attempt } from "@/server/result";

export async function signInWithGoogle() {
  return attempt(async () => ({ link: await beginGoogleSignIn() }));
}
