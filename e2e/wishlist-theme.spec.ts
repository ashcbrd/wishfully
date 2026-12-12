import { designTestAccount } from "./design-account";
import { test, expect } from "@playwright/test";
import { createClient } from "@supabase/supabase-js";
import { createHash, randomBytes, randomUUID } from "node:crypto";

test("wishlist palettes preview locally, persist publicly and reject stale saves", async ({
  page,
  context,
}, testInfo) => {
  test.setTimeout(150_000);
  if (
    process.env.TEST_DATABASE_IS_DISPOSABLE !== "1" ||
    process.env.NEXT_PUBLIC_SUPABASE_URL !== "http://127.0.0.1:54321"
  )
    throw new Error("Disposable default local backend required");
  const service = createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL,
    process.env.SUPABASE_SERVICE_ROLE_KEY!,
  );
  const token = randomBytes(32).toString("hex");
  const credential = createHash("sha256").update(token).digest("hex");
  const slug = randomBytes(18).toString("hex");
  const { data: id, error } = await service.rpc("create_free_wishlist", {
    public_slug: slug,
    credential,
    list_title: "A few birthday wishes",
    list_message: "Thank you for thinking of me.",
  });
  if (error) throw error;
  const ip = randomBytes(2);
  await context.setExtraHTTPHeaders({
    "x-forwarded-for": `198.19.${ip[0]}.${ip[1]}`,
  });
  const visitor = await context.newPage();
  const account = await designTestAccount(service);
  try {
    const giftNames = [
      "Wireless headphones",
      "An espresso machine",
      "Ivory dinnerware",
      "A book you’d recommend",
      "A little travel fund",
      "A pottery class",
    ];
    for (let index = 0; index < giftNames.length; index++) {
      const { error: seedError } = await service.rpc(
        "write_free_wishlist_item",
        {
          credential,
          expected_revision: index + 1,
          gift: randomUUID(),
          patch: {
            name: giftNames[index],
            kind: index < 4 ? "item" : "cash",
            price: 249000,
            quantity: 1,
            variant: "",
            url: index === 0 ? "https://example.com/gift" : "",
            description: "Something chosen with a little thought.",
            notes: "",
          },
          remove_item: false,
        },
      );
      if (seedError) throw seedError;
    }
    const edit = `/wishlists/edit/${token}`;
    const shared = `/wishlists/${slug}`;
    await page.goto(edit);
    const customization = page.getByRole("region", {
      name: "Make it feel like you.",
      exact: true,
    });
    await expect(
      customization.getByRole("button", {
        name: "Customize wishlist",
        exact: true,
      }),
    ).toBeVisible();
    await page.getByText("Customize wishlist", { exact: true }).click();
    const appearanceDialog = page.getByRole("dialog", {
      name: "Customize your wishlist",
      exact: true,
    });
    await expect(appearanceDialog).toHaveCSS(
      "width",
      `${Math.min(1240, page.viewportSize()!.width - 32)}px`,
    );
    await expect(
      appearanceDialog.getByText("Unwrapped", { exact: true }).locator(".."),
    ).toHaveCSS("display", "flex");
    const save = page.getByRole("button", {
      name: "Save appearance",
      exact: true,
    });
    const originalViewport = page.viewportSize()!;
    for (const width of [320, 390, 768, 1024, 1440]) {
      await page.setViewportSize({ width, height: 900 });
      const previewBox = await page
        .getByLabel("Wishlist appearance preview")
        .locator("..")
        .boundingBox();
      const saveBox = await save.boundingBox();
      expect(saveBox!.y).toBeGreaterThanOrEqual(
        previewBox!.y + previewBox!.height,
      );
      expect(
        await appearanceDialog.evaluate(
          (element) => element.scrollWidth <= element.clientWidth + 1,
        ),
      ).toBe(true);
    }
    await page.setViewportSize(originalViewport);
    await expect(save).toBeDisabled();
    await expect(save).toHaveCSS("background-color", "rgb(112, 45, 68)");
    await expect(save).toHaveCSS("opacity", "0.5");
    await expect(
      appearanceDialog.getByText("Free with an account", { exact: true }),
    ).toHaveCount(5);
    await expect(
      page.getByRole("radio", { name: "The wish edit", exact: true }),
    ).toBeChecked();
    for (const name of [
      "Unwrapped",
      "With love",
      "Little keepsake",
      "Wish journal",
      "After hours",
    ]) {
      await appearanceDialog.getByText(name, { exact: true }).click();
      await expect(save).toBeDisabled();
      await expect(
        appearanceDialog.getByRole("button", {
          name: "Unlock with a free account",
          exact: true,
        }),
      ).toBeVisible();
    }
    await appearanceDialog.getByText("The wish edit", { exact: true }).click();
    const wishfully = page.getByRole("radio", {
      name: "Wishfully",
      exact: true,
    });
    await wishfully.focus();
    await page.keyboard.press("ArrowRight");
    await expect(
      page.getByRole("radio", { name: "Ocean", exact: true }),
    ).toBeChecked();
    await expect(
      page
        .getByLabel("Wishlist appearance preview")
        .getByText("A FEW THINGS I’D LOVE", { exact: true }),
    ).toHaveCSS("color", "rgb(33, 78, 107)");
    await visitor.goto(shared);
    await expect(
      visitor.getByRole("button", { name: "List view", exact: true }),
    ).toHaveCSS("background-color", "rgba(0, 0, 0, 0)");
    await expect(visitor.locator("main")).toHaveCSS(
      "padding-top",
      testInfo.project.name === "mobile-chromium" ? "12px" : "24px",
    );
    await expect(visitor.locator(".free-wishlist-public")).toHaveAttribute(
      "data-theme",
      "wishfully",
    );
    await save.click();
    await expect(
      page.getByText("Saved: The wish edit · Ocean · Gallery", { exact: true }),
    ).toBeVisible();
    await expect(
      page.getByRole("radio", { name: "Ocean", exact: true }),
    ).toBeChecked();
    await expect(
      page.getByRole("radio", { name: "Wishfully", exact: true }),
    ).not.toBeChecked();
    await visitor.reload();
    await expect(visitor.locator(".free-wishlist-public")).toHaveAttribute(
      "data-theme",
      "ocean",
    );
    await expect(
      visitor.getByText("A FEW THINGS I’D LOVE", { exact: true }),
    ).toHaveCSS("color", "rgb(33, 78, 107)");
    await expect(
      visitor.getByText("Customize wishlist", { exact: true }),
    ).toHaveCount(0);
    await expect(
      visitor.getByRole("button", {
        name: "Create a Story image",
        exact: true,
      }),
    ).toHaveCount(0);
    await page.getByText("Sage", { exact: true }).click();
    await page.reload();
    await page.getByText("Customize wishlist", { exact: true }).click();
    await expect(
      page.getByRole("radio", { name: "Ocean", exact: true }),
    ).toBeChecked();
    await page.screenshot({
      path: testInfo.outputPath("wishlist-colors.png"),
      fullPage: true,
    });

    await visitor.goto(edit); // A second editor holds the old revision.
    await visitor.getByText("Customize wishlist", { exact: true }).click();
    await visitor.getByText("Clay", { exact: true }).click();
    await page.getByText("Sage", { exact: true }).click();
    await save.click();
    await expect(
      page.getByText("Saved: The wish edit · Sage · Gallery", { exact: true }),
    ).toBeVisible();
    await expect(
      page.getByRole("radio", { name: "Sage", exact: true }),
    ).toBeChecked();
    await visitor
      .getByRole("button", { name: "Save appearance", exact: true })
      .click();
    await expect(visitor.getByRole("dialog").getByRole("alert")).toContainText(
      "Reload your wishlist",
    );
    await expect(
      visitor.getByRole("radio", { name: "Clay", exact: true }),
    ).toBeChecked();
    await visitor.goto(shared);
    await expect(visitor.locator(".free-wishlist-public")).toHaveAttribute(
      "data-theme",
      "sage",
    );
    await page.getByText("Wishfully", { exact: true }).click();
    await save.click();
    await expect(
      page.getByText("Saved: The wish edit · Wishfully · Gallery", {
        exact: true,
      }),
    ).toBeVisible();
    await expect(
      page.getByRole("radio", { name: "Wishfully", exact: true }),
    ).toBeChecked();
    await visitor.reload();
    await expect(visitor.locator(".free-wishlist-public")).toHaveAttribute(
      "data-theme",
      "wishfully",
    );
    for (const [name, cover, color, theme] of [
      ["Unwrapped", "gifts", "Ocean", "ocean"],
      ["With love", "hearts", "Sage", "sage"],
      ["The wish edit", "minimal", "Lilac", "lilac"],
      ["Little keepsake", "keepsake", "Sunshine", "sunshine"],
      ["Wish journal", "journal", "Clay", "clay"],
      ["After hours", "evening", "Wishfully", "wishfully"],
    ]) {
      await page.getByText(name, { exact: true }).click();
      if (cover === "gifts") {
        await expect(save).toBeDisabled();
        await page
          .getByRole("button", {
            name: "Unlock with a free account",
            exact: true,
          })
          .click();
        await page.waitForURL("**/login");
        await account.signIn(page);
        await page.waitForURL("**/wishlists/mine/**");
        await expect(
          page.getByRole("dialog", {
            name: "Customize your wishlist",
            exact: true,
          }),
        ).toBeVisible();
        await expect(
          page.getByRole("radio", { name, exact: true }),
        ).toBeChecked();
      }
      await page.getByText(color, { exact: true }).click();
      const designPreview = page.getByLabel("Wishlist appearance preview");
      await expect(
        designPreview.locator("[data-cover]").first(),
      ).toHaveAttribute("data-cover", cover);
      await save.click();
      await expect(
        page.getByText(`Saved: ${name} · ${color} · Gallery`, { exact: true }),
      ).toBeVisible();
      await visitor.reload();
      await expect(visitor.locator(".free-wishlist-public")).toHaveAttribute(
        "data-cover",
        cover,
      );
      await expect(visitor.locator(".free-wishlist-public")).toHaveAttribute(
        "data-theme",
        theme,
      );
      await expect(visitor.locator("article.gift-card")).toHaveCount(6);
      await expect(
        visitor.getByRole("heading", {
          name: "Wireless headphones",
          exact: true,
        }),
      ).toBeVisible();
      await expect
        .poll(() =>
          visitor.evaluate(
            () => document.documentElement.scrollWidth <= window.innerWidth,
          ),
        )
        .toBe(true);
      await visitor
        .getByRole("tab", { name: "Cash gifts (2)", exact: true })
        .click();
      await expect(visitor.locator("article.gift-card")).toHaveCount(2);
      await visitor
        .getByRole("button", { name: "List view", exact: true })
        .click();
      await expect(
        visitor.locator("[data-design][data-layout]"),
      ).toHaveAttribute("data-layout", "list");
      await visitor
        .getByRole("tab", { name: "All wishes (6)", exact: true })
        .click();
      await visitor
        .getByRole("button", { name: "Gallery view", exact: true })
        .click();
      await visitor.screenshot({
        path: testInfo.outputPath(`public-design-${cover}.png`),
        fullPage: true,
      });
    }
    await page.reload();
    await page
      .getByRole("button", { name: "Customize wishlist", exact: true })
      .click();
    await expect(
      page.getByRole("radio", { name: "After hours", exact: true }),
    ).toBeChecked();
    await page.getByText("With love", { exact: true }).click();
    await page
      .getByRole("button", { name: "Reset to saved", exact: true })
      .click();
    await expect(
      page.getByRole("radio", { name: "After hours", exact: true }),
    ).toBeChecked();
    await expect(save).toBeDisabled();
  } finally {
    await visitor.close();
    const { error: remove } = await service
      .from("free_wishlists")
      .delete()
      .eq("id", id);
    if (remove) throw remove;
    const { error: tombstone } = await service
      .from("free_wishlist_tombstones")
      .delete()
      .eq("slug", slug);
    if (tombstone) throw tombstone;
    await account.remove();
  }
});
