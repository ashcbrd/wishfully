import "server-only";
import { cookies } from "next/headers";
import { designReturnPath } from "@/domain/design-access";
const name =
  process.env.NODE_ENV === "production"
    ? "__Host-wishfully_design_return"
    : "wishfully_design_return";
export async function pendingDesignReturn() {
  const parsed = designReturnPath.safeParse((await cookies()).get(name)?.value);
  return parsed.success ? parsed.data : null;
}
export async function setDesignReturn(path: string | null) {
  (await cookies()).set(
    name,
    path === null ? "" : designReturnPath.parse(path),
    {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
      path: "/",
      maxAge: path ? 600 : 0,
    },
  );
}
