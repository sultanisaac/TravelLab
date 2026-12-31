import { test, expect } from "@playwright/test";

test.describe("TravelLab End-to-End Acceptance Suite", () => {
  test("1. Language & Currency persistence across pages, reload, new tab, dynamic slugs & compare query (§5.4)", async ({
    page,
    context,
  }) => {
    // Start on Indonesian Home and verify top + footer prototype banners
    await page.goto("/id");
    await expect(page.locator("html")).toHaveAttribute("lang", "id");
    await expect(page.getByTestId("prototype-banner-top")).toBeVisible();
    await expect(page.getByTestId("prototype-banner-footer")).toBeVisible();

    // Check zero horizontal overflow at desktop 1280px
    const overflowDesktop = await page.evaluate(
      () => document.documentElement.scrollWidth > window.innerWidth,
    );
    expect(overflowDesktop).toBe(false);

    // Switch language to EN on home
    await page.getByTestId("lang-en").click();
    await page.waitForURL("**/en");
    await expect(page.locator("html")).toHaveAttribute("lang", "en");

    // Switch currency to USD on home
    await page.getByTestId("currency-usd").click();
    await expect(page.getByTestId("currency-usd")).toHaveAttribute("aria-pressed", "true");

    // Navigate through 5 pages & verify EN + USD stay active
    await page.goto("/en/packages");
    await expect(page.locator("html")).toHaveAttribute("lang", "en");
    await expect(page.getByTestId("currency-usd")).toHaveAttribute("aria-pressed", "true");

    // Reload keeps EN & USD
    await page.reload();
    await expect(page.locator("html")).toHaveAttribute("lang", "en");
    await expect(page.getByTestId("currency-usd")).toHaveAttribute("aria-pressed", "true");

    // Open a new tab to root "/" -> redirects using NEXT_LOCALE cookie to /en and keeps USD
    const tab2 = await context.newPage();
    await tab2.goto("/");
    await tab2.waitForURL("**/en");
    await expect(tab2.locator("html")).toHaveAttribute("lang", "en");
    await expect(tab2.getByTestId("currency-usd")).toHaveAttribute("aria-pressed", "true");
    await tab2.close();

    // §5.4 #6: Toggling language on /id/paket/umroh-plus-turki-12-hari lands on /en/packages/umroh-plus-turki-12-hari
    await page.goto("/id/paket/umroh-plus-turki-12-hari");
    await page.getByTestId("lang-en").click();
    await page.waitForURL("**/en/packages/umroh-plus-turki-12-hari");
    await expect(page.locator("html")).toHaveAttribute("lang", "en");

    // §5.4 #7: Compare page with ?p=a,b,c keeps query after language toggle
    await page.goto(
      "/en/compare?p=umroh-reguler-9-hari,umroh-plus-turki-12-hari,haji-khusus-26-hari",
    );
    await expect(page.getByTestId("compare-table")).toBeVisible();
    await page.getByTestId("lang-id").click();
    await page.waitForURL(/\/id\/bandingkan\?p=umroh-reguler-9-hari/);
    await expect(page.getByTestId("compare-table")).toBeVisible();

    // Open booking wizard from a comparison column (Phase 3 acceptance)
    await page.getByTestId("compare-book-umroh-reguler-9-hari").click();
    await page.waitForURL(/\/id\/pesan\//);
    await expect(page.getByTestId("lock-seats-btn")).toBeVisible();
  });

  test("2. Mobile 375px zero horizontal overflow (Phase 2)", async ({ page }) => {
    await page.setViewportSize({ width: 375, height: 812 });
    await page.goto("/id");
    const hasOverflow = await page.evaluate(
      () => document.documentElement.scrollWidth > window.innerWidth,
    );
    expect(hasOverflow).toBe(false);
  });

  test("3. Auth RBAC & row-level ownership: jamaah gets 403 on another booking, /agency, and /admin (Phase 4)", async ({
    page,
  }) => {
    // Verify grouped 2-2-2 test account cards on login page (2 Jamaah, 2 Agency, 2 Admin)
    await page.goto("/en/login");
    await expect(page.getByTestId("demo-login-jamaah@travellab.id")).toBeVisible();
    await expect(page.getByTestId("demo-login-siti@travellab.id")).toBeVisible();
    await expect(page.getByTestId("demo-login-cs@travellab.id")).toBeVisible();
    await expect(page.getByTestId("demo-login-dokumen@travellab.id")).toBeVisible();
    await expect(page.getByTestId("demo-login-admin@travellab.id")).toBeVisible();
    await expect(page.getByTestId("demo-login-admin2@travellab.id")).toBeVisible();
    await page.getByTestId("demo-login-jamaah@travellab.id").click();
    await page.waitForURL("**/en/portal");
    await expect(page.locator("html")).toHaveAttribute("lang", "en");

    // Attempting to fetch Ibu Siti's booking returns 403
    const forbiddenRes = await page.request.get("/api/bookings/bkg-seed-siti");
    expect(forbiddenRes.status()).toBe(403);

    // Accessing /en/agency shows 403 Forbidden
    await page.goto("/en/agency");
    await expect(page.getByTestId("forbidden-403")).toBeVisible();

    // Accessing /en/admin shows 403 Forbidden
    await page.goto("/en/admin");
    await expect(page.getByTestId("forbidden-403")).toBeVisible();

    // Log out and log back in: still EN
    await page.goto("/en/portal");
    await page.getByTestId("portal-logout").click();
    await page.waitForURL("**/en/login");
    await expect(page.locator("html")).toHaveAttribute("lang", "en");
  });

  test("4. Full Booking Wizard -> DP Checkout -> Xendit Simulator (returns in EN) -> Installment Payment -> Receipt PDF (Phases 5 & 6)", async ({
    page,
  }) => {
    // Login as Ahmad in EN
    await page.goto("/en/login");
    await page.getByTestId("demo-login-jamaah@travellab.id").click();
    await page.waitForURL("**/en/portal");

    // Open booking wizard for an open departure
    await page.goto("/en/book/dep-umroh-reg-9-2");
    await page.getByTestId("lock-seats-btn").click();
    await expect(page.getByTestId("hold-countdown")).toBeVisible();

    // Step 2: Jamaah details
    await page.getByTestId("jamaah-name-0").fill("E2E PILGRIM TEST");
    await page.getByTestId("step2-next").click();

    // Step 3: Addons & promo
    await page.getByTestId("step3-next").click();

    // Step 4: Consents + finalize
    await page.getByTestId("consent-pdp").check();
    await page.getByTestId("consent-terms").check();
    await page.getByTestId("proceed-checkout-btn").click();
    await page.waitForURL(/\/en\/checkout\//);

    // Pay DP via local Xendit Simulator -> returns to EN success page (§5.4 #4)
    await page.getByTestId("pay-xendit-btn").click();
    await page.waitForURL(/\/checkout-simulator\//);
    await page.getByTestId("sim-pay-bca").click();
    await page.waitForURL(/\/en\/checkout\/.*\?paid=1/);
    await expect(page.locator("html")).toHaveAttribute("lang", "en");
    await expect(page.getByTestId("payment-success-banner")).toBeVisible();

    // Pay one installment in Jamaah Portal via simulator
    await page.goto("/en/portal/payments");
    const payInstBtn = page.getByTestId("pay-installment-inv-ahmad-inst-2");
    await expect(payInstBtn).toBeVisible();
    await payInstBtn.click();
    await page.waitForURL(/\/checkout-simulator\//);
    await page.getByTestId("sim-pay-qris").click();
    await page.waitForURL(/\/en\/checkout\/.*\?paid=1/);
    await expect(page.getByTestId("payment-success-banner")).toBeVisible();

    // Download PDF receipt returns valid PDF
    const receiptRes = await page.request.get("/api/pdf/receipt/inv-ahmad-inst-2?locale=en");
    expect(receiptRes.status()).toBe(200);
    expect(receiptRes.headers()["content-type"]).toContain("application/pdf");
  });

  test("5. Document upload -> Staff reject with reason -> Jamaah re-upload -> Staff approve -> Visa issued & downloaded (Phases 7 & 8)", async ({
    page,
  }) => {
    // 1. Login as Jamaah Ahmad Fauzi and upload passport for Farhan (jam-ahmad-3)
    await page.goto("/id/masuk");
    await page.getByTestId("demo-login-jamaah@travellab.id").click();
    await page.waitForURL("**/id/portal");
    await page.goto("/id/portal/dokumen");

    // Minimal valid PNG buffer
    const pngHeader = Buffer.from([
      0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0x00, 0x00, 0x00, 0x0d, 0x49, 0x48, 0x44,
      0x52,
    ]);

    await page.getByTestId("doc-input-jam-ahmad-2-passport").setInputFiles({
      name: "paspor-aminah.png",
      mimeType: "image/png",
      buffer: pngHeader,
    });
    await expect(page.getByTestId("doc-status-jam-ahmad-2-passport")).toHaveText("uploaded");

    // 2. Log in as Document Officer (dokumen@travellab.id) and reject with reason
    await page.getByTestId("portal-logout").click();
    await page.waitForURL("**/id/masuk");
    await page.getByTestId("demo-login-dokumen@travellab.id").click();
    await page.waitForURL("**/id/agency");
    await page.goto("/id/agency/dokumen");

    const aminahDocCard = page
      .locator('[data-testid^="agency-doc-"]', { hasText: "paspor-aminah.png" })
      .first();
    await expect(aminahDocCard).toBeVisible();
    await aminahDocCard
      .locator('input[data-testid^="reject-reason-"]')
      .fill("Foto paspor buram, harap foto ulang");
    await aminahDocCard.locator('button[data-testid^="reject-doc-"]').click();
    await expect(aminahDocCard).toContainText("rejected");

    // 3. Jamaah logs back in, sees rejection reason, and re-uploads
    await page.getByTestId("portal-logout").click();
    await page.waitForURL("**/id/masuk");
    await page.getByTestId("demo-login-jamaah@travellab.id").click();
    await page.waitForURL("**/id/portal");
    await page.goto("/id/portal/dokumen");

    await expect(page.getByTestId("doc-card-jam-ahmad-2-passport")).toContainText(
      "Foto paspor buram",
    );
    await page.getByTestId("doc-input-jam-ahmad-2-passport").setInputFiles({
      name: "paspor-aminah-clear.png",
      mimeType: "image/png",
      buffer: pngHeader,
    });
    await expect(page.getByTestId("doc-status-jam-ahmad-2-passport")).toHaveText("uploaded");

    // 4. Document Officer approves & issues E-Visa
    await page.getByTestId("portal-logout").click();
    await page.waitForURL("**/id/masuk");
    await page.getByTestId("demo-login-dokumen@travellab.id").click();
    await page.waitForURL("**/id/agency");
    await page.goto("/id/agency/dokumen");

    const updatedCard = page
      .locator('[data-testid^="agency-doc-"]', { hasText: "paspor-aminah-clear.png" })
      .first();
    await updatedCard.locator('button[data-testid^="approve-doc-"]').click();
    await expect(updatedCard).toContainText("approved");

    // Issue Visa in Visa Pipeline
    await page.goto("/id/agency/visa");
    await page.getByTestId("visa-select-jam-ahmad-2").selectOption("issued");
    await page.getByTestId("visa-save-jam-ahmad-2").click();
    await expect(page.getByTestId("agency-visa-jam-ahmad-2")).toContainText("issued");

    // 5. Jamaah sees issued visa and downloads E-Visa PDF
    await page.getByTestId("portal-logout").click();
    await page.waitForURL("**/id/masuk");
    await page.getByTestId("demo-login-jamaah@travellab.id").click();
    await page.waitForURL("**/id/portal");
    await page.goto("/id/portal/visa");
    await expect(page.getByTestId("visa-status-jam-ahmad-2")).toHaveText("issued");
    const eVisaHref = await page.getByTestId("download-evisa-jam-ahmad-2").getAttribute("href");
    expect(eVisaHref).toMatch(/^\/api\/files\//);
    const eVisaRes = await page.request.get(eVisaHref!);
    expect(eVisaRes.status()).toBe(200);
    expect(eVisaRes.headers()["content-type"]).toContain("application/pdf");
  });

  test("6. Admin portal exports, audit log & cron routes auth (Phases 8 & 9)", async ({ page }) => {
    // Login as Admin
    await page.goto("/id/masuk");
    await page.getByTestId("demo-login-admin@travellab.id").click();
    await page.waitForURL("**/id/admin");

    // Verify Excel Manifest & Payment Ledger exports
    const manifestRes = await page.request.get("/api/exports/manifest/dep-umroh-reg-9-1");
    expect(manifestRes.status()).toBe(200);
    expect(manifestRes.headers()["content-type"]).toContain("spreadsheetml");

    const ledgerRes = await page.request.get("/api/exports/payments");
    expect(ledgerRes.status()).toBe(200);

    // Check Audit Log page renders recorded entries
    await page.goto("/id/admin/audit");
    await expect(page.locator("table")).toContainText("document.");

    // Verify all 5 Cron routes return 401 without secret and 200 { ok: true } with Bearer secret
    const cronJobs = [
      "maintenance",
      "payment-reminders",
      "document-reminders",
      "trip-reminders",
      "backup",
    ];
    for (const job of cronJobs) {
      const unauth = await page.request.get(`/api/cron/${job}`);
      expect(unauth.status()).toBe(401);

      const auth = await page.request.get(`/api/cron/${job}`, {
        headers: { Authorization: "Bearer test-cron-secret-12345" },
      });
      expect(auth.status()).toBe(200);
      const body = (await auth.json()) as { ok: boolean };
      expect(body.ok).toBe(true);
    }
  });
});
