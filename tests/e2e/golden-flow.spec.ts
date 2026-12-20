import { expect, test } from "@playwright/test";
import {
  chooseDemoOutcome,
  completeGoldenFlow,
  consent,
  expectNoHorizontalOverflow,
  freshStart,
  passAuthority,
  retrieve,
  setupWithSamples,
  verifyAndGenerate,
} from "./helpers";

test("typed onboarding validates, keeps entries on back, and completes end to end", async ({ page }) => {
  await freshStart(page);
  await page.getByRole("button", { name: "Get started" }).click();
  await expect(page).toHaveURL(/\/onboarding\/business/);

  const cont = page.getByRole("button", { name: "Continue" });
  await expect(cont).toBeDisabled();
  await page.getByLabel("Work email").fill("not-an-email");
  await page.getByLabel("Work email").blur();
  await expect(page.getByText("Enter a valid email")).toBeVisible();

  await page.getByLabel("Business name").fill("Ganga Test Foods");
  await page.getByLabel("Business type").selectOption("Manufacturing");
  await page.getByLabel("Contact person").fill("Meera Rao");
  await page.getByLabel("Work email").fill("meera@ganga.example");
  await expect(cont).toBeEnabled();
  await cont.click();

  await expect(page).toHaveURL(/\/onboarding\/site/);
  await page.getByLabel("Site or plant name").fill("Loni Works");
  await page.getByLabel("Address").fill("Industrial Area, Loni Road");
  await page.getByLabel("City").fill("Ghaziabad");
  await page.getByLabel("State").selectOption("Uttar Pradesh");
  await expect(page.getByText("Site summary")).toBeVisible();

  // Back navigation preserves entries on both steps.
  await page.getByRole("link", { name: "Back to previous step" }).click();
  await expect(page.getByLabel("Business name")).toHaveValue("Ganga Test Foods");
  await page.getByRole("button", { name: "Continue" }).click();
  await expect(page.getByLabel("Site or plant name")).toHaveValue("Loni Works");
  await page.getByRole("button", { name: "Continue" }).click();

  await expect(page).toHaveURL(/\/onboarding\/connection/);
  await page.getByLabel("Utility (DISCOM)").selectOption("PVVNL");
  await page.getByLabel("Consumer number").fill("TEST 9988 7766");
  await page.getByRole("radio", { name: "HT" }).click();
  await page.getByRole("button", { name: "Save connection" }).click();

  await expect(page).toHaveURL(/\/onboarding\/authority/);
  await expect(page.getByText("•••• 7766").first()).toBeVisible();
  await expect(page.getByText("TEST 9988 7766")).toHaveCount(0);

  await passAuthority(page);
  await retrieve(page);
  // Consent is never preselected.
  await expect(page.getByRole("checkbox")).not.toBeChecked();
  await expect(page.getByRole("button", { name: "Allow sharing" })).toBeDisabled();
  await consent(page);
  await verifyAndGenerate(page);

  await expect(page.getByText("Your sample record shows 49,800 kWh for November 2026").first()).toBeVisible();
  await expect(page.getByText("Illustrative · simulated check").first()).toBeVisible();
  await expect(page.getByText("No bill linked yet").first()).toBeVisible();

  await page.getByRole("link", { name: "View transaction receipt" }).click();
  await expect(page).toHaveURL(/\/transactions\/TXN-/);
  await expect(page.getByRole("heading", { name: "Transaction receipt" })).toBeVisible();
  await expect(page.getByText("Simulated exchange — not live")).toBeVisible();
  await expect(page.getByText("Loni Works, Ghaziabad")).toBeVisible();

  await page.getByRole("link", { name: "Energy overview" }).click();
  await expect(page).toHaveURL(/\/home/);
  await expect(page.getByText("Ganga Test Foods").first()).toBeVisible();
  await expect(page.getByText("49,800").first()).toBeVisible();
  await expect(page.getByText("Compare sites")).toBeVisible();
  await expectNoHorizontalOverflow(page);
});

test("declining consent stops the exchange and the user can resume later", async ({ page }) => {
  await setupWithSamples(page);
  await passAuthority(page);
  await retrieve(page);
  await page.getByRole("button", { name: "Do not share" }).click();
  await expect(page.getByText("Sharing stopped — nothing was shared")).toBeVisible();
  await page.getByRole("link", { name: "Save and exit" }).click();
  await expect(page).toHaveURL(/\/home/);
  await expect(page.getByText("Sharing was declined")).toBeVisible();
  await expect(page.getByText("Consumption · Nov")).toHaveCount(0); // no empty dashboard
  await page.getByRole("link", { name: "Review consent" }).click();
  await expect(page).toHaveURL(/\/onboarding\/consent/);
  await page.getByRole("button", { name: "Review again" }).click();
  await consent(page);
  await verifyAndGenerate(page);
});

test("credential retrieval network error can be retried without losing data", async ({ page }) => {
  await setupWithSamples(page);
  await passAuthority(page);
  await chooseDemoOutcome(page, "Network error (retry works)");
  await page.getByRole("button", { name: "Retrieve credentials" }).click();
  await expect(page.getByText("Connection interrupted")).toBeVisible();
  await page.getByRole("button", { name: "Try again" }).click();
  await expect(page.getByText("2 credentials retrieved")).toBeVisible();
});

test("unavailable and expired credentials offer the manual fallback", async ({ page }) => {
  await setupWithSamples(page);
  await passAuthority(page);
  await chooseDemoOutcome(page, "Expired credential");
  await page.getByRole("button", { name: "Retrieve credentials" }).click();
  await expect(page.getByText("Credential has expired")).toBeVisible();
  await expect(page.getByRole("link", { name: "Upload a bill instead" })).toBeVisible();
});

test("invalid and mismatched credentials are never marked verified", async ({ page }) => {
  await setupWithSamples(page);
  await passAuthority(page);
  await retrieve(page);
  await consent(page);

  await chooseDemoOutcome(page, "Invalid signature");
  await page.getByRole("button", { name: "Verify credential" }).click();
  await expect(page.getByRole("alert").getByText("Invalid signature")).toBeVisible();
  await expect(page.getByText("has not been marked as verified")).toBeVisible();
  await expect(page.getByRole("button", { name: "Generate Energy Readiness Pack" })).toHaveCount(0);

  // The pack can't be reached directly while verification has failed.
  await page.goto("/onboarding/energy-pack");
  await expect(page).toHaveURL(/\/onboarding\/verification/);

  await chooseDemoOutcome(page, "Connection mismatch");
  await page.getByRole("button", { name: "Verify again" }).click();
  await expect(page.getByRole("alert").getByText("Connection mismatch")).toBeVisible();
  await expect(page.getByRole("link", { name: "Check connection details" })).toBeVisible();

  await chooseDemoOutcome(page, "Service down (retry works)");
  await page.getByRole("button", { name: "Verify again" }).click();
  await expect(page.getByRole("alert").getByText("Verification service unavailable")).toBeVisible();
  await page.getByRole("button", { name: "Try again" }).click();
  await expect(page.getByText("Verification passed")).toBeVisible();
});

test("failed authority check can be retried", async ({ page }) => {
  await setupWithSamples(page);
  await chooseDemoOutcome(page, "Not authorised");
  await page.getByRole("button", { name: "Complete demo verification" }).click();
  await expect(page.getByText("We couldn't confirm your authority")).toBeVisible();
  await chooseDemoOutcome(page, "Authorised");
  await page.getByRole("button", { name: "Try demo verification again" }).click();
  await expect(page.getByText("Authority confirmed (simulated)")).toBeVisible();
});

test("refreshing mid-flow keeps progress and guards later steps", async ({ page }) => {
  await setupWithSamples(page);
  // Jumping ahead redirects to the furthest reachable step.
  await page.goto("/onboarding/verification");
  await expect(page).toHaveURL(/\/onboarding\/authority/);
  await passAuthority(page);
  await retrieve(page);
  await page.reload();
  await expect(page).toHaveURL(/\/onboarding\/consent/);
  await expect(page.getByText("Information requested")).toBeVisible();
  await consent(page);
  await page.reload();
  await expect(page.getByRole("button", { name: "Verify credential" })).toBeVisible();
  await verifyAndGenerate(page);
  await page.reload();
  await expect(page.getByRole("heading", { name: "Your energy profile is ready." })).toBeVisible();
  // Root sends a completed user to Home.
  await page.goto("/");
  await expect(page).toHaveURL(/\/home/);
});

test("retries and repeat exchanges never create duplicate transactions", async ({ page }) => {
  await completeGoldenFlow(page);
  const receiptLink = page.getByRole("link", { name: "View transaction receipt" });
  const href = await receiptLink.getAttribute("href");
  // Reload the pack page several times (it regenerates idempotently).
  await page.reload();
  await page.reload();
  // Run the whole exchange again for the same connection and period.
  await page.goto("/connections");
  await page.locator('a[href^="/connections/conn_"]').first().click();
  await page.getByRole("button", { name: "Run the exchange again" }).click();
  await passAuthority(page);
  await retrieve(page);
  await consent(page);
  await verifyAndGenerate(page);
  await expect(page.getByRole("link", { name: "View transaction receipt" })).toHaveAttribute("href", href!);
  await page.goto("/profile");
  const row = page.locator("dl div", { hasText: "Transactions" });
  await expect(row).toContainText("1");
});

test("unsupported utility is saved honestly and uses the customer-uploaded fallback", async ({ page }) => {
  await freshStart(page);
  await page.getByRole("button", { name: "Explore demo with sample details" }).click();
  await page.getByRole("button", { name: "Continue" }).click();
  await page.getByRole("button", { name: "Continue" }).click();
  await page.getByLabel("Utility (DISCOM)").selectOption("NPCL");
  await expect(page.getByText("Not enabled in this demo")).toBeVisible();
  await page.getByRole("button", { name: "Save connection" }).click();
  await expect(page.getByText("This utility isn't enabled in the demo")).toBeVisible();
  await page.getByRole("link", { name: "Add consumption from a bill" }).click();
  await expect(page).toHaveURL(/manual-upload/);
  await page.getByRole("button", { name: "Save consumption" }).click();
  await expect(page.getByText("Attach the bill or meter document.")).toBeVisible();
  await page.locator('input[type="file"]').setInputFiles({ name: "bill.exe", mimeType: "application/octet-stream", buffer: Buffer.from("x") });
  await expect(page.getByText("isn't a supported file")).toBeVisible();
  await page.locator('input[type="file"]').setInputFiles({ name: "nov-bill.pdf", mimeType: "application/pdf", buffer: Buffer.from("%PDF-1.4 demo") });
  await page.getByLabel("Units consumed (kWh)").fill("51000");
  await page.getByRole("button", { name: "Save consumption" }).click();
  await expect(page).toHaveURL(/\/home/);
  await expect(page.getByText("51,000").first()).toBeVisible();
  await expect(page.getByText("unverified").first()).toBeVisible();
  await page.goto("/profile");
  await expect(page.locator("dl div", { hasText: "Transactions" })).toContainText("0");
});

test("main pages fit small screens without sideways scrolling", async ({ page }) => {
  await completeGoldenFlow(page);
  for (const path of ["/home", "/insights", "/connections", "/profile"]) {
    await page.goto(path);
    await expect(page.locator("main h1").first()).toBeVisible();
    await expectNoHorizontalOverflow(page);
  }
});

test("adding a site and connection later runs its own exchange and counts as a second transaction", async ({ page }) => {
  await completeGoldenFlow(page);
  await page.goto("/connections/new-site");
  await page.getByLabel("Site or plant name").fill("Warehouse North");
  await page.getByLabel("Address").fill("Plot 7, Bulandshahr Road");
  await page.getByLabel("City").fill("Ghaziabad");
  await page.getByLabel("State").selectOption("Uttar Pradesh");
  await page.getByRole("button", { name: "Save site" }).click();
  await expect(page).toHaveURL(/new-connection\?site=/);
  await page.getByLabel("Utility (DISCOM)").selectOption("PVVNL");
  await page.getByRole("radio", { name: "LT" }).click();
  await page.getByLabel("Consumer number").fill("DEMO 4471 0098");
  await page.getByLabel("Consumer number").blur();
  await expect(page.getByText("already added to your business")).toBeVisible();
  await page.getByLabel("Consumer number").fill("DEMO 7001 2345");
  await page.getByRole("button", { name: "Save connection" }).click();
  await page.getByRole("button", { name: "Connect & verify now" }).click();
  await expect(page.getByText("Connect & verify · Step 1 of 5")).toBeVisible();
  await passAuthority(page);
  await retrieve(page);
  await consent(page);
  await verifyAndGenerate(page);
  await page.goto("/profile");
  await expect(page.locator("dl div", { hasText: "Transactions" })).toContainText("2");

  // Consent can be revoked from the connection page.
  await page.goto("/connections");
  await page.getByRole("link", { name: /•••• 2345/ }).click();
  await page.getByRole("button", { name: "Revoke consent" }).click();
  await page.getByRole("dialog").getByRole("button", { name: "Revoke" }).click();
  await expect(page.getByText("Revoked", { exact: true })).toBeVisible();
});

test("Plant C can save consumption from a sample bill document", async ({ page }) => {
  await completeGoldenFlow(page);
  await page.goto("/connections");
  await page.getByRole("button", { name: "Load sample portfolio" }).click();
  await page.getByRole("link", { name: /•••• 2207/ }).click();
  await page.getByRole("button", { name: "Add consumption from a bill" }).click();
  await expect(page).toHaveURL(/manual-upload/);
  await page.getByRole("button", { name: "Use a sample bill or meter document" }).click();
  await expect(page.getByText("sample-bill-2026-11.pdf")).toBeVisible();
  await expect(page.getByLabel("Units consumed (kWh)")).toHaveValue("67,000");
  await page.getByRole("button", { name: "Save consumption" }).click();
  await expect(page).toHaveURL(/\/connections\/conn_/);
  await expect(page.getByText("67,000 kWh").first()).toBeVisible();
  await expect(page.getByText("Customer-uploaded").first()).toBeVisible();
});
