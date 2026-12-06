import "server-only";
import { randomUUID } from "node:crypto";
import type { Result } from "@/app/forms";
export const field = (f: FormData, k: string) => String(f.get(k) ?? "");
/** Only explicit application messages may cross this error boundary. */
export class ActionError extends Error {}
export async function attempt(fn: () => Promise<Result>): Promise<Result> {
  try {
    return await fn();
  } catch (error) {
    if (error instanceof ActionError) return { error: error.message };
    const id = randomUUID();
    console.error(
      JSON.stringify({
        event: "operation_failed",
        id,
        type: error instanceof Error ? error.name : "Unknown",
      }),
    );
    return {
      error:
        "We couldn’t complete that request. Please try again later. Error reference: " +
        id,
    };
  }
}
