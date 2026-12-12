import { isSpecialDesign } from "@/domain/special-designs";
import { designEntitlements } from "@/server/design-entitlements";
import { z } from "zod";
import { storyTextLimits } from "@/domain/story-designs";
import { storyDesignIds } from "@/domain/design-access";
import { wishlistThemeIds } from "@/domain/wishlist-theme";
import { textLength } from "@/domain/text-limits";
import { origin } from "@/server/config";
import { readFreeWishlist, wishlistAccount } from "@/server/free-wishlists";
import { limit, consumeLimit } from "@/server/service";
import { ActionError } from "@/server/result";
import { renderStoryExport, renderStoryPreview } from "@/graphics/story-export";

export const runtime = "nodejs";
const bounded = (max: number) =>
  z.string().refine((value) => textLength(value) <= max);
const input = z
  .object({
    design: z.enum(storyDesignIds),
    theme: z.enum(wishlistThemeIds),
    text: z
      .object({
        label: bounded(storyTextLimits.label),
        headline: bounded(storyTextLimits.headline),
        note: bounded(storyTextLimits.note),
      })
      .strict(),
  })
  .strict();
const privateHeaders = {
  "Cache-Control": "private, no-store",
  "X-Robots-Tag": "noindex, nofollow",
  Vary: "Cookie",
};
const failure = (message: string, status: number) =>
  Response.json({ message }, { status, headers: privateHeaders });
let rendering = 0;
export async function POST(
  request: Request,
  { params }: { params: Promise<{ slug: string }> },
) {
  if (!validRequest(request))
    return failure("This request could not be verified.", 403);
  const preview = new URL(request.url).searchParams.get("preview") === "1";
  try {
    await limit(
      preview ? "story-preview" : "story-export",
      preview ? 120 : 240,
      300,
    );
    if (!preview) {
      const denied = await authorizeExport();
      if (denied) return denied;
      async function authorizeExport() {
        let account;
        try {
          account = await wishlistAccount();
        } catch (error) {
          if (error instanceof ActionError) return failure(error.message, 403);
          throw error;
        }
        if (!account)
          return failure("Sign in to use free-account Story designs.", 401);
        await consumeLimit("story-export-account:" + account.id, 180, 300);
      }
    }
    const parsed = await readStoryInput();
    if (parsed instanceof Response) return parsed;
    async function readStoryInput() {
      const reader = request.body?.getReader();
      if (!reader) return failure("Choose a valid Story design.", 400);
      const signal = AbortSignal.any([
        request.signal,
        AbortSignal.timeout(10_000),
      ]);
      const abort = () => {
        void reader.cancel().catch(() => undefined);
      };
      signal.addEventListener("abort", abort, { once: true });
      let size = 0;
      const parts: Uint8Array[] = [];
      try {
        for (;;) {
          signal.throwIfAborted();
          const part = await reader.read();
          signal.throwIfAborted();
          if (part.done) break;
          size += part.value.byteLength;
          if (size > 4096) {
            await reader.cancel();
            return failure("Your Story text is too long.", 413);
          }
          parts.push(part.value);
        }
      } finally {
        signal.removeEventListener("abort", abort);
        reader.releaseLock();
      }
      const parsed = input.safeParse(
        JSON.parse(Buffer.concat(parts).toString("utf8")),
      );
      if (!parsed.success)
        return failure(
          "Choose a valid design, color and shorter Story text.",
          400,
        );

      return parsed;
    }
    const locked = await specialExportDenied(parsed.data.design, preview);
    if (locked) return locked;
    const { slug } = await params;
    const wishlist = await readFreeWishlist(slug);
    if (!wishlist) return failure("This wishlist is no longer available.", 404);
    request.signal.throwIfAborted();
    if (rendering >= 3)
      return failure("Story images are busy. Try again in a moment.", 429);
    rendering++;
    try {
      const { design, theme, text } = parsed.data;
      const content = {
        label: text.label.trim(),
        headline: text.headline.trim() || wishlist.title,
        note: text.note.trim(),
      };
      const png = preview
        ? await renderStoryPreview(design, content, theme)
        : await renderStoryExport(
            design,
            content,
            theme,
            origin() + "/wishlists/" + wishlist.slug,
          );
      return new Response(new Uint8Array(png), {
        headers: {
          ...privateHeaders,
          "Content-Type": "image/png",
          "Content-Disposition": `inline; filename="wishfully-${design}-${preview ? "preview" : "story"}.png"`,
        },
      });
    } finally {
      rendering--;
    }
  } catch (error) {
    if (
      error instanceof DOMException &&
      ["AbortError", "TimeoutError"].includes(error.name)
    )
      return failure("The Story request timed out. Please try again.", 408);
    if (error instanceof SyntaxError)
      return failure("Choose a valid Story design.", 400);
    return failure(
      error instanceof ActionError
        ? error.message
        : "Your Story could not be created. Please try again.",
      error instanceof ActionError ? 429 : 500,
    );
  }
}

function validRequest(request: Request) {
  return (
    request.headers.get("origin") === origin() &&
    request.headers.get("content-type")?.split(";")[0] === "application/json"
  );
}
async function specialExportDenied(design: string, preview: boolean) {
  if (preview || !isSpecialDesign(design)) return null;
  const account = await wishlistAccount();
  const access = await designEntitlements(account?.id);
  return access.unlocked.includes(design)
    ? null
    : failure(
        "This Story design is locked. Check referral progress or Christmas availability.",
        403,
      );
}
