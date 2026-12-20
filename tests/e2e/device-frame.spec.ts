import { expect, test } from "@playwright/test";

test.describe("iPhone frame on computers", () => {
  test.skip(({ viewport }) => (viewport?.width ?? 0) <= 520, "Phones get the app full screen");

  test("app runs inside the phone and the outside Reset demo clears everything", async ({ page }) => {
    await page.goto("/welcome");
    await page.evaluate(() => localStorage.clear());
    await page.goto("/?frame=1");
    const phone = page.getByRole("group", { name: "iPhone preview of the Neufin Energy app" });
    await expect(phone).toBeVisible();
    const app = page.frameLocator('iframe[title="Neufin Energy Intelligence app (demo)"]');
    await app.getByRole("button", { name: "Explore demo with sample details" }).click();
    await app.getByRole("button", { name: "Continue" }).click();
    await expect(app.getByRole("heading", { name: "Add your first site" })).toBeVisible();
    expect(await page.evaluate(() => localStorage.getItem("neufin-ies-demo"))).toContain("Kestrel Components");

    await page.getByRole("button", { name: "Reset demo" }).click();
    await page.getByRole("alertdialog", { name: "Reset the demo?" }).getByRole("button", { name: "Reset" }).click();
    await expect(page.getByText("Demo reset — starting fresh.")).toBeVisible();
    await expect(app.getByRole("heading", { name: "Your energy, all in one place." })).toBeVisible();
    await expect(app.getByRole("button", { name: "Get started" })).toBeVisible();
    expect(await page.evaluate(() => localStorage.getItem("neufin-ies-demo") ?? "")).not.toContain("Kestrel Components");
  });
});
