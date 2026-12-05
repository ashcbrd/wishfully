import { readFileSync } from "node:fs";
import { createClient } from "@supabase/supabase-js";
import { z } from "zod";
if (process.env.RESTORE_READ_ONLY_WINDOW !== "confirmed" || !process.argv[2])
  throw new Error(
    "Provide current deletion ledger and confirm the isolated restore is read-only",
  );
const schema = z.object({
  events: z.array(
    z.object({
      slug: z.string().min(1).max(100),
      deleted_at: z.iso.datetime({ offset: true }),
    }),
  ),
  wishlists: z
    .array(
      z.object({
        slug: z.string().regex(/^[a-f0-9]{36}$/),
        deleted_at: z.iso.datetime({ offset: true }),
      }),
    )
    .optional(),
  accounts: z.array(
    z.object({
      user_id: z.uuid(),
      deleted_at: z.iso.datetime({ offset: true }),
    }),
  ),
});
const ledger = schema.parse(JSON.parse(readFileSync(process.argv[2], "utf8")));
const c = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL,
  process.env.SUPABASE_SERVICE_ROLE_KEY,
);
if (!ledger.wishlists) {
  const { count, error } = await c
    .from("free_wishlists")
    .select("id", { count: "exact", head: true });
  if (error || count)
    throw new Error(
      "A current deletion ledger with wishlist records is required when restoring free wishlists",
    );
}
for (const entry of ledger.wishlists ?? []) {
  const { error } = await c
    .from("free_wishlists")
    .delete()
    .eq("slug", entry.slug);
  if (error) throw error;
  const { error: recordError } = await c
    .from("free_wishlist_tombstones")
    .upsert(entry);
  if (recordError) throw recordError;
}
for (const entry of ledger.events) {
  const { error } = await c.from("events").delete().eq("slug", entry.slug);
  if (error) throw error;
  const { error: recordError } = await c.from("tombstones").upsert(entry);
  if (recordError) throw recordError;
}
for (const entry of ledger.accounts) {
  const { error } = await c
    .from("events")
    .delete()
    .eq("owner_id", entry.user_id);
  if (error) throw error;
  const { error: recordError } = await c
    .from("account_tombstones")
    .upsert(entry);
  if (recordError) throw recordError;
  const { error: deleteError } = await c.auth.admin.deleteUser(entry.user_id);
  if (deleteError && deleteError.status !== 404) throw deleteError;
}
console.log(
  "Deletion ledger replayed. Run authenticated maintenance and verify media removal before restoring traffic.",
);
