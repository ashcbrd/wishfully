import { test } from "node:test";
import assert from "node:assert/strict";
import { mkdtemp, mkdir, writeFile, rm, symlink } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileRecord, verifyBackup } from "../scripts/backup-files.mjs";

async function fixture(run) {
  const root = await mkdtemp(join(tmpdir(), "wishlist-backup-"));
  try {
    await writeFile(join(root, "database.dump"), "disposable archive fixture");
    await writeFile(
      join(root, "deletion-ledger.json"),
      '{"events":[],"accounts":[]}',
    );
    const manifest = {
      version: 2,
      createdAt: new Date().toISOString(),
      note: "fixture",
      files: await Promise.all(
        ["database.dump", "deletion-ledger.json"].map((p) =>
          fileRecord(root, p),
        ),
      ),
    };
    await writeFile(join(root, "manifest.json"), JSON.stringify(manifest));
    await run(root, manifest);
  } finally {
    await rm(root, { recursive: true, force: true });
  }
}
test("backup verification detects corruption, missing files and duplicate entries", () =>
  fixture(async (root, manifest) => {
    assert.equal((await verifyBackup(root)).files.length, 2);
    await writeFile(join(root, "database.dump"), "corrupted archive");
    await assert.rejects(verifyBackup(root), /integrity mismatch/);
    await rm(join(root, "database.dump"));
    await assert.rejects(verifyBackup(root), /ENOENT/);
    manifest.files.push(manifest.files[0]);
    await writeFile(join(root, "manifest.json"), JSON.stringify(manifest));
    await assert.rejects(verifyBackup(root), /duplicate/);
  }));
test("backup verification rejects traversal, unsafe paths and symlinked objects", () =>
  fixture(async (root, manifest) => {
    manifest.files[0].path = "../database.dump";
    await writeFile(join(root, "manifest.json"), JSON.stringify(manifest));
    await assert.rejects(verifyBackup(root));
    await assert.rejects(fileRecord(root, "/etc/passwd"));
    const id = "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa";
    await mkdir(join(root, "media"));
    await symlink(root, join(root, "media", id));
    await assert.rejects(
      fileRecord(root, `media/${id}/${id}.webp`),
      /without symlinks/,
    );
  }));
test("backup verification includes free wishlist photos without loosening path validation", () =>
  fixture(async (root, manifest) => {
    const id = "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa";
    const path = `free-media/${id}/${id}.webp`;
    await mkdir(join(root, "free-media", id), { recursive: true });
    await writeFile(join(root, path), "disposable photo");
    manifest.files.push(await fileRecord(root, path));
    await writeFile(join(root, "manifest.json"), JSON.stringify(manifest));
    assert.equal((await verifyBackup(root)).files.length, 3);
    await assert.rejects(fileRecord(root, `free-media/../${id}.webp`));
  }));
