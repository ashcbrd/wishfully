import { open, mkdir, rm } from "node:fs/promises";
import { createHash } from "node:crypto";
import { join, resolve } from "node:path";
import { backupRequest } from "./scheduled-backup.mjs";

process.umask(0o077);
const [id, destination] = process.argv.slice(2);
if (!/^\d{13}-[a-f0-9-]{36}$/.test(id ?? "") || !destination)
  throw new Error(
    "Provide a backup ID and a new private destination directory",
  );
const root = resolve(destination);
await mkdir(root, { mode: 0o700 });
const output = join(root, "snapshot.tar.gz.age");
const file = await open(output, "wx", 0o600);
try {
  const response = await backupRequest(
    process.env,
    `/snapshots/${id}/manifest.json`,
  );
  const manifest = await response.json();
  if (
    manifest.id !== id ||
    !Array.isArray(manifest.parts) ||
    !manifest.parts.length ||
    manifest.parts.length > 40
  )
    throw new Error("Invalid backup manifest");
  for (const [index, part] of manifest.parts.entries()) {
    if (
      part.name !== `part-${String(index).padStart(5, "0")}` ||
      !/^[a-f0-9]{64}$/.test(part.sha256)
    )
      throw new Error("Invalid backup part");
    const result = await backupRequest(
      process.env,
      `/snapshots/${id}/${part.name}`,
    );
    const hash = createHash("sha256");
    let bytes = 0;
    for await (const chunk of result.body) {
      bytes += chunk.length;
      if (bytes > 20 * 1024 * 1024) throw new Error("Oversized backup part");
      hash.update(chunk);
      await file.writeFile(chunk);
    }
    if (bytes !== part.bytes || hash.digest("hex") !== part.sha256)
      throw new Error("Backup download checksum mismatch");
  }
  console.log(
    "Encrypted backup downloaded and checksums verified. Decrypt with your offline age identity, then verify-backup before restoring.",
  );
} catch {
  await rm(output, { force: true });
  console.error(
    "Backup download failed. No complete recovery archive was saved.",
  );
  process.exitCode = 1;
} finally {
  await file.close();
}
