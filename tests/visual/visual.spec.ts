import { config } from '@config';
import { expect, test } from '@fixtures';

/**
 * Screenshot comparisons. Baselines live in tests/__screenshots__ and are rendered in the
 * Playwright Docker image (`npm run test:visual:update`), so they match CI pixel for pixel.
 * Anything per-test (customer email) is masked; everything else is deterministic seed data.
 */
test.describe('Visual', { tag: '@visual' }, () => {
  // Environment-based skip, not a disabled test: visual runs wherever baselines are valid.
  // eslint-disable-next-line playwright/no-skipped-test
  test.skip(!config.visual, 'Visual baselines run in Docker/CI only. Use `npm run test:docker`.');

  test('login page', async ({ page, loginPage }) => {
    await loginPage.goto();
    await expect(page).toHaveScreenshot('login.png');
  });

  test('registration form with validation errors', async ({ page, registerPage }) => {
    await registerPage.goto();
    await registerPage.fillCredentials('not-an-email', 'abc', 'abd');
    await expect(registerPage.registerButton).toBeDisabled();
    await expect(page).toHaveScreenshot('register-invalid.png');
  });

  test('product details dialog', async ({ productListPage }) => {
    await productListPage.goto();
    const details = await productListPage.openDetails('Apple Juice (1000ml)');
    await expect(details.name).toBeVisible();
    await expect(details.root).toHaveScreenshot('product-details.png');
  });

  test('basket with seeded items', async ({
    page,
    signedInCustomer: _,
    seedBasket,
    basketPage,
  }) => {
    await seedBasket([
      { product: 'Apple Juice (1000ml)', quantity: 2 },
      { product: 'Banana Juice (1000ml)' },
    ]);
    await basketPage.goto();
    await expect(basketPage.rows).toHaveCount(2);
    await expect(page).toHaveScreenshot('basket.png', { mask: [basketPage.heading] });
  });
});
