import { test, expect } from "@playwright/test";
import { createClient } from "@supabase/supabase-js";
import { randomUUID } from "node:crypto";
test.skip(
  process.env.NEXT_PUBLIC_ENABLE_EVENTS !== "true",
  "Preserved invitation flow runs in the events-enabled CI configuration.",
);
test("draft survives login; the last gift keeps its management link; other guests cannot manage it", async ({
  browser,
}, testInfo) => {
  if (
    process.env.TEST_DATABASE_IS_DISPOSABLE !== "1" ||
    !process.env.NEXT_PUBLIC_SUPABASE_URL?.startsWith("http://127.0.0.1:")
  )
    throw new Error("Disposable local backend required");
  const service = createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL,
    process.env.SUPABASE_SERVICE_ROLE_KEY!,
  );
  const email = randomUUID() + "@example.test",
    password = randomUUID() + "A!";
  const { data: user, error } = await service.auth.admin.createUser({
    email,
    password,
    email_confirm: true,
  });
  if (error || !user.user) throw error;
  // Explicit contexts must inherit the project's device settings as well as its URL.
  const {
    baseURL,
    viewport,
    userAgent,
    deviceScaleFactor,
    isMobile,
    hasTouch,
  } = testInfo.project.use;
  const options = {
    baseURL,
    viewport,
    userAgent,
    deviceScaleFactor,
    isMobile,
    hasTouch,
  };
  const host = await browser.newContext(options),
    guest = await browser.newContext(options),
    stranger = await browser.newContext(options);
  const page = await host.newPage();
  let eid = "";
  try {
    await page.goto("/new");
    await page.getByLabel("Title", { exact: true }).fill("Browser regression");
    await page
      .getByRole("button", { name: "Date and time (Philippines)", exact: true })
      .click();
    await page
      .getByRole("textbox", { name: "Calendar year", exact: true })
      .fill("2027");
    await page
      .getByRole("textbox", { name: "Calendar year", exact: true })
      .press("Enter");
    // Jump from today's month to January after setting the year.
    for (
      let count = 0;
      count < 12 &&
      !(await page.getByRole("grid").getAttribute("aria-label"))?.startsWith(
        "January",
      );
      count++
    ) {
      await page
        .getByRole("button", { name: "Previous month", exact: true })
        .click();
    }
    await page
      .getByRole("button", { name: "Friday, January 15, 2027", exact: true })
      .click();
    await page
      .getByRole("textbox", { name: "Hour, 0 to 23", exact: true })
      .fill("18");
    await page
      .getByRole("textbox", { name: "Minute, 0 to 59", exact: true })
      .fill("00");
    await page.getByRole("button", { name: "Apply", exact: true }).click();
    await page.getByLabel("Location", { exact: true }).fill("Manila fixture");
    await page
      .getByRole("button", { name: "Preview invitation", exact: true })
      .click();
    await expect(
      page.getByRole("heading", { name: "Browser regression", exact: true }),
    ).toBeVisible();
    await page.goto("/login");
    const login = page.locator("form").filter({
      has: page.getByRole("button", { name: "Sign in", exact: true }),
    });
    await login.getByLabel("Email", { exact: true }).fill(email);
    await login.getByLabel("Password", { exact: true }).fill(password);
    await login.getByRole("button", { name: "Sign in", exact: true }).click();
    await expect(
      page.getByText("Signed in. Open My events to continue.", { exact: true }),
    ).toBeVisible();
    await page.goto("/new");
    await expect(page.getByLabel("Title", { exact: true })).toHaveValue(
      "Browser regression",
    );
    await page
      .getByRole("button", { name: "Save to my account", exact: true })
      .click();
    await page
      .getByRole("link", {
        name: "Open your link",
        exact: true,
      })
      .click();
    await expect(
      page.getByRole("heading", { name: "Browser regression", exact: true }),
    ).toBeVisible();
    eid = new URL(page.url()).pathname.split("/").pop()!;
    const add = page.locator("form").filter({
      has: page.getByRole("button", { name: "Add gift", exact: true }),
    });
    await add.getByLabel("Name", { exact: true }).fill("Test gift");
    await add.getByLabel("Price (₱)", { exact: true }).fill("100");
    await add.getByRole("button", { name: "Add gift", exact: true }).click();
    await expect(page.getByText("Gift added.", { exact: true })).toBeVisible();
    await page
      .getByRole("button", { name: "Update publication", exact: true })
      .click();
    await expect(
      page.getByText("Event updated.", { exact: true }),
    ).toBeVisible();
    const invitation = await page
      .getByRole("link", { name: "Open invitation + wishlist", exact: true })
      .getAttribute("href");
    const gp = await guest.newPage();
    await gp.goto(invitation!);
    await gp.getByLabel("Your name", { exact: true }).fill("Guest");
    await gp
      .getByLabel("Names of everyone attending (one per line)", { exact: true })
      .fill("Guest");
    await gp.getByRole("button", { name: "Save RSVP", exact: true }).click();
    await expect(
      gp.getByText("RSVP saved. Save the private link to edit your response.", {
        exact: true,
      }),
    ).toBeVisible();
    await gp.getByRole("button", { name: "Reserve gift", exact: true }).click();
    await expect(
      gp.getByText(
        "Reserved. This does not purchase the item. Keep your management link private.",
        { exact: true },
      ),
    ).toBeVisible();
    const management = gp.locator("article").getByRole("link", {
      name: "Open your link",
      exact: true,
    });
    await expect(management).toBeVisible();
    await expect(
      gp.getByRole("button", { name: "Fully reserved", exact: true }),
    ).toBeDisabled();
    const privateLink = await management.getAttribute("href");
    const sp = await stranger.newPage();
    await sp.goto("/reservations");
    await expect(
      sp.getByText("No guest session in this browser.", { exact: false }),
    ).toBeVisible();
    await gp.goto(privateLink!);
    await gp
      .getByRole("button", { name: "Confirm change", exact: true })
      .click();
    await expect(
      gp.getByText("Reservation updated.", { exact: true }),
    ).toBeVisible();
    await gp.getByRole("combobox", { name: "Action", exact: true }).click();
    await gp
      .getByRole("option", {
        name: "Cancel reservation and release gift",
        exact: true,
      })
      .click();
    await gp
      .getByRole("button", { name: "Confirm change", exact: true })
      .click();
    await expect(
      gp.getByText("Reservation unavailable or transition not permitted.", {
        exact: true,
      }),
    ).toBeVisible();
    await gp.getByRole("combobox", { name: "Action", exact: true }).click();
    await gp
      .getByRole("option", { name: "Correct status to reserved", exact: true })
      .click();
    await gp
      .getByRole("button", { name: "Confirm change", exact: true })
      .click();
    await expect(
      gp.getByText("Reservation updated.", { exact: true }),
    ).toBeVisible();
    await gp.getByRole("combobox", { name: "Action", exact: true }).click();
    await gp
      .getByRole("option", {
        name: "Cancel reservation and release gift",
        exact: true,
      })
      .click();
    await gp
      .getByRole("button", { name: "Confirm change", exact: true })
      .click();
    await expect(
      gp.getByText("Test gift · 1 · canceled", { exact: false }),
    ).toBeVisible();
    const response = await page.request.get("/api/events/" + eid + "/export");
    expect(response.status()).toBe(200);
    const exported = await response.text();
    expect(exported).not.toMatch(
      /token_hash|session_hash|recovery_email|recovery_token_encrypted/,
    );
    expect(
      (await sp.request.get("/api/events/" + eid + "/export")).status(),
    ).toBe(401);
  } finally {
    if (eid) await service.from("events").delete().eq("id", eid);
    await service.from("events").delete().eq("owner_id", user.user.id);
    await service.auth.admin.deleteUser(user.user.id);
    await Promise.all([host.close(), guest.close(), stranger.close()]);
  }
});
