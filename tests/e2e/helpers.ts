import { expect, type Page } from "@playwright/test";

export async function freshStart(page: Page) {
  await page.goto("/welcome");
  await page.evaluate(() => localStorage.clear());
  await page.goto("/welcome");
  await expect(page.getByRole("heading", { name: "Your energy, all in one place." })).toBeVisible();
}

/** Business → site → connection using the sample-detail shortcuts. */
export async function setupWithSamples(page: Page) {
  await freshStart(page);
  await page.getByRole("button", { name: "Explore demo with sample details" }).click();
  await expect(page).toHaveURL(/\/onboarding\/business/);
  await page.getByRole("button", { name: "Continue" }).click();
  await expect(page).toHaveURL(/\/onboarding\/site/);
  await page.getByRole("button", { name: "Continue" }).click();
  await expect(page).toHaveURL(/\/onboarding\/connection/);
  await page.getByRole("button", { name: "Save connection" }).click();
  await expect(page).toHaveURL(/\/onboarding\/authority/);
}

export async function passAuthority(page: Page) {
  await page.getByRole("button", { name: "Complete demo verification" }).click();
  await expect(page.getByText("Authority confirmed (simulated)")).toBeVisible();
  await page.getByRole("button", { name: "Continue" }).click();
  await expect(page).toHaveURL(/\/onboarding\/credential/);
}

export async function retrieve(page: Page) {
  await page.getByRole("button", { name: "Retrieve credentials" }).click();
  await expect(page.getByText("2 credentials retrieved")).toBeVisible();
  await page.getByRole("button", { name: "Review consent" }).click();
  await expect(page).toHaveURL(/\/onboarding\/consent/);
}

export async function consent(page: Page) {
  await page.getByRole("checkbox").check();
  await page.getByRole("button", { name: "Allow sharing" }).click();
  await expect(page).toHaveURL(/\/onboarding\/verification/);
}

export async function verifyAndGenerate(page: Page) {
  await page.getByRole("button", { name: "Verify credential" }).click();
  await expect(page.getByText("Verification passed")).toBeVisible();
  await page.getByRole("button", { name: "Generate Energy Readiness Pack" }).click();
  await expect(page).toHaveURL(/\/onboarding\/energy-pack/);
  await expect(page.getByRole("heading", { name: "Your energy profile is ready." })).toBeVisible();
}

export async function completeGoldenFlow(page: Page) {
  await setupWithSamples(page);
  await passAuthority(page);
  await retrieve(page);
  await consent(page);
  await verifyAndGenerate(page);
}

export async function chooseDemoOutcome(page: Page, label: string) {
  const details = page.locator("details", { has: page.locator("summary", { hasText: "Demo" }) });
  const open = await details.evaluate((d) => (d as HTMLDetailsElement).open);
  if (!open) await details.locator("summary").click();
  await details.getByText(label, { exact: true }).click();
}

export async function expectNoHorizontalOverflow(page: Page) {
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
  expect(overflow, "page should not scroll sideways").toBeLessThanOrEqual(1);
}
