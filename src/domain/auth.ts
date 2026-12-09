import { z } from "zod";

export const authEmail = z
  .string()
  .trim()
  .toLowerCase()
  .pipe(z.email().max(254));
export const loginPassword = z.string().min(1).max(1024);
export const newPassword = loginPassword.min(12);
