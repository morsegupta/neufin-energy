import { expect, test, type Page } from "@playwright/test";
import { chooseDemoOutcome, completeGoldenFlow } from "./helpers";

async function openRecon(page: Page) {
  await page.goto("/insights/bill-reconciliation");
  await expect(page.getByRole("heading", { name: "Bill reconciliation" })).toBeVisible();
}

const sample = (page: Page, title: string) => page.getByRole("list", { name: "Sample bills" }).getByRole("button", { name: new RegExp(title) });

test("sample bill reproduces 52,000 vs 49,800 = 2,200 kWh / 4.2%, with formula, exceptions and report", async ({ page }) => {
  await completeGoldenFlow(page);
  await openRecon(page);
  await expect(page.getByText("No bill for November 2026 yet")).toBeVisible();
  await sample(page, "^November 2026 bill").click();

  await expect(page.getByText("Bill summary")).toBeVisible();
  await expect(page.getByText("52,000 kWh").first()).toBeVisible();
  await expect(page.getByText("49,800 kWh").first()).toBeVisible();
  await expect(page.getByText("+2,200").first()).toBeVisible();
  await expect(page.getByText("+4.2%").first()).toBeVisible();
  await expect(page.getByText("Variance % = (Billed − Recorded) ÷ Billed × 100").first()).toBeVisible();
  await expect(page.getByText("Billed units are above the meter record")).toBeVisible();
  await expect(page.getByText("Meter record comes from a simulated credential")).toBeVisible();
  await expect(page.getByText("Charge breakdown")).toBeVisible();
  await expect(page.getByText("Illustrative · simulated check").first()).toBeVisible();

  await page.getByRole("button", { name: "Generate reconciliation report" }).click();
  const dialog = page.getByRole("dialog");
  await expect(dialog.getByRole("heading", { name: "Reconciliation report" })).toBeVisible();
  await expect(dialog.getByText("+4.2%")).toBeVisible();
  await expect(dialog.getByRole("button", { name: "Print or save PDF" })).toBeVisible();
  await dialog.getByRole("button", { name: "Close" }).click();

  // Duplicate bill for the same connection and period is refused.
  await page.getByRole("button", { name: "Use a different bill" }).click();
  await sample(page, "^November 2026 bill").click();
  await expect(page.getByText("This bill is already on file")).toBeVisible();
  await page.getByRole("button", { name: "Open the existing bill" }).click();
  await expect(page.getByText("+4.2%").first()).toBeVisible();
});

test("period mismatch needs explicit acknowledgement; missing record and large variance are flagged", async ({ page }) => {
  await completeGoldenFlow(page);
  await openRecon(page);
  await sample(page, "20 Oct – 19 Nov cycle").click();
  await expect(page.getByText("Billing and meter periods differ").first()).toBeVisible();
  await expect(page.getByText("Billed vs recorded")).toHaveCount(0);
  await page.getByLabel("Compare anyway — I understand the periods differ").check();
  await expect(page.getByText("Billed vs recorded")).toBeVisible();

  await page.getByRole("button", { name: "Use a different bill" }).click();
  await sample(page, "December 2026 bill").click();
  await expect(page.getByText("No consumption record for this period")).toBeVisible();

  await page.getByRole("button", { name: "Choose another bill" }).click();
  await page.getByLabel("Billing period").selectOption("2026-10");
  await sample(page, "October 2026 bill").click();
  await expect(page.getByText("Within ±2% tolerance")).toBeVisible();
});

test("missing billed units block the comparison until entered; high units are unusually large", async ({ page }) => {
  await completeGoldenFlow(page);
  await openRecon(page);
  await sample(page, "without billed units").click();
  await expect(page.getByRole("alert").getByText("Billed units are missing")).toBeVisible();
  await page.getByLabel("Billed units from the bill (kWh)").fill("61500");
  await page.getByRole("button", { name: "Save and compare" }).click();
  await expect(page.getByText("Unusually large difference — billed above recorded")).toBeVisible();
  await expect(page.getByText("Customer-uploaded").first()).toBeVisible();
});

test("uploads: unsupported file, failed upload with retry, CSV read, and unreadable CSV fallback", async ({ page }) => {
  await completeGoldenFlow(page);
  await openRecon(page);
  await page.getByRole("radio", { name: "Upload a bill" }).click();
  const input = page.locator('input[type="file"]');

  await input.setInputFiles({ name: "bill.docx", mimeType: "application/octet-stream", buffer: Buffer.from("x") });
  await expect(page.getByText("isn't a supported file")).toBeVisible();

  await chooseDemoOutcome(page, "Upload fails");
  await input.setInputFiles({ name: "nov.csv", mimeType: "text/csv", buffer: Buffer.from("field,value\nperiod_start,2026-11-01\nperiod_end,2026-11-30\nbilled_units_kwh,50200\namount_inr,405000\n") });
  await expect(page.getByText("Upload failed")).toBeVisible();
  await chooseDemoOutcome(page, "Uploads succeed");
  await page.getByRole("button", { name: "Try again" }).click();
  await expect(page.getByText("Values read from the file")).toBeVisible();
  await page.getByRole("button", { name: "Use these values" }).click();
  await expect(page.getByText("50,200 kWh").first()).toBeVisible();
  await expect(page.getByText("Within ±2% tolerance")).toBeVisible();

  await page.getByRole("button", { name: "Use a different bill" }).click();
  await page.getByRole("radio", { name: "Upload a bill" }).click();
  await page.locator('input[type="file"]').setInputFiles({ name: "garbled.csv", mimeType: "text/csv", buffer: Buffer.from("hello\nworld") });
  await expect(page.getByText("We couldn't read this bill")).toBeVisible();
  await expect(page.getByLabel("Billed units (kWh)")).toBeVisible();
});
