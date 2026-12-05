import "server-only";
import { randomUUID } from "node:crypto";
import type { Result } from "@/app/forms";
export const field = (f: FormData, k: string) => String(f.get(k) ?? "");
export async function attempt(fn: () => Promise<Result>): Promise<Result> {
  try {
    return await fn();
  } catch (error) {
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
        "Unable to complete this request. Check access, inputs, or server configuration. Reference: " +
        id,
    };
  }
}
