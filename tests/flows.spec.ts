import { expect, test, type Page } from '@playwright/test';

async function signInAsOwner(page: Page) {
  await page.goto('/login');
  await expect(page.locator('#login-email')).toBeVisible();
  await page.locator('button[type="submit"]').click();
  await expect(page).toHaveURL(/\/dashboard/);
  await expect(page.locator('h1')).toBeVisible();
}

test.describe('KaffaDesk core flows', () => {
  test('redirects root to Arabic login and signs in across roles', async ({ page }) => {
    await page.goto('/');
    await expect(page).toHaveURL(/\/login/);
    await expect(page.locator('html')).toHaveAttribute('lang', 'ar');
    await expect(page.locator('html')).toHaveAttribute('dir', 'rtl');

    await signInAsOwner(page);
    await expect(page.getByText('KD-2026-').first()).toBeVisible();

    // Owner can edit settings
    await page.goto('/settings');
    await expect(page.locator('#co-name-ar')).toBeEnabled();

    // Switch role to Accountant -> settings company fields lock
    await page.getByRole('button', { name: /تبديل الدور|Switch role/ }).click();
    await page.getByRole('menuitem', { name: /محاسب|Accountant/ }).click();
    await expect(page.locator('#co-name-ar')).toBeDisabled();

    // Switch role to Viewer -> invoices page is strictly read-only
    await page.getByRole('button', { name: /تبديل الدور|Switch role/ }).click();
    await page.getByRole('menuitem', { name: /مشاهد|Viewer/ }).click();
    await page.goto('/invoices');
    await expect(page.getByText(/صلاحية قراءة فقط:|Read-only role:/)).toBeVisible();
    await expect(page.getByRole('link', { name: /فاتورة جديدة|New invoice/ })).toHaveCount(0);
  });

  test('filters invoices table via URL params and restores after SPA reload', async ({ page }) => {
    await signInAsOwner(page);
    await page.goto('/invoices');

    const overdueTab = page.getByRole('tab', { name: /متأخرة|Overdue/ });
    await overdueTab.click();
    await expect(page).toHaveURL(/status=overdue/);

    const searchBox = page.getByRole('textbox', { name: /بحث|Search/ });
    await searchBox.fill('KD-2026-');
    await expect(page).toHaveURL(/q=KD-2026-/);

    // Reload deep link to verify SPA fallback on static dist build
    await page.reload();
    await expect(page).toHaveURL(/status=overdue/);
    await expect(page).toHaveURL(/q=KD-2026-/);
    await expect(page.getByRole('tab', { name: /متأخرة|Overdue/ })).toHaveAttribute(
      'aria-selected',
      'true',
    );
  });

  test('creates invoice with computed JOD totals, optimistic toast undo, and deep link reload', async ({
    page,
  }) => {
    await signInAsOwner(page);
    await page.goto('/invoices/new');

    await page.locator('#inv-customer').click();
    await page.getByRole('option').first().click();

    await page.locator('#li-ar-0').fill('توريد وحدات طاقة احتياطية');
    await page.locator('#li-en-0').fill('Backup power modules supply');
    await page.locator('#li-qty-0').fill('2');
    await page.locator('#li-price-0').fill('50');

    // 2 * 50 = 100.000 subtotal + 16% = 116.000 JOD
    await expect(page.getByText('116.000').first()).toBeVisible();

    await page.locator('button[type="submit"]').click();
    await expect(page).toHaveURL(/\/invoices\/inv-\d+/);
    await expect(page.locator('bdi', { hasText: /KD-2026-0151/ }).first()).toBeVisible();

    // Verify Undo toast is shown and works
    const undoBtn = page.getByRole('button', { name: /تراجع|Undo/ });
    await expect(undoBtn).toBeVisible();

    // Verify deep link survives hard reload on static server
    await page.reload();
    await expect(page.locator('bdi', { hasText: /KD-2026-0151/ }).first()).toBeVisible();

    // Mark as paid optimistically and verify Undo restores previous status
    await page.getByRole('button', { name: /تسجيل كمدفوعة|Mark as paid/ }).click();
    await expect(page.getByText(/مدفوعة|Paid/).first()).toBeVisible();
    await page.getByRole('button', { name: /تراجع|Undo/ }).click();
    await expect(page.getByText(/تم التراجع|Changes undone/)).toBeVisible();
  });

  test('switches language, opens command palette, and recovers from simulated API error', async ({
    page,
  }) => {
    await signInAsOwner(page);

    // Switch to English (LTR)
    await page.getByRole('button', { name: 'English' }).click();
    await expect(page.locator('html')).toHaveAttribute('lang', 'en');
    await expect(page.locator('html')).toHaveAttribute('dir', 'ltr');
    await expect(page.getByRole('heading', { name: 'Cash-Flow Overview' })).toBeVisible();

    // Open Command Palette via Ctrl+K and navigate to Reports
    await page.keyboard.press('Control+k');
    const cmdInput = page.getByPlaceholder(/Jump to page/i);
    await expect(cmdInput).toBeVisible();
    await cmdInput.fill('Reports');
    await page.getByRole('option', { name: 'Reports' }).click();
    await expect(page).toHaveURL(/\/reports/);
    await expect(page.getByRole('heading', { name: 'Financial Reports' })).toBeVisible();

    // Trigger simulated API error in Settings -> verify ErrorState + Retry recovery on Dashboard
    await page.goto('/settings');
    await page.locator('#sim-error-switch').click();
    await page.goto('/dashboard');
    await expect(page.getByRole('alert')).toBeVisible();
    await expect(page.getByRole('button', { name: 'Try again' })).toBeVisible();

    // Disable simulation via demo banner pill and retry
    await page.getByRole('button', { name: /Error simulation ON/i }).click();
    await page.getByRole('button', { name: 'Try again' }).click();
    await expect(page.getByText('Collected Revenue')).toBeVisible();
  });

  test('drills down from Aging and Reports charts into filtered invoices and expense ledger', async ({
    page,
  }) => {
    await signInAsOwner(page);

    // Click the 90+ days aging bar label on the Dashboard
    const agingTick = page.locator('svg text', { hasText: /^(\+90 يوماً|90\+ days)$/ }).first();
    await expect(agingTick).toBeVisible();
    await agingTick.click();

    await expect(page).toHaveURL(/\/invoices\?aging=days_90_plus/);
    const agingChip = page.getByTestId('active-aging-chip');
    await expect(agingChip).toBeVisible();
    await expect(page.locator('a:visible', { hasText: 'KD-2026-' }).first()).toBeVisible();

    // Verify URL filter survives hard reload and can be removed via chip
    await page.reload();
    await expect(page).toHaveURL(/aging=days_90_plus/);
    await expect(agingChip).toBeVisible();
    await agingChip.click();
    await expect(page).not.toHaveURL(/aging=days_90_plus/);

    // Navigate to Reports and drill down into Expense Ledger drawer by clicking a category bar
    await page.goto('/reports');
    const salaryTick = page
      .locator('svg text', { hasText: /الرواتب والضمان|Salaries & Social Security/ })
      .first();
    await expect(salaryTick).toBeVisible();
    await salaryTick.click();

    const drawer = page.getByRole('dialog');
    await expect(drawer).toBeVisible();
    await expect(drawer.getByRole('button', { name: /تصدير CSV|Export CSV/ })).toBeVisible();
  });

  test('keeps columns menu open for multi-toggle, toggles customer select closed, and uses compact checkboxes', async ({
    page,
  }, info) => {
    await signInAsOwner(page);
    await page.goto('/invoices');

    // Date range inputs must display visible From/To labels
    await expect(page.getByLabel(/من تاريخ|From date/)).toBeVisible();
    await expect(page.getByLabel(/إلى تاريخ|To date/)).toBeVisible();

    // Verify customer select closes cleanly when clicking trigger area again
    const customerTrigger = page.locator(
      'button[aria-label="العميل"], button[aria-label="Customer"]',
    );
    await customerTrigger.scrollIntoViewIfNeeded();
    await expect(customerTrigger).toBeVisible();
    await customerTrigger.click();
    await expect(page.getByRole('listbox')).toBeVisible();
    const box = await customerTrigger.boundingBox();
    expect(box).not.toBeNull();
    if (box) {
      await page.mouse.click(box.x + box.width / 2, box.y + box.height / 2);
    }
    await expect(page.getByRole('listbox')).toHaveCount(0);
    await page.waitForTimeout(320);
    await expect(page.getByRole('listbox')).toHaveCount(0);

    // Verify customer filter actually narrows invoice count & updates list
    await customerTrigger.click();
    await page.getByRole('option').nth(1).click();
    await expect(page).toHaveURL(/customerId=/);
    await expect(
      page.getByText(/عرض 1|· [1-9] فاتورة|· [1-9] invoices|صفحة 1 من 1 ·/).first(),
    ).toBeVisible();

    // Verify Columns menu layers below sticky top header, allows scrolling while open, and stays open across multi-toggle
    await page.getByRole('button', { name: /الأعمدة|Columns/ }).click();
    const menu = page.getByRole('menu');
    await expect(menu).toBeVisible();

    const zCheck = await page.evaluate(() => {
      const header = document.querySelector('header');
      const menuEl = document.querySelector('[role="menu"]');
      const menuWrapper = menuEl?.parentElement;
      const headerZ = header ? Number(getComputedStyle(header).zIndex) || 0 : 0;
      const menuZ = menuEl ? Number(getComputedStyle(menuEl).zIndex) || 0 : 0;
      const wrapZ = menuWrapper ? Number(getComputedStyle(menuWrapper).zIndex) || 0 : 0;
      return { headerZ, effectiveMenuZ: Math.max(menuZ, wrapZ) };
    });
    expect(zCheck.effectiveMenuZ).toBeLessThan(zCheck.headerZ);

    // Partial scroll keeps menu usable; scrolling trigger behind header dismisses it cleanly
    await page.evaluate(() => window.scrollTo(0, 80));
    await expect.poll(() => page.evaluate(() => window.scrollY)).toBeGreaterThan(0);
    await expect(menu).toBeVisible();

    const issueDateItem = menu.getByRole('menuitemcheckbox', {
      name: /تاريخ الإصدار|Issue Date/,
    });
    const dueDateItem = menu.getByRole('menuitemcheckbox', {
      name: /تاريخ الاستحقاق|Due Date/,
    });
    await issueDateItem.click();
    await expect(menu).toBeVisible();
    await expect(issueDateItem).toHaveAttribute('aria-checked', 'false');

    await dueDateItem.click();
    await expect(menu).toBeVisible();
    await expect(dueDateItem).toHaveAttribute('aria-checked', 'false');

    await menu.getByRole('menuitem', { name: /تم|Done/ }).click();
    await expect(menu).toHaveCount(0);

    if (info.project.name.startsWith('Mobile')) {
      const mobileCard = page.getByTestId('mobile-invoice-card').first();
      await expect(mobileCard).toBeVisible();
      await expect(mobileCard.getByText(/تاريخ الاستحقاق:|Due Date:/)).toHaveCount(0);
    }

    // Verify invoice multi-select checkboxes stay visually compact (< 24px) across desktop & mobile
    const visibleCheckbox = page.locator('[role="checkbox"]:visible').first();
    await expect(visibleCheckbox).toBeVisible();
    const cbBox = await visibleCheckbox.boundingBox();
    expect(cbBox?.width).toBeLessThanOrEqual(24);
    expect(cbBox?.height).toBeLessThanOrEqual(24);
  });
});
