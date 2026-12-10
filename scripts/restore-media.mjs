import { createMediaStorage } from "../src/server/media-store.ts";
import { readFile } from "node:fs/promises";
import { join, resolve } from "node:path";
import { createHash } from "node:crypto";
import { createClient } from "@supabase/supabase-js";
import { mediaSources } from "./media-sources.mjs";
import { verifyBackup } from "./backup-files.mjs";
if (process.env.RESTORE_READ_ONLY_WINDOW !== "confirmed" || !process.argv[2])
  throw new Error(
    "Provide backup directory and confirm the isolated restore is read-only",
  );
const root = resolve(process.argv[2]);
const manifest = await verifyBackup(root);
const client = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL,
  process.env.SUPABASE_SERVICE_ROLE_KEY,
  {
    auth: { persistSession: false, autoRefreshToken: false },
  },
);
let restored = 0,
  existing = 0,
  skipped = 0;
for (const entry of manifest.files) {
  const source = mediaSources.find((value) =>
    entry.path.startsWith(value.directory + "/"),
  );
  if (!source) continue;
  const path = entry.path.slice(source.directory.length + 1);
  const { data: record, error: lookupError } = await client
    .from(source.table)
    .select(source.parent + ",ready")
    .eq("path", path)
    .maybeSingle();
  if (lookupError) throw lookupError;
  // Replay the newest deletion ledger first. Never resurrect orphaned or unfinished objects.
  if (!record?.[source.parent] || !record.ready) {
    skipped++;
    continue;
  }
  const bucket = createMediaStorage(client, process.env).from(source.bucket);
  const { data: current, error: downloadError } = await bucket.download(path);
  if (current) {
    const bytes = Buffer.from(await current.arrayBuffer());
    if (
      bytes.length !== entry.bytes ||
      createHash("sha256").update(bytes).digest("hex") !== entry.sha256
    )
      throw new Error(
        "Destination object differs; refusing to overwrite: " + path,
      );
    existing++;
    continue;
  }
  // Supabase Storage reports Object not found as 400/404 depending on deployment.
  if (
    !downloadError ||
    !(
      String(downloadError.statusCode) === "404" ||
      (String(downloadError.statusCode) === "400" &&
        downloadError.message === "Object not found")
    )
  )
    throw downloadError ?? new Error("Unexpected storage response");
  const bytes = await readFile(join(root, entry.path));
  if (
    bytes.length !== entry.bytes ||
    createHash("sha256").update(bytes).digest("hex") !== entry.sha256
  )
    throw new Error("Backup changed after verification");
  const { error: uploadError } = await bucket.upload(path, bytes, {
    contentType: "image/webp",
    upsert: false,
  });
  if (uploadError) throw uploadError;
  restored++;
}
console.log(JSON.stringify({ restored, existing, skipped }));
