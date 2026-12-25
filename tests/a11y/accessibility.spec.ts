import { expect, test } from '@fixtures';

/**
 * WCAG 2.1 AA scans. Known app defects are listed (with reasons) in src/a11y/baseline.ts;
 * anything new fails the build, so accessibility can only get better.
 */
test.describe('Accessibility', { tag: '@a11y' }, () => {
  test('login page', async ({ loginPage, a11y }) => {
    await loginPage.goto();
    await expect(await a11y.scan('login')).toPassAccessibilityBaseline('login');
  });

  test('registration page', async ({ registerPage, a11y }) => {
    await registerPage.goto();
    await expect(await a11y.scan('register')).toPassAccessibilityBaseline('register');
  });

  test('product catalogue', async ({ productListPage, a11y }) => {
    await productListPage.goto();
    await expect(await a11y.scan('search')).toPassAccessibilityBaseline('search');
  });

  test('basket with items', async ({ signedInCustomer: _, seedBasket, basketPage, a11y }) => {
    await seedBasket([{ product: 'Apple Juice (1000ml)' }]);
    await basketPage.goto();
    await expect(basketPage.row('Apple Juice (1000ml)').root).toBeVisible();
    await expect(await a11y.scan('basket')).toPassAccessibilityBaseline('basket');
  });

  test('address book', async ({ signedInCustomer: _, seedAddress, addressBookPage, a11y }) => {
    const address = await seedAddress();
    await addressBookPage.goto();
    await expect(addressBookPage.row(address.fullName)).toBeVisible();
    await expect(await a11y.scan('addresses')).toPassAccessibilityBaseline('addresses');
  });
});
