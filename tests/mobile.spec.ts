import { expect, test, type Page } from '@playwright/test';

const authenticatedRoutes = [
  '/dashboard',
  '/invoices',
  '/invoices/new',
  '/customers',
  '/reports',
  '/settings',
];

async function signInOnce(page: Page) {
  await page.goto('/login');
  await page.locator('button[type="submit"]').click();
  await expect(page).toHaveURL(/\/dashboard/);
}

async function runMobileChecks(page: Page, route: string, isMobileProject: boolean) {
  const overflow = await page.evaluate(
    () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
  );
  expect(overflow, `Overflow on ${route}`).toBeLessThanOrEqual(0);

  const smallInputs = await page.evaluate(() =>
    [...document.querySelectorAll('input, select, textarea')]
      .filter((el) => {
        const rect = el.getBoundingClientRect();
        return rect.width > 0 && rect.height > 0;
      })
      .filter((el) => parseFloat(getComputedStyle(el).fontSize) < 16)
      .map((el) => el.outerHTML.slice(0, 80)),
  );
  if (isMobileProject) {
    expect(smallInputs, `Small inputs on ${route}`).toEqual([]);
  }

  if (isMobileProject) {
    const tinyTargets = await page.evaluate(() =>
      [...document.querySelectorAll('a, button, [role="button"]')]
        .filter((el) => {
          if (el.classList.contains('sr-only')) return false;
          if (el.getAttribute('data-dense-ignore') === 'true') return false;
          const rect = el.getBoundingClientRect();
          return rect.width > 0 && rect.height > 0;
        })
        .map((el) => ({ el, r: el.getBoundingClientRect() }))
        .filter(({ r }) => r.width < 44 || r.height < 44)
        .map(
          ({ el, r }) =>
            `${Math.round(r.width)}x${Math.round(r.height)}: ${el.outerHTML.slice(0, 80)}`,
        ),
    );
    expect(tinyTargets, `Tiny tap targets on ${route}`).toEqual([]);
  }

  const content = await page.locator('meta[name="viewport"]').getAttribute('content');
  expect(content).toContain('viewport-fit=cover');
  expect(content).not.toMatch(/user-scalable=no|maximum-scale/);
}

test.describe('mobile checks /login', () => {
  test('passes mobile ergonomics on login', async ({ page }, info) => {
    const isMobile = info.project.name.startsWith('Mobile');
    await page.goto('/login');
    await expect(page.locator('#login-email')).toBeVisible();
    await runMobileChecks(page, '/login', isMobile);
  });
});

for (const route of authenticatedRoutes) {
  test.describe(`mobile checks ${route}`, () => {
    test('has no horizontal overflow, valid inputs, and 44px tap targets', async ({
      page,
    }, info) => {
      const isMobile = info.project.name.startsWith('Mobile');
      await signInOnce(page);
      await page.goto(route);
      await page.waitForSelector('main h1');
      await expect(page.locator('[aria-busy="true"]')).toHaveCount(0);
      await runMobileChecks(page, route, isMobile);

      const safeName = route.replace(/\//g, '-').replace(/^-/, '');
      await page.screenshot({
        path: `test-results/${info.project.name}-${safeName}.png`,
        fullPage: true,
      });
    });
  });
}

test('captures bilingual mobile matrix screenshots at 320, 360, 390, and 430 px', async ({
  page,
}, info) => {
  test.skip(info.project.name !== 'Desktop Chrome', 'Matrix runs once on Desktop Chrome');
  test.setTimeout(90_000);

  const widths = [320, 360, 390, 430];
  const locales: Array<'ar' | 'en'> = ['ar', 'en'];
  const matrixRoutes = ['/dashboard', '/invoices', '/customers', '/settings'];

  await signInOnce(page);

  for (const locale of locales) {
    await page.evaluate((loc) => {
      localStorage.setItem('kaffadesk_locale', loc);
    }, locale);

    for (const width of widths) {
      await page.setViewportSize({ width, height: 844 });
      for (const route of matrixRoutes) {
        await page.goto(route);
        await page.waitForSelector('main h1');
        await expect(page.locator('[aria-busy="true"]')).toHaveCount(0);
        await page.waitForTimeout(250);

        const overflow = await page.evaluate(
          () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
        );
        expect(overflow, `Overflow at ${width}px (${locale}) on ${route}`).toBeLessThanOrEqual(0);

        const slug = route.replace(/\//g, '');
        await page.screenshot({
          path: `test-results/matrix-${width}-${slug}-${locale}.png`,
          fullPage: true,
        });
      }
    }
  }

  // Capture README showcase screenshots (desktop light AR, desktop dark EN, desktop invoices AR, mobile AR)
  await page.evaluate(() => {
    localStorage.setItem('kaffadesk_locale', 'ar');
    localStorage.removeItem('kaffadesk_app_v1');
  });
  await page.setViewportSize({ width: 1280, height: 800 });
  await signInOnce(page);
  await page.waitForSelector('main h1');
  await expect(page.locator('[aria-busy="true"]')).toHaveCount(0);
  await page.waitForTimeout(300);
  await page.screenshot({ path: 'docs/screenshots/dashboard-ar-desktop.png' });

  await page.goto('/invoices');
  await page.waitForSelector('main h1');
  await expect(page.locator('[aria-busy="true"]')).toHaveCount(0);
  await page.waitForTimeout(200);
  await page.screenshot({ path: 'docs/screenshots/invoices-ar-desktop.png' });

  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/dashboard');
  await page.waitForSelector('main h1');
  await expect(page.locator('[aria-busy="true"]')).toHaveCount(0);
  await page.waitForTimeout(250);
  await page.screenshot({ path: 'docs/screenshots/dashboard-ar-mobile.png' });

  await page.setViewportSize({ width: 1280, height: 800 });
  await page.getByRole('button', { name: 'English' }).click();
  await page.getByRole('button', { name: 'Theme' }).click();
  await page.getByRole('menuitem', { name: 'Dark' }).click();
  await page.waitForTimeout(300);
  await page.screenshot({ path: 'docs/screenshots/dashboard-en-dark-desktop.png' });
});
