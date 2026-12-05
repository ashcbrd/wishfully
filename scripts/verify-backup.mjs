import { verifyBackup } from "./backup-files.mjs";
if (!process.argv[2]) throw new Error("Provide backup directory");
const manifest = await verifyBackup(process.argv[2]);
console.log(
  `Verified ${manifest.files.length} backup files. Checksums detect corruption, not authenticity; trust the backup source separately.`,
);
