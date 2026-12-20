import { expect, test, type Page } from "@playwright/test";
import { completeGoldenFlow, expectNoHorizontalOverflow } from "./helpers";

async function withPortfolio(page: Page) {
  await completeGoldenFlow(page);
  await page.goto("/insights/multi-site");
  await expect(page.getByText("Only one site so far")).toBeVisible();
  await expect(page.getByText("Consumption by site", { exact: true })).toHaveCount(0); // no fake comparison
  await page.getByRole("button", { name: "Load sample portfolio" }).click();
  await expect(page.getByText("Consumption by site", { exact: true })).toBeVisible();
}

test("multi-site: totals reconcile, ranking, month-on-month, off-cycle warning and site detail", async ({ page }) => {
  await withPortfolio(page);
  await expect(page.getByText("1,57,000").first()).toBeVisible(); // Indian digit grouping
  await expect(page.getByText("₹12.7 lakh").first()).toBeVisible();
  await expect(page.getByText("Total = 67,000 + 52,000 + 38,000 = 1,57,000 kWh")).toBeVisible();
  const ranking = page.locator("ol").filter({ hasText: "Plant C" });
  await expect(ranking.locator("li").first()).toContainText("Plant C");
  await expect(ranking).toContainText("↑ 12.0%");
  await expect(ranking).toContainText("↑ 8.0%");
  await expect(ranking).toContainText("↓ 3.0%");
  await expect(page.getByText("Periods and sources aren't identical")).toBeVisible();
  await expect(page.getByText("Plant C: up 12.0% on last month")).toBeVisible();
  await expectNoHorizontalOverflow(page);

  await ranking.getByRole("link", { name: /Plant B/ }).click();
  await expect(page.getByRole("heading", { name: "Plant B" })).toBeVisible();
  await expect(page.getByText("Monthly records")).toBeVisible();
  await expect(page.getByText("26 Oct – 25 Nov").first()).toBeVisible();
  await page.getByRole("link", { name: "Back" }).click();
  await expect(page.getByText("Consumption by site", { exact: true })).toBeVisible();
});

test("multi-site: period selector updates values and shows missing periods", async ({ page }) => {
  await withPortfolio(page);
  await page.getByLabel("Reporting period").selectOption("2026-09");
  await expect(page).toHaveURL(/period=2026-09/);
  await expect(page.getByText("Plant C: no data for September 2026")).toBeVisible();
  await expect(page.getByText("2 of 3 sites with data")).toBeVisible();
  await page.getByLabel("Reporting period").selectOption("h-jun-nov");
  await expect(page.getByText("Plant C: 1 month missing")).toBeVisible();
  await expect(page.getByText("no month-on-month for multi-month periods")).toBeVisible();
});

test("scope 2: reproduces 109.9 tCO2e with visible factor, formula, boundary and draft report", async ({ page }) => {
  await withPortfolio(page);
  await page.goto("/insights/scope-2");
  await expect(page.getByText("109.9").first()).toBeVisible();
  await expect(page.getByText("Total = 46.9 + 36.4 + 26.6 = 109.9 tCO₂e")).toBeVisible();
  await expect(page.getByText("tCO₂e = Electricity (kWh) × Factor (kgCO₂e/kWh) ÷ 1,000")).toBeVisible();
  await expect(page.getByText("Illustrative demo factor — not an official value").first()).toBeVisible();
  await expect(page.getByText("Draft estimate — illustrative data").first()).toBeVisible();

  const report = page.getByRole("button", { name: "Generate draft report" });
  await expect(report).toBeDisabled();
  await page.getByLabel("I confirm these sites make up the reporting boundary for this estimate.").check();
  await report.click();
  const dialog = page.getByRole("dialog");
  await expect(dialog.getByRole("heading", { name: "Scope 2 draft report" })).toBeVisible();
  await expect(dialog.getByText("Draft estimate — illustrative data. Not an audited or assured emissions figure.")).toBeVisible();
  await expect(dialog.getByRole("cell", { name: "109.9" })).toBeVisible();
  await dialog.getByRole("button", { name: "Close" }).click();
  await expectNoHorizontalOverflow(page);
});

test("scope 2: missing factor, missing data and boundary changes", async ({ page }) => {
  await withPortfolio(page);
  await page.goto("/insights/scope-2");
  await page.getByRole("radio", { name: "Published factor" }).click();
  await expect(page.getByText("Emissions factor missing")).toBeVisible();
  await page.getByLabel("Factor (kgCO₂e per kWh)").fill("0.72");
  await page.getByLabel("Source name").fill("Test grid factor publication");
  await expect(page.getByText("113.04").first()).toBeVisible();

  await page.getByLabel("Period", { exact: true }).selectOption("2026-09");
  await expect(page.getByText("Plant C: 1 month missing")).toBeVisible();

  await page.getByRole("checkbox", { name: /Plant B/ }).uncheck();
  await expect(page.getByText("1 of 2 sites have electricity data", { exact: false })).toBeVisible();
});
