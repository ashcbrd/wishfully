import { createReadStream } from "node:fs";
import { lstat, readFile } from "node:fs/promises";
import { createHash } from "node:crypto";
import { join, resolve } from "node:path";
import { z } from "zod";

const mediaPath = /^(?:media|free-media)\/[a-f0-9-]{36}\/[a-f0-9-]{36}\.webp$/;
const fileSchema = z
  .object({
    path: z
      .string()
      .refine(
        (p) =>
          p === "database.dump" ||
          p === "deletion-ledger.json" ||
          mediaPath.test(p),
      ),
    bytes: z.number().int().nonnegative(),
    sha256: z.string().regex(/^[a-f0-9]{64}$/),
  })
  .strict();
const manifestSchema = z
  .object({
    version: z.literal(2),
    createdAt: z.iso.datetime(),
    files: z.array(fileSchema).min(2),
    note: z.string(),
  })
  .strict();

export async function fileRecord(root, relative) {
  fileSchema.shape.path.parse(relative);
  let path = resolve(root);
  if (
    !(await lstat(path)).isDirectory() ||
    (await lstat(path)).isSymbolicLink()
  )
    throw new Error("Backup root must be a real directory");
  const parts = relative.split("/");
  for (let i = 0; i < parts.length; i++) {
    path = join(path, parts[i]);
    const stat = await lstat(path);
    if (
      stat.isSymbolicLink() ||
      (i === parts.length - 1 ? !stat.isFile() : !stat.isDirectory())
    )
      throw new Error("Backup entry must be a regular file without symlinks");
  }
  const hash = createHash("sha256");
  let bytes = 0;
  for await (const chunk of createReadStream(path)) {
    bytes += chunk.length;
    hash.update(chunk);
  }
  return { path: relative, bytes, sha256: hash.digest("hex") };
}

export async function verifyBackup(root) {
  const manifestPath = join(resolve(root), "manifest.json");
  const stat = await lstat(manifestPath);
  if (!stat.isFile() || stat.isSymbolicLink() || stat.size > 32 * 1024 * 1024)
    throw new Error("Invalid backup manifest");
  const manifest = manifestSchema.parse(
    JSON.parse(await readFile(manifestPath, "utf8")),
  );
  const paths = new Set(manifest.files.map((file) => file.path));
  if (
    paths.size !== manifest.files.length ||
    !paths.has("database.dump") ||
    !paths.has("deletion-ledger.json")
  )
    throw new Error("Backup manifest has duplicate or missing required files");
  for (const expected of manifest.files) {
    const actual = await fileRecord(root, expected.path);
    if (actual.bytes !== expected.bytes || actual.sha256 !== expected.sha256)
      throw new Error("Backup integrity mismatch: " + expected.path);
  }
  return manifest;
}
