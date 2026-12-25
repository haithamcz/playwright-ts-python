import { expect, test } from '@fixtures';

test.describe('Login', { tag: '@ui' }, () => {
  test('customer can log in with valid credentials', async ({ loginPage, registeredCustomer }) => {
    await loginPage.goto();
    await loginPage.login(registeredCustomer.email, registeredCustomer.password);

    await loginPage.nav.openAccountMenu();
    await expect(loginPage.nav.accountMenu).toContainText(registeredCustomer.email);
    await expect(loginPage.nav.logoutMenuItem).toBeVisible();
  });

  test('wrong password is rejected with a generic error', async ({
    loginPage,
    registeredCustomer,
  }) => {
    await loginPage.goto();
    await loginPage.login(registeredCustomer.email, `${registeredCustomer.password}-wrong`);

    // Generic message on purpose: it must not reveal whether the email exists.
    await expect(loginPage.errorAlert).toHaveText('Invalid email or password.');
    await expect(loginPage.submitButton).toBeVisible();
  });

  test('signed-in customer can log out', async ({ signedInCustomer, productListPage, page }) => {
    await productListPage.goto();
    await productListPage.nav.openAccountMenu();
    await expect(productListPage.nav.accountMenu).toContainText(signedInCustomer.customer.email);

    await productListPage.nav.logout();

    await expect(page).toHaveURL(/#\/$/);
    await productListPage.nav.openAccountMenu();
    await expect(productListPage.nav.logoutMenuItem).toBeHidden();
  });
});
