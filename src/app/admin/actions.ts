"use server";
import { revalidatePath } from "next/cache";
import { admin } from "@/server/admin";
import { service } from "@/server/service";
import { attempt, field } from "@/server/result";
import type { Result } from "../forms";
export async function moderate(reportId: string, _: Result, f: FormData) {
  return attempt(async () => {
    const { user } = await admin();
    const { data, error } = await service().rpc("moderate_report", {
      report_id: reportId,
      block_event: field(f, "block") === "on",
      actor_id: user.id,
    });
    if (error || !data) throw new Error("Moderation failed");
    revalidatePath("/admin");
    return { success: "Report resolved and action audited." };
  });
}
